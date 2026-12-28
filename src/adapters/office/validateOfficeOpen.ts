import InspectionWorker from "./ooxmlInspection.worker?worker&inline";

type Format = "docx" | "xlsx" | "pptx";

async function inspect(buffer: ArrayBuffer, format: Format, signal: AbortSignal): Promise<string | null> {
  signal.throwIfAborted();
  let worker: Worker | undefined;
  let abort: (() => void) | undefined;
  try {
    worker = new InspectionWorker({ name: "hanabok-ooxml" });
    const active = worker;
    return await new Promise<string | null>((resolve, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      active.onmessage = event => resolve(event.data);
      active.onerror = event => { event.preventDefault(); reject(new Error("Worker unavailable")); };
      active.onmessageerror = () => reject(new Error("Worker message error"));
      // Keep the host's original buffer attached for editing and downloading.
      active.postMessage({ buffer, format });
    });
  } catch {
    signal.throwIfAborted();
    // Hosts may disable blob workers in their content security policy.
    const { inspectOoxmlPackage } = await import("./ooxmlPackage.js");
    signal.throwIfAborted();
    return inspectOoxmlPackage(new Uint8Array(buffer), format).errors[0] ?? null;
  } finally {
    if (abort) signal.removeEventListener("abort", abort);
    worker?.terminate();
  }
}

/** Validate existing documents only. The host uses a zero-length buffer for new files. */
export async function validateOfficeOpen(buffer: ArrayBuffer, format: Format, signal: AbortSignal): Promise<Uint8Array> {
  const bytes = new Uint8Array(buffer);
  try {
    const failure = await inspect(buffer, format, signal);
    if (failure === null) return bytes;
    throw new Error(failure);
  } catch (error) {
    signal.throwIfAborted();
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
