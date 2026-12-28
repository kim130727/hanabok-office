import {test,expect} from "@playwright/test";

test.beforeEach(async({page})=>{
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  await page.goto("/");
});

test("CORE-241~245·247 대화상자 순환, 복귀 및 입력 오류",async({page},info)=>{
  const button=name=>page.getByRole("button",{name,exact:true});
  const key=text=>page.keyboard.press(text);
  if(info.project.name==="desktop"){
    await page.locator('input[type=file]').first().setInputFiles(["문서","일정"].map(name=>({
      name:name+".txt",mimeType:"text/plain",buffer:Buffer.from("내용"),
    })));
  }else{
    const create=button("새 문서 만들기");
    await create.press("Enter");
    const dialog=page.getByRole("dialog",{name:"새 문서 만들기"});
    const title=dialog.getByLabel("문서 제목");
    await expect(title).toBeFocused();
    await button("생성").click();
    await expect(title).toBeFocused();
    await expect(title).toHaveAccessibleDescription("문서 제목을 입력하세요.");
    await key("Escape");
    await expect(create).toBeFocused();
  }
  const trigger=button("새 폴더");
  await trigger.press("Enter");
  const modal=page.getByRole("dialog",{name:"새 폴더"});
  const input=modal.getByLabel("폴더 이름");
  await expect(input).toBeFocused();
  await key("Shift+Tab");
  await expect(button("확인")).toBeFocused();
  await key("Tab");
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS("outline-style","solid");
  await input.fill("잘못된/이름");
  await button("확인").click();
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("aria-invalid","true");
  await expect(input).toHaveAccessibleDescription(/경로 구분자/);
  await modal.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/focus-error.png"});
  await input.fill("사업 계획");
  await expect(input).toHaveAttribute("aria-invalid","false");
  await key("Enter");
  await expect(trigger).toBeFocused();
  await expect(page.getByRole("status").filter({hasText:"새 폴더 완료"})).toBeVisible();
});

test("CORE-246~250 리본 탭, 도움말, 고대비 및 모션 감소",async({page},info)=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.locator('input[type=file]').first().setInputFiles("fixtures/docx/korean-official-doc.docx");
  await expect(page.locator(".hb-home")).toBeVisible();
  // Wait for the editor's initial focus before exercising keyboard navigation.
  await expect(page.locator("[data-office-status]")).toHaveAttribute("data-office-status","ok");
  const group=page.getByRole("group",{name:"리본 탭",exact:true});
  const home=group.getByRole("button",{name:"홈",exact:true});
  await expect(home).toHaveAttribute("aria-pressed","true");
  await home.press("ArrowRight");
  await expect(group.getByRole("button",{name:"삽입",exact:true})).toBeFocused();
  await page.keyboard.press("Home");
  await expect(group.getByRole("button",{name:/파일/})).toBeFocused();
  await home.press("Tab");
  await expect(page.getByLabel("편집 명령 검색")).toBeFocused();
  const save=page.getByRole("button",{name:"빠른 저장",exact:true});
  await expect(save).toBeEnabled();
  await save.focus();
  await expect(save).toHaveAccessibleDescription("저장 (Ctrl+S)");
  const tooltip=page.getByRole("tooltip");
  await expect(tooltip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveCount(0);
  await expect(save).toBeFocused();
  await expect(page.locator("[data-office-status]")).toHaveAttribute("aria-atomic","true");
  await expect(home).toHaveCSS("animation-iteration-count","1");
  expect(await home.evaluate(el=>parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(0.001);
  await page.emulateMedia({forcedColors:"active",reducedMotion:"reduce"});
  await page.setViewportSize({width:480,height:680});
  await home.focus();
  await expect(home).toHaveCSS("text-decoration-line","underline");
  await expect(page.locator("[data-office-status] svg")).toBeVisible();
  await expect.poll(()=>page.locator("[data-ribbon-header]").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.locator("[data-ribbon-header]").screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/high-contrast.png"});
});

test.describe("200% 배율에 해당하는 960×1200 화면",()=>{
  test.use({viewport:{width:480,height:600},deviceScaleFactor:2});
  test("CORE-248 좁은 폭에서 템플릿 조작",async({page},info)=>{
    const trigger=page.getByRole("button",{name:"템플릿 작성"});
    await trigger.press("Enter");
    const modal=page.getByRole("dialog",{name:"템플릿 작성"});
    await expect.poll(()=>modal.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect(modal.getByRole("button",{name:"문서 생성 및 다운로드"})).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(modal.getByRole("button",{name:"닫기"})).toBeFocused();
    await page.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/scale-200.png"});
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });
});
