import { inspectOoxmlPackage } from "./ooxmlPackage.js";

/** Validate existing documents only. The host uses a zero-length buffer for new files. */
export function validateOfficeOpen(buffer: ArrayBuffer, format: "docx" | "xlsx" | "pptx"): Uint8Array {
  const bytes = new Uint8Array(buffer);
  try {
    const report = inspectOoxmlPackage(bytes, format);
    if (report.ok) return bytes;
    throw new Error(report.errors[0]);
  } catch (error) {
    const code = error instanceof Error ? error.message.split(":")[0] : "";
    const reason = code === "ZIP_BOMB_GUARD"
      ? "압축 해제 안전 한도를 초과했습니다."
      : code === "FORMAT_MISMATCH"
        ? "확장자와 실제 문서 형식이 다릅니다."
        : code === "ZIP_ENCRYPTED"
          ? "암호화된 ZIP은 지원하지 않습니다."
          : "문서 패키지가 손상되었거나 지원하지 않는 구조입니다.";
    throw new Error(`${format.toUpperCase()} 파일을 열 수 없습니다. ${reason}`, { cause: error });
  }
}
