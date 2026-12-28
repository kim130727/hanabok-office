import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { inspectOoxmlPackage } from "./ooxml-inspector.mjs";

const files = { docx: "korean-official-doc.docx", xlsx: "budget-summary.xlsx", pptx: "worship-slides.pptx" };
const button = (page, name) => page.getByRole("button", {name, exact:true});
for (const [format, file] of Object.entries(files)) {
  test("CORE-141~150 오프라인 복구 " + format, async ({page, context}, info) => {
    await page.route(/^https?:/, route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    const path = "fixtures/" + format + "/" + file;
    const dialog = page.getByRole("dialog", {name:"초안 복구"});
    const title = page.locator('[data-command-id="core.121"]');
    const open = async input => {
      await page.goto("/");
      await page.locator("input[type=file]").first().setInputFiles(input);
      await expect(page.locator(".hanabok-office-canvas canvas").first()).toBeAttached();
      await button(page,"파일").click();
      await button(page,"복구").click();
    };
    await open(path);
    await expect(dialog.getByRole("status")).toContainText("없습니다");
    await dialog.getByLabel("오프라인 자동 저장 간격").selectOption("3");
    await page.keyboard.press("Escape");
    await button(page,"정보").click();
    await title.fill("오프라인 편집본");
    await context.setOffline(true);
    await button(page,"적용").click();
    await expect(page.getByText(/기기 초안 저장 완료/).first()).toBeAttached({timeout:7000});
    await context.setOffline(false);
    const restore = button(page,"복구 후 저장");
    if (format === "xlsx") {
      await open({name:"other.xlsx", mimeType:"application/octet-stream", buffer:await readFile(path)});
      await expect(dialog.getByRole("status")).toContainText("원본이 다르거나");
      await expect(restore).toBeDisabled();
      const download = page.waitForEvent("download");
      await button(page,"초안 다운로드").click();
      const bytes = await readFile(await (await download).path());
      expect(inspectOoxmlPackage(bytes, format).readPartText("docProps/core.xml")).toContain("오프라인 편집본");
      await button(page,"무시").click();
      await button(page,"취소").click();
    }
    await open(path);
    await expect(restore).toBeEnabled();
    if (format === "xlsx") {
      const prefix = "verification/ribbon-snapshots/" + info.project.name + "/recovery";
      await dialog.screenshot({path:prefix+".png"});
      await page.setViewportSize({width:480,height:650});
      await expect.poll(() => dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await dialog.getByLabel("오프라인 자동 저장 간격").focus();
      await page.keyboard.press("Tab");
      await expect(dialog.getByLabel(/미동기화 초안/)).toBeFocused();
      await dialog.screenshot({path:prefix+"-narrow.png"});
      await page.setViewportSize({width:1440,height:900});
    }
    await restore.click();
    await button(page,"저장 확인").click();
    await expect(page.getByText("v2",{exact:true}).first()).toBeVisible();
    await expect(page.locator(".hanabok-office-canvas canvas").first()).toBeAttached();
    await button(page,"복구").click();
    await expect(dialog.getByRole("status")).toContainText("없습니다");
    await button(page,"닫기").click();
    await button(page,"정보").click();
    await expect(title).toHaveValue("오프라인 편집본");
    if (format === "xlsx") {
      await title.fill("삭제 대상");
      await context.setOffline(true);
      await button(page,"적용").click();
      await expect(page.getByText(/기기 초안 저장 완료/).first()).toBeAttached();
      await context.setOffline(false);
      await button(page,"복구").click();
      await button(page,"무시").click();
      await button(page,"삭제 확인").click();
      await expect(dialog.getByRole("status")).toContainText("없습니다");
      await open(path);
      await expect(dialog.getByRole("status")).toContainText("없습니다");
    }
  });
}
