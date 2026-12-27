import { test, expect } from "@playwright/test";
import ExcelJS from "exceljs";

// Headless Chromium normally hides the native scrollbars, masking the resize loop.
test.use({
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
  deviceScaleFactor: 1.5,
  viewport: { width: 1200, height: 749 },
});

async function openReview(page, file) {
  await page.route(/^https?:/, route =>
    new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(file);
  await page.locator('.hb-home[data-engine="betteroffice-xlsx"]').waitFor();
  await page.getByRole("button", { name: "검토", exact: true }).first().click();
  const grid = page.getByTestId("xlsx-scroll");
  await grid.locator("canvas[data-painted-sheet]").waitFor();
  return grid;
}

test("XLSX 검토 탭에서 작은 시트의 스크롤바가 반복해서 나타나지 않는다", async ({ page }) => {
  const grid = await openReview(page, "fixtures/xlsx/budget-summary.xlsx");
  await page.evaluate(() => { document.documentElement.style.zoom = "1.5"; });
  // Adjacent heights exercise both rounding directions on both app shells.
  for (const height of [749, 750, 751, 752]) {
    await page.setViewportSize({ width: 1200, height });
    const frames = await grid.evaluate(async el => {
      const sizes = new Set();
      for (let frame = 0; frame < 22; frame++) {
        await new Promise(requestAnimationFrame);
        if (frame >= 6) sizes.add([el.clientWidth, el.clientHeight,
          el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight].join(","));
      }
      return [...sizes];
    });
    expect(frames, "viewport height " + height).toHaveLength(1);
    expect(frames[0]).toMatch(/,0,0$/);
  }
});

test("XLSX 검토 탭에서 큰 시트의 양축 스크롤과 셀 드래그가 유지된다", async ({ page }, info) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("스크롤");
  for (let row = 1; row <= 160; row++) {
    sheet.addRow(Array.from({ length: 48 }, (_, col) => row * 100 + col));
  }
  const grid = await openReview(page, {
    name: "scroll.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
  });
  const { x, y, w, h, dx, dy } = await grid.evaluate(el => {
    const { x, y } = el.getBoundingClientRect();
    return { x, y, w: el.clientWidth, h: el.clientHeight,
      dx: el.offsetWidth - el.clientWidth, dy: el.offsetHeight - el.clientHeight };
  });
  expect(Math.min(dx, dy)).toBeGreaterThan(0);
  async function drag(left, top, right, bottom) {
    await page.mouse.move(x + left, y + top);
    await page.mouse.down();
    await page.mouse.move(x + right, y + bottom, { steps: 12 });
    await page.mouse.up();
  }
  await drag(80, 40, 380, 160);
  const selection = await page.getByTestId("xlsx-selection").first().boundingBox();
  expect(selection.width).toBeGreaterThan(250);
  expect(selection.height).toBeGreaterThan(100);
  await info.attach("xlsx-review-selection", { body: await page.screenshot(), contentType: "image/png" });
  await drag(w + dx / 2, 26, w + dx / 2, 140);
  await expect.poll(() => grid.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await drag(55, h + dy / 2, 245, h + dy / 2);
  await expect.poll(() => grid.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  expect(await grid.evaluate(el => [el.clientWidth, el.clientHeight])).toEqual([w, h]);
});
