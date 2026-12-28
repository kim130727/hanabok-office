import { inspectOoxmlPackage } from "./ooxmlPackage.js";

self.onmessage = ({ data }: MessageEvent<{ buffer: ArrayBuffer; format: "docx" | "xlsx" | "pptx" }>) => {
  try {
    const report = inspectOoxmlPackage(new Uint8Array(data.buffer), data.format);
    self.postMessage(report.errors[0] ?? null);
  } catch (error) {
    self.postMessage(error instanceof Error ? error.message : "INVALID_ZIP");
  }
};
