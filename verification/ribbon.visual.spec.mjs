import { test, expect } from "@playwright/test";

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
    if (engine === "docx") {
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
      await page.getByRole("button",{name:"레이아웃",exact:true}).click();
      await page.getByRole("button",{name:"문단 방향",exact:true}).click();
      await expect(page.getByRole("button",{name:"문단 오른쪽에서 왼쪽"})).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}
