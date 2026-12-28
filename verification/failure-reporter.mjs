import fs from "node:fs";
import path from "node:path";
import { settings } from "./evidence.mjs";

export function linkedIds(title, file) {
  const ids = new Set();
  for (const [,prefix,first,last] of title.matchAll(/\b(CORE|DOCX|XLSX|PPTX)-(\d{3,4})(?:[~–-](?:\1-)?(\d{3,4}))?/g)) {
    const end = Number(last ?? first);
    if (end < Number(first) || end-Number(first)>99) continue;
    for (let i=Number(first);i<=end;i++) ids.add(prefix+"-"+String(i).padStart(3,"0"));
  }
  if (ids.size) return [...ids];
  return ({
    "ooxml-open.spec.mjs":["CORE-091","CORE-092","CORE-093"],
    "ribbon.visual.spec.mjs":["CORE-096"],
    "xlsx-scroll.spec.mjs":["CORE-288"],
  })[path.basename(file)] ?? ["CORE-100"];
}

export default class FailureReporter {
  failures = [];
  onTestEnd(test, result) {
    if (result.status === test.expectedStatus || result.status === "skipped") return;
    const file = path.basename(test.location.file);
    this.failures.push({
      file, line:test.location.line, project:test.parent.project()?.name, status:result.status, retry:result.retry,
      featureIds:linkedIds(test.titlePath().join(" "),file),
      attachments:result.attachments.filter(a=>a.path && ["image/png","application/json"].includes(a.contentType))
        .map(a=>path.relative(process.cwd(),a.path).split(path.sep).join("/")),
    });
  }
  onEnd(result) {
    fs.mkdirSync("test-results",{recursive:true});
    fs.writeFileSync("test-results/regression-failures.json",
      JSON.stringify({status:result.status,settings,failures:this.failures},null,2)+"\n");
  }
}
