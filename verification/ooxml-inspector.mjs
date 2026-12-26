#!/usr/bin/env node
/**
 * Zero-dependency OOXML (ECMA-376 Part 2 OPC) package integrity inspector.
 * Verifies:
 *  - ZIP structure, path traversal protection (CORE-067), zip bomb guard (CORE-067)
 *  - Presence of [Content_Types].xml and _rels/.rels (CORE-001)
 *  - Internal relationship target resolution (no dangling parts)
 *  - Macro / OLE detection (CORE-069)
 *  - Format root parts (DOCX / XLSX / PPTX)
 */
import zlib from "node:zlib";
import posixPath from "node:path/posix";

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

export function readZipEntries(input, limits = DEFAULT_LIMITS) {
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
  if (cdOffset + cdSize > buf.length) {
    throw new Error("INVALID_ZIP: Central directory exceeds buffer length");
  }

  const entries = new Map();
  let offset = cdOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < totalEntries; i++) {
    if (offset + 46 > buf.length || buf.readUInt32LE(offset) !== CD_SIG) {
      throw new Error(`INVALID_ZIP: Corrupt central directory header at index ${i}`);
    }
    const method = buf.readUInt16LE(offset + 10);
    const compressedSize = buf.readUInt32LE(offset + 20);
    const uncompressedSize = buf.readUInt32LE(offset + 24);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const localHeaderOffset = buf.readUInt32LE(offset + 42);

    const rawName = buf.subarray(offset + 46, offset + 46 + nameLen).toString("utf8");
    offset += 46 + nameLen + extraLen + commentLen;

    // CORE-067: Path traversal check
    if (
      rawName.startsWith("/") ||
      rawName.startsWith("\\") ||
      rawName.includes("\\") ||
      rawName.split("/").includes("..")
    ) {
      throw new Error(`ZIP_PATH_TRAVERSAL: Unsafe entry path "${rawName}"`);
    }

    totalUncompressed += uncompressedSize;
    if (totalUncompressed > limits.maxTotalUncompressedBytes) {
      throw new Error(`ZIP_BOMB_GUARD: Total uncompressed bytes ${totalUncompressed} exceeds limit`);
    }
    if (compressedSize > 0 && uncompressedSize / compressedSize > limits.maxCompressionRatio) {
      throw new Error(
        `ZIP_BOMB_GUARD: Compression ratio ${(uncompressedSize / compressedSize).toFixed(1)} exceeds limit on "${rawName}"`,
      );
    }

    entries.set(rawName, {
      name: rawName,
      method,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
  }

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
    const compressed = buf.subarray(dataStart, dataStart + meta.compressedSize);

    if (meta.method === 0) return compressed;
    if (meta.method === 8) return zlib.inflateRawSync(compressed);
    throw new Error(`UNSUPPORTED_ZIP_METHOD: method ${meta.method} on "${name}"`);
  }

  return { entries, readEntryBytes };
}

function parseRelationships(xml) {
  const rels = [];
  const tagRegex = /<Relationship\b([^>]+?)\/?>/g;
  let m;
  while ((m = tagRegex.exec(xml)) !== null) {
    const attrs = m[1];
    const id = attrs.match(/\bId="([^"]+)"/)?.[1] ?? "";
    const type = attrs.match(/\bType="([^"]+)"/)?.[1] ?? "";
    const target = attrs.match(/\bTarget="([^"]+)"/)?.[1] ?? "";
    const targetMode = attrs.match(/\bTargetMode="([^"]+)"/)?.[1] ?? "Internal";
    rels.push({ id, type, target, targetMode });
  }
  return rels;
}

function resolveRelTarget(relsPath, target) {
  if (target.startsWith("/")) return target.slice(1);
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
    if (name.endsWith(".xml") || name.endsWith(".rels")) {
      const text = readEntryBytes(name).toString("utf8");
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
    const rels = parseRelationships(xml);
    for (const rel of rels) {
      totalRelationships++;
      if (rel.targetMode === "External") {
        securityFlags.externalRelationships.push({ relsPath: name, target: rel.target });
        continue;
      }
      if (!rel.target || rel.target.startsWith("#")) continue;
      const resolved = resolveRelTarget(name, rel.target.split("#")[0]);
      if (!entries.has(resolved)) {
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
