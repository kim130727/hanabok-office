import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

const root = fileURLToPath(new URL("../", import.meta.url));
export const settings = Object.freeze({
  locale: "ko-KR", timezoneId: "Asia/Seoul", seed: 3000296,
  pixelRatio: 0.002, floatTolerance: 1e-6, budgetTolerance: 0.01,
});

// Only for the synthetic packages produced by generate-fixtures.mjs.
export function anonymizeGeneratedFixture(bytes) {
  const parts = unzipSync(bytes);
  for (const key of ["docProps/core.xml", "docProps/app.xml"]) {
    if (!parts[key]) continue;
    const text = strFromU8(parts[key])
      .replace(/<(dc:creator|cp:lastModifiedBy|Company|Manager)\b[^>]*>[^<]*<\/\1>/g,
        "<$1>Hanabok Office</$1>")
      .replace(/(<dcterms:(?:created|modified)\b[^>]*>)[^<]+/g, (_, tag) => tag + "2000-01-01T00:00:00Z");
    parts[key] = strToU8(text);
  }
  return Buffer.from(zipSync(parts, {mtime:new Date(2000,0,1)}));
}

export function randomSequence(seed = settings.seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function collectBaseline(dir = root) {
  const read = file => fs.readFileSync(path.join(dir, file));
  const oracle = "verification/office-oracle/oracle-baseline.json";
  const {fixtures, referenceOffice} = JSON.parse(read(oracle));
  const fonts = "font/Kimjungchul_Font/otf";
  const files = [oracle, ...fixtures.map(f => f.path),
    ...fs.readdirSync(path.join(dir, fonts)).filter(n=>n.endsWith(".otf")).map(n=>fonts+"/"+n),
    "verification/calculation-comparator.mjs", "verification/roundtrip-comparator.mjs",
    "verification/office-oracle/run-oracle-check.mjs", "verification/failure-reporter.mjs", "verification/evidence.mjs",
    "playwright.ribbon.config.mjs", "verification/release-gate.mjs", "verification/generate-fixtures.mjs",
    ...fs.readdirSync(path.join(dir,"verification")).filter(n=>n.endsWith(".spec.mjs")).map(n=>"verification/"+n),
    ...fs.readdirSync(path.join(dir,"tests")).filter(n=>n.endsWith(".test.mjs")).map(n=>"tests/"+n),
  ];
  for (const project of ["demo","desktop"]) {
    const base = "verification/ribbon-snapshots/"+project;
    for (const name of fs.readdirSync(path.join(dir,base))) {
      if (/^(?:(?:docx|xlsx|pptx)-(?:wide|compact|design|insert|layout|review|view|data|formulas|transitions|animations|slideshow)|borders|font-color|shapes)\.png$/.test(name))
        files.push(base+"/"+name);
    }
  }
  const hashes = {};
  for (const file of [...new Set(files)].sort()) {
    const bytes = read(file);
    const input = /\.(mjs|json)$/.test(file) ? bytes.toString("utf8").replaceAll("\r\n","\n") : bytes;
    hashes[file] = createHash("sha256").update(input).digest("hex");
  }
  return {settings, referenceOffice, hashes};
}

export function baselineChanges(expected, current) {
  const keys = new Set([...Object.keys(expected.hashes), ...Object.keys(current.hashes)]);
  const changes = [...keys].filter(key=>expected.hashes[key] !== current.hashes[key]);
  for (const key of ["settings","referenceOffice"])
    if (JSON.stringify(expected[key]) !== JSON.stringify(current[key])) changes.push(key);
  return changes;
}

export function baselineDigest({settings,referenceOffice,hashes}) {
  return createHash("sha256").update(JSON.stringify({settings,referenceOffice,hashes})).digest("hex");
}

export function isReviewed(review, digest, initial) {
  if (review?.status === "initial") return Boolean(initial) && digest === initial;
  return review?.status === "approved" && [review.reviewer,review.reason,review.reference]
    .every(value=>typeof value === "string" && value.trim().length > 0);
}

export function evidenceState(dir = root) {
  const current = collectBaseline(dir);
  const lock = JSON.parse(fs.readFileSync(path.join(dir,"verification/evidence-lock.json")));
  const changes = baselineChanges(lock, current);
  const initial = fs.readFileSync(path.join(dir,"verification/initial-evidence.sha256"),"utf8").trim();
  if (!isReviewed(lock.review,baselineDigest(lock),initial)) changes.push("review");
  const captureFile = path.join(dir,"reports/office-capture.json");
  let capture = null;
  if (fs.existsSync(captureFile)) {
    const {product,build,channel,capturedUtc,results} = JSON.parse(fs.readFileSync(captureFile));
    capture = {product,build,channel,capturedUtc, results:results.map(({id,ok,sha256})=>({id,ok,sha256}))};
  }
  return {changes, review:lock.review, settings, referenceOffice:current.referenceOffice, capture,
    fontHashes:Object.fromEntries(Object.entries(current.hashes).filter(([file])=>file.endsWith(".otf")))};
}

export function structureDiff(result) {
  const {beforePartCount, afterPartCount, addedParts, removedParts, modifiedParts, errors} = result;
  return {beforePartCount, afterPartCount, addedParts, removedParts, modifiedParts, errors};
}

export function featureIds(id) {
  if (id.startsWith("OPC_")) return ["CORE-091"];
  if (id.startsWith("ROUNDTRIP_")) return [id.endsWith("_EDITED") ? "CORE-093" : "CORE-092","CORE-298"];
  return {
    CALC_ORACLE_XLSX:["CORE-095","CORE-295"],
    OFFICE_ORACLE_BASELINE:["CORE-094","CORE-292"],
    REGRESSION_BASELINE:["CORE-300"],
    CATALOG_3000:["CORE-100"], CONTRACTS_SCHEMA:["CORE-091"],
  }[id] ?? ["CORE-100"];
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(root,"playwright-report/evidence-candidate.json");
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file, JSON.stringify({...collectBaseline(), review:{status:"pending"}}, null, 2)+"\n");
  console.log("검토용 후보를 생성했습니다. playwright-report/evidence-candidate.json");
}
