import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { inspectOoxmlPackage } from "./ooxml-inspector.mjs";

const button = (page, name) => page.getByRole("button", {name, exact:true});
for (const race of ["change","rename","delete"]) {
  test("CORE-151~160 버전 비교 " + race, async ({page},info) => {
    const desktop = info.project.name === "desktop";
    const format = race === "rename" ? "docx" : race === "delete" ? "pptx" : "xlsx";
    const files = {docx:"korean-official-doc.docx",xlsx:"budget-summary.xlsx",pptx:"worship-slides.pptx"};
    if (desktop) info.annotations.push({type:"scope",description:format+" 단일 파일 버전 비교 및 사본 다운로드"});
    await page.route(/^https?:/, route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.goto(desktop ? "/" : "/?simulateConflict="+race+"&simulateEdits=cell");
    await page.locator("input[type=file]").first().setInputFiles("fixtures/"+format+"/"+files[format]);
    await expect(page.locator(".hanabok-office-canvas canvas").first()).toBeAttached();
    await button(page,"파일").click();
    await button(page,"정보").click();
    await page.locator('[data-command-id="core.121"]').fill("편집 중인 사본");
    await button(page,"적용").click();
    await button(page,desktop ? "버전" : "빠른 저장").click();
    const dialog = page.getByRole("dialog",{name:"버전 비교"});
    await expect(dialog).toBeVisible();
    const remote = dialog.locator('[data-command-id="core.157"]');
    const mine = dialog.locator('[data-command-id="core.156"]');
    await expect(mine.locator("p").last()).not.toContainText(/불러오는 중|미리보기|표시할 텍스트/);
    if (!desktop) {
      await expect(dialog.getByRole("alert")).toContainText("저장을 중단했습니다");
      if (race === "change") await expect(dialog.getByRole("alert")).toContainText("같은 셀");
      if (race === "rename") await expect(dialog.getByRole("alert")).toContainText("이름 변경");
      await dialog.locator("summary").click();
      await expect(dialog.locator("details p")).toHaveCount(1);
    }
    await button(page,"원본 재조회").click();
    await expect(remote).toContainText(desktop ? "ETag 1" : race === "delete" ? "원본 삭제" : race === "rename" ? "변경된 이름" : "ETag 2");
    if (race === "change") {
      const prefix = "verification/ribbon-snapshots/"+info.project.name+"/versions";
      await dialog.screenshot({path:prefix+".png"});
      await page.setViewportSize({width:480,height:650});
      await expect.poll(() => dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await button(page,"원본 재조회").focus();
      await page.keyboard.press("Tab");
      await expect(button(page,"사본 다운로드")).toBeFocused();
      await dialog.screenshot({path:prefix+"-narrow.png"});
    }
    const pending = page.waitForEvent("download");
    await button(page,"사본 다운로드").click();
    const data = await readFile(await (await pending).path());
    expect(inspectOoxmlPackage(data,format).readPartText("docProps/core.xml")).toContain("편집 중인 사본");
    if (!desktop) {
      await button(page,"새 문서로 저장").click();
      await expect(dialog.getByRole("status")).toContainText("사본 저장 완료");
      await expect(button(page,"새 문서로 저장")).toBeDisabled();
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    if (!desktop) {
      await page.setViewportSize({width:1440,height:900});
      await button(page,"빠른 저장").click();
      await expect(dialog.locator("details p")).toHaveCount(2);
      await expect(remote).toContainText(race === "delete" ? "원본 삭제" : race === "rename" ? "변경된 이름" : "ETag 2");
    }
  });
}
