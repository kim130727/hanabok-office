#!/usr/bin/env node
/**
 * OOXML Round-Trip Structural Comparator (CORE-092 / CORE-093).
 * Compares two OOXML packages (original vs saved) without requiring byte-identical ZIPs:
 *  - Both packages must pass OPC integrity (`inspectOoxmlPackage`).
 *  - Detects silently dropped parts (styles, numbering, media, notes, customXml, etc.).
 *  - Detects dropped internal relationships.
 *  - Reports added, removed, and modified parts cleanly.
 */
import crypto from "node:crypto";
import { compareMarkup } from "./markup-compatibility.mjs";
import { inspectOoxmlPackage, readZipEntries } from "./ooxml-inspector.mjs";

function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function normalizeXmlForDiff(xml) {
  return xml.replace(/\r\n/g, "\n").replace(/>\s+</g, "><").trim();
}

/**
 * Compares `beforeBuf` and `afterBuf` as OOXML packages.
 * Options:
 *  - expectedFormat: 'docx' | 'xlsx' | 'pptx'
 *  - allowAddedParts: boolean (default true)
 *  - allowedRemovedParts: string[] (default [])
 */
export function compareOoxmlRoundTrip(beforeBuf, afterBuf, options = {}) {
  const { expectedFormat, allowAddedParts = true, allowedRemovedParts = [] } = options;
  const allowedRemoved = new Set(allowedRemovedParts);

  const beforeReport = inspectOoxmlPackage(beforeBuf, expectedFormat);
  const afterReport = inspectOoxmlPackage(afterBuf, expectedFormat);

  const errors = [];
  if (!beforeReport.ok) errors.push(...beforeReport.errors.map((e) => `BEFORE: ${e}`));
  if (!afterReport.ok) errors.push(...afterReport.errors.map((e) => `AFTER: ${e}`));

  const beforeZip = readZipEntries(beforeBuf);
  const afterZip = readZipEntries(afterBuf);

  const beforeParts = new Set([...beforeZip.entries.keys()].filter(name => !name.endsWith("/")));
  const afterParts = new Set([...afterZip.entries.keys()].filter(name => !name.endsWith("/")));

  const removedParts = [...beforeParts].filter((p) => !afterParts.has(p));
  const addedParts = [...afterParts].filter((p) => !beforeParts.has(p));
  const modifiedParts = [];
  const identicalParts = [];

  for (const part of beforeParts) {
    if (!afterParts.has(part)) continue;
    const bBytes = beforeZip.readEntryBytes(part);
    const aBytes = afterZip.readEntryBytes(part);
    if (part.endsWith(".xml") || part.endsWith(".rels")) {
      const bNorm = normalizeXmlForDiff(bBytes.toString("utf8"));
      const aNorm = normalizeXmlForDiff(aBytes.toString("utf8"));
      if (bNorm === aNorm) identicalParts.push(part);
      else modifiedParts.push(part);
    } else if (sha256(bBytes) === sha256(aBytes)) {
      identicalParts.push(part);
    } else {
      modifiedParts.push(part);
    }
  }

  const unexpectedRemoved = removedParts.filter((p) => !allowedRemoved.has(p));
  if (unexpectedRemoved.length > 0) {
    errors.push(`SILENT_PART_LOSS: Removed parts without allowance: ${unexpectedRemoved.join(", ")}`);
  }
  if (!allowAddedParts && addedParts.length > 0) {
    errors.push(`UNEXPECTED_ADDED_PARTS: ${addedParts.join(", ")}`);
  }

  const markup = compareMarkup(beforeReport, afterReport, allowedRemoved, new Set(options.supportedNamespaces));
  errors.push(...markup.errors);
  return {
    markup,
    warnings: markup.warnings,
    ok: errors.length === 0,
    format: afterReport.detectedFormat,
    beforePartCount: beforeParts.size,
    afterPartCount: afterParts.size,
    identicalParts,
    modifiedParts,
    addedParts,
    removedParts,
    errors,
  };
}
