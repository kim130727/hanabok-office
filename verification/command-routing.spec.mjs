import {test,expect} from "@playwright/test";

test.beforeEach(async({page})=>{
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
});

test("CORE-231~239 명령 검색과 포커스 경계",async({page},info)=>{
  await page.goto("/?readonly=1");
  if(info.project.name==="demo") await page.getByText("2026년 교육부 수련회 계획서 (샘플)").first().click();
  else await page.locator("input[type=file]").first().setInputFiles("fixtures/docx/korean-official-doc.docx");
  const editor=page.locator("[data-office-editor]");
  const search=editor.getByLabel("편집 명령 검색");
  const bold=editor.getByRole("button",{name:"굵게",exact:true});
  await expect(editor.locator(".hb-home")).toBeVisible();
  await search.fill("진하게");
  await expect(bold).toBeDisabled();
  await expect(bold).toHaveAttribute("title",/편집 권한/);
  await search.fill("STRONG");
  await expect(bold).toBeDisabled();
  await search.dispatchEvent("keydown",{key:"Enter",isComposing:true});
  await expect(editor.getByRole("alert")).toHaveCount(0);
  await search.press("Enter");
  await expect(editor.getByRole("alert")).toContainText("편집 권한");
  await search.dispatchEvent("keydown",{key:"Escape",isComposing:true});
  await expect(search).toHaveValue("STRONG");
  await page.setViewportSize({width:480,height:720});
  await expect(bold).toBeVisible();
  await page.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/command-narrow.png"});
  await search.press("Escape");
  await expect(editor.locator(".hb-home")).toBeVisible();
  const handled=(locator,ime=false)=>locator.evaluate((el,ime)=>{
    const event=new KeyboardEvent("keydown",{key:"s",ctrlKey:true,bubbles:true,cancelable:true,isComposing:ime});
    el.dispatchEvent(event);
    return event.defaultPrevented;
  },ime);
  expect(await handled(search)).toBe(false);
  expect(await handled(page.locator("body"))).toBe(false);
  const button=editor.getByRole("button",{name:"메뉴 숨기기"});
  await button.focus();
  expect(await handled(button,true)).toBe(false);
  expect(await handled(button)).toBe(true);
  await button.press("Enter");
  await expect(search).toBeHidden();
  await expect(editor.locator(".hb-home")).toBeVisible();
  await editor.getByRole("button",{name:"메뉴 표시"}).press("Enter");
  await expect(search).toBeVisible();
  await search.fill("되돌리기");
  await expect(editor.locator('[data-command="undo"]')).toBeDisabled();
  if(info.project.name==="demo"){
    const first=await editor.getAttribute("data-office-editor");
    await page.getByRole("button",{name:"문서 목록",exact:true}).click();
    await expect(editor).toHaveCount(0);
    await page.getByText("2026년 상반기 부서 예산 집행표 (샘플)").first().click();
    await expect(editor.locator('.hb-home[data-engine="betteroffice-xlsx"]')).toBeVisible();
    await expect(editor).not.toHaveAttribute("data-office-editor",first);
    await expect(search).toHaveValue("");
    const inactive=page.getByRole("button",{name:/DOCX.*수련회/});
    expect(await handled(inactive)).toBe(false);
    await inactive.click();
    await expect(editor).toHaveAttribute("data-office-editor",first);
    await expect(search).toHaveValue("");
  }
});

test("CORE-240 Markdown 양쪽 서식을 한 번에 실행 취소",async({page})=>{
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles({
    name:"편집.md",mimeType:"text/markdown",buffer:Buffer.from("선택한 본문"),
  });
  const input=page.locator("textarea").first();
  await expect(input).toHaveValue("선택한 본문");
  await input.selectText();
  await page.getByRole("button",{name:"굵게",exact:true}).click();
  await expect(input).toHaveValue("**선택한 본문**");
  await input.press("Control+z");
  await expect(input).toHaveValue("선택한 본문");
  await input.press("Control+y");
  await expect(input).toHaveValue("**선택한 본문**");
});
