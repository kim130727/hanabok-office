import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

for (const [format, file] of Object.entries({
  docx: "korean-official-doc.docx",
  xlsx: "budget-summary.xlsx",
  pptx: "worship-slides.pptx",
})) {
  for (const corrupt of [false, true]) {
    test(format + (corrupt ? " CRC 오류 차단" : " 정상 문서 열기"), async ({ page }) => {
      await page.route(/^https?:/, route =>
        new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
      await page.goto("/");
      const buffer = await readFile("fixtures/" + format + "/" + file);
      if (corrupt) {
        // Flip the first central-directory checksum, leaving compressed data intact.
        const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
        buffer[buffer.readUInt32LE(end + 16) + 16] ^= 1;
      }
      await page.locator('input[type=file]').first().setInputFiles({
        name: file, mimeType: "application/octet-stream", buffer,
      });
      const canvas = page.locator(".hanabok-office-canvas");
      if (corrupt) {
        await expect(page.getByText(format.toUpperCase() + " 파일을 열 수 없습니다.", { exact: false }).last()).toBeVisible();
        await expect(canvas).toHaveCount(0);
      } else {
        await expect(canvas).toBeVisible();
        await expect(canvas.locator("canvas").first()).toBeAttached();
      }
    });
  }
}
