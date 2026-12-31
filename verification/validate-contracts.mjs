#!/usr/bin/env node
/**
 * Validates `compatibility/capabilities.json` and all contract files under `specs/`
 * against `specs/contract.schema.json` and the v3.0 3,000-feature catalog rules.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const VALID_PRIORITIES = new Set(["P0", "P1", "P2"]);
const VALID_CAPABILITIES = new Set([
  "native",
  "adapter",
  "extend-engine",
  "preserve-only",
  "unsupported",
  "unknown",
]);
const VALID_STATUSES = new Set([
  "proposed",
  "specified",
  "implemented",
  "unit-tested",
  "roundtrip-tested",
  "compatibility-verified",
  "preserve-only",
  "unsupported",
  "blocked",
  "not-applicable",
]);
const ID_REGEX = /^(?:(?:DOCX|XLSX|PPTX|CORE)-\d{3}|XLSX-1\d{3})$/;

export function validateCapabilities(rootDir = ROOT) {
  const errors = [];
  const capPath = path.join(rootDir, "compatibility", "capabilities.json");
  if (!fs.existsSync(capPath)) {
    return { ok: false, errors: ["Missing compatibility/capabilities.json"], featureIds: new Set() };
  }
  const cap = JSON.parse(fs.readFileSync(capPath, "utf8"));

  if (!Array.isArray(cap.groups) || cap.groups.length !== 300) {
    errors.push(`Expected 300 groups in capabilities.json, found ${cap.groups?.length ?? 0}`);
  }

  if (!Array.isArray(cap.groups)) return { ok: false, errors, featureIds: new Set() };
  const featureIds = new Set();
  for (const g of cap.groups ?? []) {
    if (!VALID_PRIORITIES.has(g.priority)) errors.push(`${g.groupId}: invalid priority "${g.priority}"`);
    if (!VALID_CAPABILITIES.has(g.capability)) errors.push(`${g.groupId}: invalid capability "${g.capability}"`);
    if (!VALID_STATUSES.has(g.status)) errors.push(`${g.groupId}: invalid status "${g.status}"`);
    if (g.featureCount !== 10 || !Array.isArray(g.featureIds) || g.featureIds.length !== 10) {
      errors.push(`${g.groupId}: expected 10 features, found ${g.featureCount}`);
    }
    for (const [id, override] of Object.entries(g.featureOverrides ?? {})) {
      if (!g.featureIds?.includes(id) || !VALID_CAPABILITIES.has(override?.capability) || !VALID_STATUSES.has(override?.status))
        errors.push(g.groupId + ': invalid feature override ' + id);
    }
    for (const id of g.featureIds ?? []) {
      if (!ID_REGEX.test(id)) errors.push(`${g.groupId}: invalid feature ID "${id}"`);
      if (featureIds.has(id)) errors.push(`Duplicate feature ID "${id}"`);
      featureIds.add(id);
    }
    if (g.axes?.verified === true && g.status !== "compatibility-verified") {
      errors.push(`${g.groupId}: axes.verified=true requires status="compatibility-verified"`);
    }
  }

  const byGroup = new Map(cap.groups.map(g => [g.groupId, g]));
  for (const [product, count] of Object.entries({ DOCX: 700, XLSX: 1300, PPTX: 700, CORE: 300 })) {
    for (let i = 1; i <= count; i++) {
      const group = product + "-G" + String(Math.ceil(i / 10)).padStart(2, "0");
      const id = product + "-" + String(i).padStart(3, "0");
      const row = byGroup.get(group);
      if (row?.product !== product || !row.featureIds?.includes(id)) errors.push(group + ": missing " + id);
    }
  }
  if (featureIds.size !== 3000) {
    errors.push(`Expected 3000 unique feature IDs, found ${featureIds.size}`);
  }
  if (cap.summary?.totalFeatures !== 3000) {
    errors.push(`summary.totalFeatures expected 3000, found ${cap.summary?.totalFeatures}`);
  }

  return { ok: errors.length === 0, errors, featureIds, summary: cap.summary };
}

function collectJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...collectJsonFiles(full));
    else if (entry.name.endsWith(".json") && entry.name !== "contract.schema.json") {
      results.push(full);
    }
  }
  return results;
}

export function validateContracts(rootDir = ROOT) {
  const errors = [];
  const schemaPath = path.join(rootDir, "specs", "contract.schema.json");
  if (!fs.existsSync(schemaPath)) {
    return { ok: false, errors: ["Missing specs/contract.schema.json"], contractCount: 0 };
  }
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const requiredFields = schema.required ?? [];

  const capCheck = validateCapabilities(rootDir);
  if (!capCheck.ok) errors.push(...capCheck.errors);

  const files = collectJsonFiles(path.join(rootDir, "specs"));
  const seenIds = new Set();

  for (const file of files) {
    const rel = path.relative(rootDir, file);
    let data;
    try {
      data = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (err) {
      errors.push(`${rel}: invalid JSON (${err.message})`);
      continue;
    }

    for (const field of requiredFields) {
      if (!(field in data)) errors.push(`${rel}: missing required field "${field}"`);
    }
    if (!ID_REGEX.test(data.id ?? "")) {
      errors.push(`${rel}: invalid id "${data.id}"`);
    } else {
      if (!capCheck.featureIds.has(data.id)) {
        errors.push(`${rel}: id "${data.id}" does not exist in capabilities.json`);
      }
      if (seenIds.has(data.id)) {
        errors.push(`${rel}: duplicate contract id "${data.id}"`);
      }
      seenIds.add(data.id);
    }

    if (!VALID_PRIORITIES.has(data.priority)) errors.push(`${rel}: invalid priority "${data.priority}"`);
    if (!VALID_CAPABILITIES.has(data.capability)) errors.push(`${rel}: invalid capability "${data.capability}"`);
    if (!VALID_STATUSES.has(data.status)) errors.push(`${rel}: invalid status "${data.status}"`);

    const axes = data.axes ?? {};
    for (const key of ["read", "edit", "write", "render", "verified"]) {
      if (typeof axes[key] !== "boolean") errors.push(`${rel}: axes.${key} must be boolean`);
    }
    if (axes.verified === true && !data.evidence?.referenceOfficeBuild) {
      errors.push(`${rel}: axes.verified=true requires evidence.referenceOfficeBuild`);
    }
    if (!Array.isArray(data.reference) || data.reference.length === 0) {
      errors.push(`${rel}: reference must be a non-empty array`);
    }
    if (!Array.isArray(data.tests) || data.tests.length === 0) {
      errors.push(`${rel}: tests must be a non-empty array`);
    }
  }

  return { ok: errors.length === 0, errors, contractCount: files.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = validateContracts(ROOT);
  if (!result.ok) {
    console.error("Contract validation FAILED:\n - " + result.errors.join("\n - "));
    process.exit(1);
  }
  console.log(`Contract validation PASSED (${result.contractCount} contracts, 3000 catalog features).`);
}
