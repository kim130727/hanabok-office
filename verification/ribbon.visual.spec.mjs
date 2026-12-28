import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { readZipEntries } from "./ooxml-inspector.mjs";

for (const [engine, file] of Object.entries({
  docx: "korean-official-doc.docx",
  xlsx: "budget-summary.xlsx",
  pptx: "worship-slides.pptx",
})) {
  test(engine + " 리본", async ({ page }) => {
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route(/^https?:\/\//, route => {
      const url = new URL(route.request().url());
      return url.hostname === "127.0.0.1" ? route.continue() : route.abort();
    });
    await page.goto("/");
    await page.locator('input[type=file]').first().setInputFiles("fixtures/" + engine + "/" + file);
    const home = page.locator('.hb-home[data-engine="betteroffice-' + engine + '"]');
    await expect(home).toBeVisible();
    if (engine === "xlsx" || engine === "pptx") {
      await expect(home.locator('[data-command="bold"]')).toHaveCount(1);
      await expect(page.getByTestId(engine + "-formatting-toolbar")).toHaveCount(0);
      if (engine === "xlsx") {
        await expect(page.getByTestId("xlsx-name-box")).toBeVisible();
        await expect(page.getByTestId("xlsx-formula-input")).toBeVisible();
        await expect(page.getByTestId("xlsx-sheet-tabs")).toBeVisible();
      } else {
        await expect(page.getByTestId("pptx-editor-toolbar")).toHaveCount(0);
        await expect(page.getByTestId("pptx-slide-canvas")).toBeVisible();
        await expect(page.getByRole("button", { name: /2개 중 2번째 슬라이드/ })).toBeVisible();
      }
    }
    const button = name => home.getByRole("button", {name, exact:true});
    await page.evaluate(() => document.fonts.ready);
    await expect(home).toHaveScreenshot(engine + "-wide.png");
    expect(await home.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(home.getByLabel("글자 크기",{exact:true})).toHaveCount(1);
    if (engine === "docx") {
      await button("글자색 선택").focus();
      await page.keyboard.press("Alt+ArrowDown");
      await expect(button("글자색 #172334")).toBeFocused();
      await expect(home.locator(".hb-flyout:popover-open")).toHaveScreenshot("font-color.png");
      await page.keyboard.press("Escape");
      await expect(button("글자색 선택")).toBeFocused();
      await button("스타일 목록").click();
      await expect(button("제목 3")).toBeVisible();
    } else if (engine === "xlsx") {
      await button("테두리").click();
      await expect(button("이중선")).toBeVisible();
      await expect(home.locator(".hb-flyout:popover-open")).toHaveScreenshot("borders.png");
    } else {
      await button("도형 선택").click();
      await expect(button("육각형")).toBeVisible();
      await expect(home.locator(".hb-flyout:popover-open")).toHaveScreenshot("shapes.png");
    }
    await page.keyboard.press("Escape");
    await page.evaluate(() => document.activeElement?.blur());
    await page.setViewportSize({width:1024,height:768});
    await expect(home).toHaveScreenshot(engine + "-compact.png");
    expect(await home.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.setViewportSize({width: 960,height: 600});
    expect(await home.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await button("하나복 도구").click();
    await expect(home.locator(".hb-extras")).toBeVisible();
    await page.keyboard.press("Escape");
    // Google Docs-style compact header collapse: hides upper menu/workspace bar while keeping pill toolbar visible.
    const expandedY = (await home.boundingBox()).y;
    await page.getByRole("button", { name: "메뉴 숨기기", exact: true }).click();
    await expect(home).toBeVisible();
    expect((await home.boundingBox()).y).toBeLessThan(expandedY - 20);
    await page.getByRole("button", { name: "메뉴 표시", exact: true }).click();
    expect((await home.boundingBox()).y).toBeGreaterThanOrEqual(expandedY - 1);
    if (engine === "docx") {
      const height = (await home.boundingBox()).height;
      for (const [tab, label] of Object.entries({
        insert:"삽입", design:"디자인", layout:"레이아웃", review:"검토", view:"보기",
      })) {
        await page.getByRole("button", {name:label, exact:true}).click();
        const panel = page.locator('.hb-docx-tab[data-tab="' + tab + '"]');
        await expect(panel).toBeVisible();
        expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        expect(Math.abs((await panel.boundingBox()).height - height)).toBeLessThan(2);
        await expect(panel).toHaveScreenshot("docx-" + tab + ".png");
        if (tab === "insert") {
          await panel.getByRole("button", {name:"표 삽입"}).press("ArrowDown");
          await expect(panel.getByRole("button", {name:"표 2×2"})).toBeFocused();
          await page.keyboard.press("Escape");
          await expect(panel.locator('[data-command="tableAction"]')).toHaveCount(0);
        }
      }
      await page.getByRole("button",{name:"홈",exact:true}).click();
      // Check the document's laid-out text, not just the toolbar toggle.
      const body = page.locator('.layout-run-text').filter({ hasText: "본 문서는" }).first();
      async function selectStart() {
        // The layout mirror is replaced asynchronously after each formatting change.
        await expect.poll(async () => {
          const box = await body.boundingBox();
          if (!box) return false;
          await page.mouse.click(box.x + 2, box.y + box.height / 2);
          return page.evaluate(() => document.activeElement?.tagName === "TEXTAREA");
        }).toBe(true);
        await page.keyboard.press("Home");
      }
      await selectStart();
      await page.keyboard.press("Shift+End");
      for (const [name, prop, value] of [
        ["굵게", "font-weight", "700"],
        ["기울임", "font-style", "italic"],
      ]) {
        await button(name).click();
        await expect(body).toHaveCSS(prop, value);
        await button(name).click();
        await expect(body).not.toHaveCSS(prop, value);
      }
      const size = home.getByLabel("글자 크기", {exact: true});
      const bold = button("굵게");
      const initial = await bold.getAttribute("aria-pressed");
      await bold.click();
      await expect(bold).not.toHaveAttribute("aria-pressed", initial);
      await bold.click();
      await expect(bold).toHaveAttribute("aria-pressed", initial);
      await size.fill("401");
      await expect(size).toHaveAttribute("aria-invalid", "true");
      await size.press("Escape");
      await expect(size).not.toHaveValue("401");
      await button("글자색 선택").click();
      await button("글자색 #dc2626").click();
      await expect(button("글자색")).toHaveAttribute("title", /dc2626/);
      await selectStart();
      for (let i = 0; i < "본 문서는".length; i++) await page.keyboard.press("Shift+ArrowRight");
      for (const name of ["굵게", "기울임", "밑줄"]) {
        await button(name).click();
        await expect(button(name)).toHaveAttribute("aria-pressed", "true");
        if (name === "굵게") await expect(body).toHaveCSS("font-weight","700");
        if (name === "기울임") await expect(body).toHaveCSS("font-style","italic");
      }
      await expect(page.locator("canvas[data-hb-oblique]")).toHaveCount(1);
      await page.keyboard.press("ArrowRight");
      // The canvas repaginates as fonts load. Keep a screenshot for inspection
      // and assert the selection's actual style and exported run independently.
      await test.info().attach("docx-formatted", {
        contentType: "image/png",
        body: await page.screenshot({
          clip: { x: 0, y: Math.floor((await home.boundingBox()).y), width: 960, height: 390 },
        }),
      });
      await page.getByRole("button", {name:"파일", exact:true}).click();
      const download = page.waitForEvent("download");
      await page.getByRole("button", {name:"편집본 저장", exact:true}).click();
      const bytes = await readFile(await (await download).path());
      const xml = readZipEntries(bytes).readEntryBytes("word/document.xml").toString("utf8");
      const run = xml.match(/<w:r\b[^>]*>[\s\S]*?<\/w:r>/g).find(r => r.includes("본 문서는"));
      expect(run).toContain("<w:b/>");
      expect(run).toContain("<w:i/>");
      expect(run).toContain('<w:u w:val="single"/>');
      await page.getByRole("button",{name:"레이아웃",exact:true}).click();
      await page.getByRole("button",{name:"문단 방향",exact:true}).click();
      await expect(page.getByRole("button",{name:"문단 오른쪽에서 왼쪽"})).toBeVisible();
      await page.keyboard.press("Escape");
      // Contextual table/picture tabs: hidden outside table/picture, table tab appears inside table.
      const tableTab = page.getByRole("button", { name: "표", exact: true });
      const pictureTab = page.getByRole("button", { name: "그림", exact: true });
      await expect(tableTab).toHaveCount(0);
      await expect(pictureTab).toHaveCount(0);
      const cell = page.locator(".layout-run-text").filter({ hasText: "예배부" }).first();
      await cell.scrollIntoViewIfNeeded();
      const cellBox = await cell.boundingBox();
      expect(cellBox).toBeTruthy();
      await page.mouse.click(cellBox.x + 4, cellBox.y + cellBox.height / 2);
      await expect(tableTab).toBeVisible();
      await tableTab.click();
      const tablePanel = page.locator('.hb-docx-tab[data-tab="table"]');
      await expect(tablePanel).toBeVisible();
      expect(await tablePanel.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await tablePanel.getByRole("button", { name: "선택", exact: true }).click();
      await expect(tablePanel.getByRole("button", { name: "표 행 선택", exact: true })).toBeVisible();
      await expect(tablePanel.getByRole("button", { name: "표 전체 선택", exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      // Clicking back into body text outside the table hides the contextual tab and returns to Home.
      await body.scrollIntoViewIfNeeded();
      const bodyBack = await body.boundingBox();
      await page.mouse.click(bodyBack.x + 4, bodyBack.y + bodyBack.height / 2);
      await expect(tableTab).toHaveCount(0);
      await expect(home).toBeVisible();
    } else if (engine === "xlsx") {
      const height = (await home.boundingBox()).height;
      for (const [tab, label] of Object.entries({
        insert: "삽입", review: "검토", view: "보기",
      })) {
        await page.getByRole("button", { name: label, exact: true }).click();
        const panel = page.locator('.hb-xlsx-tab[data-tab="' + tab + '"]');
        await expect(panel).toBeVisible();
        expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        expect(Math.abs((await panel.boundingBox()).height - height)).toBeLessThan(2);
        await expect(panel).toHaveScreenshot("xlsx-" + tab + ".png");
        if (tab === "insert") {
          await panel.getByRole("button", { name: "행", exact: true }).press("ArrowDown");
          await expect(panel.getByRole("button", { name: "위에 행", exact: true })).toBeFocused();
          await page.keyboard.press("Escape");
          await expect(panel.getByRole("button", { name: "행", exact: true })).toBeFocused();
        }
      }
      await page.getByRole("button", { name: "홈", exact: true }).click();
      const bold = button("굵게");
      const initialBold = await bold.getAttribute("aria-pressed");
      await bold.click();
      await expect(bold).not.toHaveAttribute("aria-pressed", initialBold);
      if (initialBold === "true") {
        await bold.click();
        await expect(bold).toHaveAttribute("aria-pressed", "true");
      }
      await button("채우기 색 선택").click();
      await button("채우기 색 #fef3c7").click();
      await expect(button("채우기 색")).toHaveAttribute("title", /fef3c7/i);
      await button("테두리").click();
      await button("이중선").click();
      await button("테두리").click();
      await button("모든 테두리").click();
      await page.getByRole("button", { name: "파일", exact: true }).click();
      const download = page.waitForEvent("download");
      await page.getByRole("button", { name: "편집본 저장", exact: true }).click();
      const savedPath = await (await download).path();
      const bytes = await readFile(savedPath);
      const stylesXml = readZipEntries(bytes).readEntryBytes("xl/styles.xml").toString("utf8");
      expect(stylesXml).toMatch(/<b\s*\/?>/i);
      expect(stylesXml.toUpperCase()).toContain("FEF3C7");
      expect(stylesXml).toContain('style="double"');
      // Cold-reopen the saved workbook and verify it loads cleanly without errors.
      await page.goto("/");
      await page.locator("input[type=file]").first().setInputFiles({
        name: "reopened-budget.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        buffer: bytes,
      });
      await expect(home).toBeVisible();
    } else if (engine === "pptx") {
      const height = (await home.boundingBox()).height;
      for (const [tab, label] of Object.entries({
        insert: "삽입", design: "디자인", review: "검토", view: "보기",
      })) {
        await page.getByRole("button", { name: label, exact: true }).click();
        const panel = page.locator('.hb-pptx-tab[data-tab="' + tab + '"]');
        await expect(panel).toBeVisible();
        expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        expect(Math.abs((await panel.boundingBox()).height - height)).toBeLessThan(2);
        await expect(panel).toHaveScreenshot("pptx-" + tab + ".png");
        if (tab === "insert") {
          await panel.getByRole("button", { name: "도형 선택", exact: true }).press("ArrowDown");
          await expect(panel.getByRole("button", { name: "사각형", exact: true })).toBeFocused();
          await page.keyboard.press("Escape");
          await expect(panel.getByRole("button", { name: "도형 선택", exact: true })).toBeFocused();
        }
      }
      await page.getByRole("button", { name: "삽입", exact: true }).click();
      const insertPanel = page.locator('.hb-pptx-tab[data-tab="insert"]');
      await insertPanel.getByRole("button", { name: "새 슬라이드", exact: true }).click();
      await insertPanel.getByRole("button", { name: "도형 선택", exact: true }).click();
      await insertPanel.getByRole("button", { name: "육각형", exact: true }).click();
      const canvas = page.locator("canvas").last();
      const cbox = await canvas.boundingBox();
      expect(cbox).toBeTruthy();
      await page.mouse.move(cbox.x + cbox.width * 0.35, cbox.y + cbox.height * 0.35);
      await page.mouse.down();
      await page.mouse.move(cbox.x + cbox.width * 0.65, cbox.y + cbox.height * 0.65, { steps: 6 });
      await page.mouse.up();
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "파일", exact: true }).click();
      const download = page.waitForEvent("download");
      await page.getByRole("button", { name: "편집본 저장", exact: true }).click();
      const bytes = await readFile(await (await download).path());
      const zip = readZipEntries(bytes);
      const slideNames = [...zip.entries.keys()].filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k));
      expect(slideNames.length).toBeGreaterThanOrEqual(3);
      const allSlidesXml = slideNames.map(k => zip.readEntryBytes(k).toString("utf8")).join("\n");
      expect(allSlidesXml).toContain('prst="hexagon"');
      // Cold-reopen the saved presentation and verify it loads cleanly without errors.
      await page.goto("/");
      await page.locator("input[type=file]").first().setInputFiles({
        name: "reopened-slides.pptx",
        mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        buffer: bytes,
      });
      await expect(home).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}

test("CORE 읽기 전용 권한 (복사 허용 · 편집 및 저장 차단)", async ({ page }, testInfo) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route(/^https?:\/\//, route => {
    const url = new URL(route.request().url());
    return url.hostname === "127.0.0.1" ? route.continue() : route.abort();
  });
  await page.goto("/?readonly=1");
  if (testInfo.project.name === "demo") {
    await page.getByText("2026년 교육부 수련회 계획서 (샘플)").first().click();
  } else {
    await page.locator("input[type=file]").first().setInputFiles("fixtures/docx/korean-official-doc.docx");
  }
  const home = page.locator('.hb-home[data-engine="betteroffice-docx"]');
  await expect(home).toBeVisible();
  await expect(page.getByText("읽기 전용", { exact: true }).first()).toBeVisible();
  // Quick-access save & undo are blocked; editing buttons are disabled.
  await expect(page.getByRole("button", { name: "빠른 저장", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "빠른 실행 취소", exact: true })).toBeDisabled();
  for (const name of ["굵게", "기울임", "붙여넣기", "잘라내기"]) {
    await expect(home.getByRole("button", { name, exact: true })).toBeDisabled();
  }
  // Viewing & copy commands remain allowed after selecting content.
  await expect(home.getByRole("button", { name: "찾기", exact: true })).toBeEnabled();
  const selectAll = home.getByRole("button", { name: "전체 선택", exact: true });
  await expect(selectAll).toBeEnabled();
  await selectAll.click();
  await expect(home.getByRole("button", { name: "복사", exact: true })).toBeEnabled();
  // File tab blocks save & edited-copy download while keeping original download enabled.
  const fileTab = page.getByRole("button", { name: /^파일/, exact: false }).first();
  await fileTab.click();
  await expect(page.getByRole("button", { name: "저장", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "편집본 저장", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "원본 다운로드", exact: true })).toBeEnabled();
  expect(errors).toEqual([]);
});
