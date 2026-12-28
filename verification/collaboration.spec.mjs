import { test, expect } from "@playwright/test";

test("CORE-271~280 협업 상태와 로컬 변경", async ({page}, info) => {
  const demo = info.project.name === "demo";
  const button = name => page.getByRole("button", {name, exact:true});
  await page.route(/^https?:/, route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  await page.goto(demo ? "/?simulatePresence=1" : "/");
  await page.locator("input[type=file]").first().setInputFiles("fixtures/xlsx/budget-summary.xlsx");
  await expect(page.locator(".hanabok-office-canvas canvas").first()).toBeAttached();
  await button("파일").click();
  await button("정보").click();
  await page.locator('[data-command-id="core.121"]').fill("세션 상태 확인");
  await button("적용").click();
  const status = page.getByRole("status").filter({hasText:demo ? "서버 승인 대기" : "저장하지 않은 변경 있음"});
  await expect(status).toBeVisible();
  const bar = demo ? status.locator("../..") : status.locator("..");
  if (demo) {
    await expect(status).toContainText("2개 창");
    await bar.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(bar).toContainText("1명");
    await expect(bar).toContainText("편집 가능 · A1:B3");
    await expect(bar).toContainText("읽기 전용 · 선택 없음");
  } else {
    await expect(page.getByText("협업 중", {exact:false})).toHaveCount(0);
  }
  const prefix = "verification/ribbon-snapshots/"+info.project.name+"/collaboration";
  await bar.screenshot({path:prefix+".png"});
  await page.setViewportSize({width:480,height:720});
  await expect.poll(() => bar.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await bar.screenshot({path:prefix+"-narrow.png"});
  await page.setViewportSize({width:1440,height:900});
  await button("빠른 저장").click();
  await expect(status).toHaveCount(0);
  if (demo) await expect(page.getByText(/협업 버전 불일치/)).toBeVisible();
});
