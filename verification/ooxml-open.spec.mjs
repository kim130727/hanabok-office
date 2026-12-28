import { structureDiff } from "./evidence.mjs";
import { compareOoxmlRoundTrip } from "./roundtrip-comparator.mjs";
import { test, expect } from "@playwright/test";
import { zipSync, unzipSync, strFromU8, strToU8 } from "fflate";
import { readFile, writeFile } from "node:fs/promises";

for (const [format, file] of Object.entries({
  docx: "korean-official-doc.docx",
  xlsx: "budget-summary.xlsx",
  pptx: "worship-slides.pptx",
})) {
  for (const corrupt of [false, true]) {
    test(format + (corrupt ? " CRC 오류 차단" : " 정상 문서 열기"), async ({ page }, info) => {
      await page.route(/^https?:/, route =>
        new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
      const workers = [];
      page.on("worker", worker => workers.push(worker));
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
        expect(workers.length).toBeGreaterThan(0);
      } else {
        await expect(canvas).toBeVisible();
        await expect(canvas.locator("canvas").first()).toBeAttached();
        await page.getByRole("button", {name:"파일", exact:true}).click();
        const download = page.waitForEvent("download");
        await page.getByRole("button", {name:"편집본 저장", exact:true}).click();
        const bytes = await readFile(await (await download).path());
        const diff = compareOoxmlRoundTrip(buffer, bytes, {expectedFormat: format});
        const diffPath = info.outputPath("ooxml-diff.json");
        await writeFile(diffPath, JSON.stringify(structureDiff(diff),null,2));
        await info.attach("ooxml-diff.json", {path:diffPath, contentType:"application/json"});
        expect(diff.errors).toEqual([]);
        await page.getByRole("button", { name: "빠른 저장", exact: true }).click();
        await expect(page.getByText("v2", { exact: true }).first()).toBeVisible();
      }
    });
  }
}

for (const blocked of [false, true]) {
  test(blocked ? "Worker 차단 시 동일한 안전 검사" : "대형 파일 검사 중 화면 이벤트 처리", async ({ page }) => {
    await page.route(/^https?:/, route =>
      new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.addInitScript(disable => {
      window.inspection = { started: false, ticks: 0, response: null };
      window.Worker = class extends Worker {
        constructor(url, options) {
          if (disable) throw new DOMException("Worker disabled", "SecurityError");
          super(url, options);
        }
        postMessage(data, ...rest) {
          if (data?.format === "xlsx" && data.buffer instanceof ArrayBuffer) {
            window.inspection.started = true;
            const timer = setInterval(() => window.inspection.ticks++, 1);
            this.addEventListener("message", event => {
              clearInterval(timer);
              window.inspection.response = event.data;
            }, { once: true });
          }
          super.postMessage(data, ...rest);
        }
      };
    }, blocked);
    await page.goto("/");
    const data = Uint8Array.from({ length: blocked ? 1024 : 8 * 1024 * 1024 },
      (_, i) => (i * i + (i >>> 8)) % 251);
    const buffer = Buffer.from(zipSync({ "media.bin": data }, { level: 1 }));
    buffer[buffer.readUInt32LE(buffer.length - 6) + 16] ^= 1;
    await page.locator('input[type=file]').first().setInputFiles({
      name: "validation.xlsx", mimeType: "application/octet-stream", buffer,
    });
    await expect(page.getByText("XLSX 파일을 열 수 없습니다.", { exact: false }).last()).toBeVisible();
    await expect(page.locator(".hanabok-office-canvas")).toHaveCount(0);
    const result = await page.evaluate(() => window.inspection);
    expect(result.started).toBe(!blocked);
    if (!blocked) {
      expect(result.response).toMatch(/^ZIP_CRC/);
      expect(result.ticks).toBeGreaterThan(0);
    }
  });
}

for (const mode of ["preserved", "manual-loss", "auto-loss"]) {
  test("XLSX 확장 정보 " + mode, async ({ page }) => {
    await page.route(/^https?:/, route =>
      new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    const plain = await readFile("fixtures/xlsx/budget-summary.xlsx");
    const files = unzipSync(plain);
    if (mode !== "preserved") {
      // Simulate a serializer dropping the extension only at the worker input.
      // The real guard, storage adapter, error handling and downloads remain active.
      await page.addInitScript(candidate => {
        const post = Worker.prototype.postMessage;
        Worker.prototype.postMessage = function (data, ...rest) {
          if (data?.format === "xlsx" && data.original instanceof ArrayBuffer) {
            data = { ...data, buffer: Uint8Array.from(candidate).buffer };
          }
          return post.call(this, data, ...rest);
        };
      }, [...plain]);
    }
    files["xl/workbook.xml"] = strToU8(strFromU8(files["xl/workbook.xml"]).replace('mc:Ignorable="x15"',
      'mc:Ignorable="x15 vendor" xmlns:vendor="urn:hanabok:test" vendor:flag="keep"'));
    const buffer = Buffer.from(zipSync(files));
    await page.goto("/");
    await page.locator('input[type=file]').first().setInputFiles({
      name: "extension.xlsx", mimeType: "application/octet-stream", buffer,
    });
    await expect(page.getByTestId("xlsx-name-box")).toBeVisible();
    await page.getByRole("button", { name: "굵게", exact: true }).click();
    if (mode !== "auto-loss") await page.getByRole("button", { name: "빠른 저장", exact: true }).click();
    // The editor can replace the transient save message with its ready status.
    const status = mode === "preserved" ? page.getByText("v2", { exact: true })
      : page.getByText(/정보 손실 위험으로 저장 중단/);
    await expect(status.first()).toBeVisible();
    await page.getByRole("button", { name: "파일", exact: true }).click();
    const original = page.waitForEvent("download");
    await page.getByRole("button", { name: "원본 다운로드", exact: true }).click();
    const saved = await readFile(await (await original).path());
    if (mode === "preserved") {
      expect(strFromU8(unzipSync(saved)["xl/workbook.xml"])).toContain('vendor:flag="keep"');
    } else {
      expect(saved.equals(buffer)).toBe(true);
    }
    const copy = page.waitForEvent("download");
    await page.getByRole("button", { name: "편집본 저장", exact: true }).click();
    expect((await readFile(await (await copy).path())).length).toBeGreaterThan(0);
  });
}
