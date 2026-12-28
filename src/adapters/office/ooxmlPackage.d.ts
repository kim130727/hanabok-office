export function inspectOoxmlPackage(
  input: Uint8Array,
  expectedFormat: "docx" | "xlsx" | "pptx",
): { ok: boolean; errors: string[] };

export function readZipEntries(input: Uint8Array): {
  entries: Map<string, unknown>;
  readEntryBytes(name: string): Uint8Array | null;
};
