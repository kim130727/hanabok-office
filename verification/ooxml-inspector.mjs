#!/usr/bin/env node
/**
 * OOXML (ECMA-376 Part 2 OPC) package integrity inspector.
 * Verifies:
 *  - ZIP structure, path traversal protection (CORE-067), zip bomb guard (CORE-067)
 *  - Presence of [Content_Types].xml and _rels/.rels (CORE-001)
 *  - Internal relationship target resolution (no dangling parts)
 *  - Macro / OLE detection (CORE-069)
 *  - Format root parts (DOCX / XLSX / PPTX)
 */
import zlib from "node:zlib";
import posixPath from "node:path/posix";
import CRC32 from "crc-32";
import { SaxesParser } from "saxes";

const EOCD_SIG = 0x06054b50;
const CD_SIG = 0x02014b50;
const LFH_SIG = 0x04034b50;

const DEFAULT_LIMITS = {
  maxEntries: 5000,
  maxTotalUncompressedBytes: 100 * 1024 * 1024, // 100 MiB
  maxCompressionRatio: 200,
};

function findEocdOffset(buf) {
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === EOCD_SIG) return i;
  }
  return -1;
}

export function readZipEntries(input, overrides = {}) {
  const limits = { ...DEFAULT_LIMITS, ...overrides };
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  const eocdOffset = findEocdOffset(buf);
  if (eocdOffset < 0) {
    throw new Error("INVALID_ZIP: End of Central Directory signature not found");
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdSize = buf.readUInt32LE(eocdOffset + 12);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);

  if (totalEntries > limits.maxEntries) {
    throw new Error(`ZIP_BOMB_GUARD: Entry count ${totalEntries} exceeds limit ${limits.maxEntries}`);
  }
  if (cdOffset + cdSize > eocdOffset) {
    throw new Error("INVALID_ZIP: Central directory exceeds buffer length");
  }

  const entries = new Map();
  let offset = cdOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < totalEntries; i++) {
    if (offset + 46 > cdOffset + cdSize || buf.readUInt32LE(offset) !== CD_SIG) {
      throw new Error(`INVALID_ZIP: Corrupt central directory header at index ${i}`);
    }
    const method = buf.readUInt16LE(offset + 10);
    const crc = buf.readUInt32LE(offset + 16);
    const compressedSize = buf.readUInt32LE(offset + 20);
    const uncompressedSize = buf.readUInt32LE(offset + 24);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const localHeaderOffset = buf.readUInt32LE(offset + 42);

    const rawName = buf.subarray(offset + 46, offset + 46 + nameLen).toString("utf8");
    offset += 46 + nameLen + extraLen + commentLen;
    if (offset > cdOffset + cdSize) throw new Error("INVALID_ZIP: Truncated directory entry");

    // CORE-067: Path traversal check
    if (
      !rawName || rawName.includes("\0") || /^[A-Za-z]:/.test(rawName) ||
      rawName.startsWith("/") ||
      rawName.startsWith("\\") ||
      rawName.includes("\\") ||
      rawName.split("/").includes("..")
    ) {
      throw new Error(`ZIP_PATH_TRAVERSAL: Unsafe entry path "${rawName}"`);
    }

    const name = posixPath.normalize(rawName);
    if (name === "." || /^[A-Za-z]:/.test(name)) throw new Error("ZIP_PATH_TRAVERSAL: Invalid path");
    if (entries.has(name)) throw new Error("ZIP_DUPLICATE: " + name);
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > limits.maxTotalUncompressedBytes) {
      throw new Error(`ZIP_BOMB_GUARD: Total uncompressed bytes ${totalUncompressed} exceeds limit`);
    }
    if (uncompressedSize > compressedSize * limits.maxCompressionRatio) {
      throw new Error(
        `ZIP_BOMB_GUARD: Compression ratio ${(uncompressedSize / compressedSize).toFixed(1)} exceeds limit on "${rawName}"`,
      );
    }

    entries.set(name, {
      name, rawName, crc,
      method,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
  }

  if (offset !== cdOffset + cdSize) throw new Error("INVALID_ZIP: Directory size mismatch");

  function readEntryBytes(name) {
    const meta = entries.get(name);
    if (!meta) return null;
    const lfh = meta.localHeaderOffset;
    if (lfh + 30 > buf.length || buf.readUInt32LE(lfh) !== LFH_SIG) {
      throw new Error(`INVALID_ZIP: Corrupt local file header for "${name}"`);
    }
    const nameLen = buf.readUInt16LE(lfh + 26);
    const extraLen = buf.readUInt16LE(lfh + 28);
    const dataStart = lfh + 30 + nameLen + extraLen;
    if (dataStart + meta.compressedSize > cdOffset || buf.readUInt16LE(lfh + 8) !== meta.method ||
        buf.subarray(lfh + 30, lfh + 30 + nameLen).toString("utf8") !== meta.rawName) {
      throw new Error("INVALID_ZIP: Local header mismatch for " + name);
    }
    const compressed = buf.subarray(dataStart, dataStart + meta.compressedSize);

    if (meta.method !== 0 && meta.method !== 8) throw new Error("UNSUPPORTED_ZIP_METHOD: " + meta.method);
    const bytes = meta.method === 0 ? compressed :
      zlib.inflateRawSync(compressed, { maxOutputLength: Math.max(1, meta.uncompressedSize) });
    if (bytes.length !== meta.uncompressedSize) throw new Error("INVALID_ZIP: Size mismatch for " + name);
    if ((CRC32.buf(bytes) >>> 0) !== meta.crc) throw new Error("ZIP_CRC: " + name);
    return bytes;
  }

  return { entries, readEntryBytes };
}

function parseMetadata(xml, name, errors) {
  const tags = [];
  const parser = new SaxesParser({ xmlns: true });
  const root = name === "[Content_Types].xml" ? "Types" : "Relationships";
  let depth = 0;
  parser.on("opentag", tag => {
    depth++;
    if (depth === 1 && tag.local !== root) errors.push("OPC_XML: Invalid root in " + name);
    if (depth === 2) {
      const attrs = Object.fromEntries(Object.entries(tag.attributes).map(([k, a]) => [k, a.value]));
      tags.push({ kind: tag.local, attrs });
    }
  });
  parser.on("closetag", () => depth--);
  try {
    parser.write(xml).close();
  } catch {
    errors.push("OPC_XML: Invalid XML in " + name);
  }
  return tags;
}

function checkContentTypes(tags, partNames, errors) {
  const defaults = new Map(), overrides = new Map();
  for (const { kind, attrs } of tags) {
    const isDefault = kind === "Default";
    const map = isDefault ? defaults : overrides;
    const key = isDefault ? attrs.Extension?.toLowerCase() : attrs.PartName;
    if (!key || (!isDefault && (kind !== "Override" || !key.startsWith("/"))) ||
        !attrs.ContentType?.trim() || map.has(key)) {
      errors.push("CONTENT_TYPE: Invalid or duplicate declaration " + key);
      continue;
    }
    map.set(key, attrs.ContentType);
  }
  const required = new Map([
    ["word/document.xml", "wordprocessingml.document"],
    ["xl/workbook.xml", "spreadsheetml.sheet"],
    ["ppt/presentation.xml", "presentationml.presentation"],
  ]);
  for (const name of partNames) {
    if (name.endsWith("/") || name === "[Content_Types].xml") continue;
    const ext = posixPath.basename(name).split(".").pop().toLowerCase();
    const type = overrides.get("/" + name) ?? defaults.get(ext);
    const expected = required.has(name) ? "application/vnd.openxmlformats-officedocument." + required.get(name) + ".main+xml"
      : ext === "rels" ? "application/vnd.openxmlformats-package.relationships+xml" : null;
    if (!type || (expected && type !== expected)) errors.push("CONTENT_TYPE: Missing or invalid type for " + name);
  }
}

function resolveRelTarget(relsPath, target) {
  if (target.startsWith("/")) return posixPath.normalize(target.slice(1));
  // e.g. "_rels/.rels" -> base ""
  // e.g. "word/_rels/document.xml.rels" -> base "word"
  const relsDir = posixPath.dirname(relsPath);
  const ownerDir = relsDir === "_rels" ? "" : posixPath.dirname(relsDir);
  return posixPath.normalize(ownerDir ? posixPath.join(ownerDir, target) : target);
}

/**
 * Inspects an OOXML buffer (.docx, .xlsx, .pptx) and returns a structured validation report.
 */
export function inspectOoxmlPackage(input, expectedFormat) {
  const errors = [];
  const warnings = [];
  const { entries, readEntryBytes } = readZipEntries(input);
  const partNames = [...entries.keys()];

  const hasContentTypes = entries.has("[Content_Types].xml");
  const hasRootRels = entries.has("_rels/.rels");
  if (!hasContentTypes) errors.push("Missing required OPC part: [Content_Types].xml");
  if (!hasRootRels) errors.push("Missing required OPC part: _rels/.rels");

  // CORE-066: Basic XXE / DOCTYPE guard on XML parts
  for (const name of partNames) {
    const bytes = readEntryBytes(name);
    if (name.endsWith(".xml") || name.endsWith(".rels")) {
      const text = bytes.toString("utf8");
      if (name === "[Content_Types].xml") checkContentTypes(parseMetadata(text, name, errors), partNames, errors);
      if (/<!DOCTYPE\b|<!ENTITY\b/i.test(text)) {
        errors.push(`XML_SECURITY: Forbidden DOCTYPE/ENTITY declaration in "${name}"`);
      }
    }
  }

  // CORE-069: Detect macros / OLE objects
  const securityFlags = {
    hasVbaMacros: partNames.some((n) => /vbaProject\.bin$/i.test(n)),
    hasOleObjects: partNames.some((n) => /embeddings\/oleObject/i.test(n)),
    externalRelationships: [],
  };

  // Validate all internal relationships resolve to existing ZIP entries
  const danglingTargets = [];
  let totalRelationships = 0;
  for (const name of partNames) {
    if (!name.endsWith(".rels")) continue;
    const xml = readEntryBytes(name).toString("utf8");
    const ids = new Set();
    for (const { kind, attrs } of parseMetadata(xml, name, errors)) {
      if (kind !== "Relationship") continue;
      const rel = { id: attrs.Id, target: attrs.Target, targetMode: attrs.TargetMode };
      if (!rel.id?.trim() || ids.has(rel.id)) errors.push("REL_ID: Missing or duplicate ID in " + name);
      ids.add(rel.id);
      totalRelationships++;
      if (rel.targetMode === "External") {
        securityFlags.externalRelationships.push({ relsPath: name, target: rel.target });
        continue;
      }
      if (rel.target?.startsWith("#")) continue;
      const resolved = resolveRelTarget(name, (rel.target ?? "").split("#")[0]);
      if (!rel.target || rel.target.startsWith("//") || !entries.has(resolved) || resolved.endsWith("/")) {
        danglingTargets.push({ relsPath: name, target: rel.target, resolved });
        errors.push(`DANGLING_REL: "${name}" -> "${rel.target}" (resolved "${resolved}" not found)`);
      }
    }
  }

  // Format-specific structural checks
  let detectedFormat = "unknown";
  if (entries.has("word/document.xml")) detectedFormat = "docx";
  else if (entries.has("xl/workbook.xml")) detectedFormat = "xlsx";
  else if (entries.has("ppt/presentation.xml")) detectedFormat = "pptx";

  if (expectedFormat && detectedFormat !== expectedFormat) {
    errors.push(`FORMAT_MISMATCH: expected "${expectedFormat}", detected "${detectedFormat}"`);
  }

  if (detectedFormat === "xlsx") {
    const hasSheet = partNames.some((n) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(n));
    if (!hasSheet) errors.push("XLSX_STRUCTURE: No worksheet part found under xl/worksheets/");
  } else if (detectedFormat === "pptx") {
    const hasSlide = partNames.some((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n));
    if (!hasSlide) errors.push("PPTX_STRUCTURE: No slide part found under ppt/slides/");
  }

  return {
    ok: errors.length === 0,
    detectedFormat,
    partCount: partNames.length,
    totalRelationships,
    danglingTargets,
    securityFlags,
    errors,
    warnings,
    partNames,
    readPartText(partName) {
      const bytes = readEntryBytes(partName);
      return bytes ? bytes.toString("utf8") : null;
    },
  };
}
