export function inspectOoxmlPackage(
  input: Uint8Array,
  expectedFormat: "docx" | "xlsx" | "pptx",
): { ok: boolean; errors: string[] };
