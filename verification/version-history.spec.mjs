import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";

test("CORE-211~220 버전 사본, 복원과 결재 고정본",async({page},info)=>{
  test.setTimeout(80000);
  const desktop=info.project.name==="desktop";
  await page.route(/^https?:/, route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  await page.goto("/");
  await page.locator('input[type=file]').first().setInputFiles({
    name:"회의기록.md",mimeType:"text/markdown",buffer:Buffer.from("첫 기록")
  });
  const button=name=>page.getByRole("button",{name,exact:true});
  const input=page.locator("textarea").first();
  await input.fill("저장한 회의 내용");
  await button("저장").click();
  await expect(page.getByText(/저장 완료/).first()).toBeAttached();
  await button("편집기 닫기").click();
  const row=page.getByRole("button",{name:"회의기록",exact:true});
  const history=()=>button("버전 기록").first().click();
  await history();
  const drawer=page.getByRole("dialog",{name:"회의기록 버전 기록"});
  const memo=drawer.getByLabel("v1 이름 메모");
  await memo.fill("검토 전 원본");
  await memo.press("Enter");
  const download=page.waitForEvent("download");
  await drawer.getByRole("button",{name:"버전 다운로드"}).last().click();
  expect(await readFile(await (await download).path(),"utf8")).toBe("첫 기록");
  if(!desktop){
    await button("저장본 상신").click();
    await expect(drawer.getByText(/결재 대기/)).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await history();
  await expect(memo).toHaveValue("검토 전 원본");
  await button("v1으로 복원").click();
  await expect(button("복원 확인")).toBeDisabled();
  await drawer.getByLabel("복원 사유").fill("초안 재검토");
  await button("복원 확인").click();
  await expect(drawer.getByText(/초안 재검토/)).toBeVisible();
  await page.setViewportSize({width:480,height:720});
  if(!desktop){
    await drawer.locator("summary").click();
    await expect(drawer.locator("pre")).toHaveText("저장한 회의 내용");
    await expect(drawer.getByText(/현재 문서 v3/)).toBeVisible();
  }
  await drawer.getByRole("heading",{name:"버전 기록"}).scrollIntoViewIfNeeded();
  await expect.poll(()=>drawer.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/history-narrow.png"});
  if(!desktop){
    await button("상신 취소").click();
    await expect(button("저장본 상신")).toBeVisible();
  }
  await button("버전 기록 닫기").click();
  await row.click();
  await expect(input).toHaveValue("첫 기록");
});

test("CORE-212·220 두 번째 페이지와 승인 고정본",async({page},info)=>{
  test.setTimeout(60000);
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  await page.goto("/?simulateApproval=approved");
  await page.locator('input[type=file]').first().setInputFiles({
    name:"승인본.md",mimeType:"text/markdown",buffer:Buffer.from("본문")
  });
  const button=name=>page.getByRole("button",{name,exact:true});
  for(let version=2;version<=6;version++){
    await page.locator("textarea").first().fill("수정 "+version);
    await button("저장").click();
    await expect(page.getByText(new RegExp("저장 완료.*v"+version)).first()).toBeAttached();
  }
  await button("편집기 닫기").click();
  await button("버전 기록").first().click();
  const drawer=page.getByRole("dialog",{name:"승인본 버전 기록"});
  await drawer.getByRole("button",{name:"다음",exact:true}).click();
  await expect(drawer.getByLabel("v1 이름 메모")).toBeVisible();
  await drawer.getByRole("button",{name:"이전",exact:true}).click();
  await expect(drawer.getByLabel("v6 이름 메모")).toBeVisible();
  if(info.project.name==="demo"){
    await button("저장본 상신").click();
    await expect(drawer.getByText(/승인 완료/)).toBeVisible();
    await expect(button("상신 취소")).toHaveCount(0);
    await drawer.locator("summary").click();
    await expect(drawer.locator("pre")).toHaveText("수정 6");
    await expect(drawer.locator("pre")).toHaveJSProperty("isContentEditable",false);
  }
});
