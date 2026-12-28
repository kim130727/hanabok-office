import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {unzipSync,strFromU8} from "fflate";

test("CORE-221~230 필드 정의, 바인딩 검증 및 파일 다운로드",async({page},info)=>{
  test.setTimeout(80000);
  await page.route(/^https?:/, route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  await page.goto("/");
  const open=page.getByRole("button",{name:"템플릿 작성",exact:true});
  await open.click();
  const dialog=page.getByRole("dialog",{name:"템플릿 작성"});
  const button=name=>dialog.getByRole("button",{name,exact:true});
  const generate=button("문서 생성 및 다운로드");
  await generate.click();
  await expect(dialog.getByRole("alert")).toContainText("필수");
  await dialog.getByLabel("입력값").nth(0).fill("연말 회의");
  await dialog.getByLabel("입력값").nth(1).fill("2026-12-28");
  await dialog.getByLabel("기본값").nth(2).fill("12345");
  await button("필드 추가").click();
  const extra=dialog.getByRole("group",{name:"4번째 필드"});
  await extra.getByLabel("필드 이름").fill("참석 인원");
  await extra.getByLabel("연결 대상").fill("People");
  await extra.getByLabel("표시 형식").selectOption("number");
  await extra.getByLabel("입력값").fill("1200");
  async function save(trigger){
    const capture=page.waitForEvent("download",{timeout:15000});
    await trigger.click();
    return readFile(await (await capture).path());
  }
  for(const type of ["DOCX","XLSX","PPTX"]){
    await dialog.getByLabel("파일 형식").selectOption(type);
    const zip=unzipSync(await save(generate));
    if(type==="DOCX") expect(strFromU8(zip["word/document.xml"])).toContain('w:val="People"');
    if(type==="XLSX") expect(strFromU8(zip["xl/workbook.xml"])).toContain('name="People"');
    if(type==="PPTX") expect(strFromU8(zip["ppt/slides/slide2.xml"])).toContain("1,200");
  }
  const report=JSON.parse((await save(button("보고서 다운로드"))).toString());
  expect(report.report.map(x=>x.formattedValue)).toEqual(["연말 회의","2026년 12월 28일","12,345원","1,200"]);
  expect(report.report[2].source).toEqual("default");
  const path="verification/ribbon-snapshots/"+info.project.name+"/binding";
  await dialog.evaluate(el=>el.scrollTop=0);
  await dialog.screenshot({path:path+".png"});
  await page.setViewportSize({width:480,height:720});
  await expect.poll(()=>dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await button("보고서 다운로드").scrollIntoViewIfNeeded();
  await page.screenshot({path:path+"-narrow.png"});
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.goto("/?readonly=1");
  await expect(page.getByText(info.project.name==="desktop"?"오프라인 로컬 문서 편집기":"문서 제목 검색",{exact:true}).or(page.getByRole("search")).first()).toBeVisible();
  await expect(open).toHaveCount(0);
});
