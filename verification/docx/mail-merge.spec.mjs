import {test,expect} from "@playwright/test";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const text=value=>'<w:r><w:t>'+value+'</w:t></w:r>';
const simple=code=>'<w:fldSimple w:instr="'+code+'"><w:r><w:rPr><w:b/></w:rPr><w:t>과거 값</w:t></w:r></w:fldSimple>';
const mark=t=>'<w:r><w:fldChar w:fldCharType="'+t+'"/></w:r>';
const instr=s=>'<w:r><w:instrText xml:space="preserve">'+s+'</w:instrText></w:r>';
const complex=code=>mark("begin")+code+mark("separate")+text("이전 결과")+mark("end");
async function setup(page,fields,settings=false) {
  const ctx=await pictureFixture(page,"편지 병합","현재 DOCX 저장");
  const {button,load,parts,body,pane,field}=ctx;
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body><w:p>"+fields+"</w:p>"));
  if (settings) parts["word/settings.xml"]=strToU8(strFromU8(parts["word/settings.xml"]).replace("</w:settings>",'<w:mailMerge><w:mainDocumentType w:val="formLetters"/><w:dataType w:val="textFile"/></w:mailMerge></w:settings>'));
  await load(zipSync(parts));
  await button("편지").click();
  await button("편지 병합").press("Enter");
  await expect(pane).toBeVisible();
  const input=field("받는 사람 목록");
  await expect(input).toBeFocused();
  const csv=src=>input.setInputFiles({name:"목록.csv",mimeType:"text/csv",buffer:Buffer.from(src)});
  async function download(all=false) {
    const event=page.waitForEvent("download",{timeout:40000});
    await button(all?"전체 ZIP 저장":"현재 DOCX 저장").click();
    const file=await event;
    return {name:file.suggestedFilename(),bytes:await readFile(await file.path())};
  }
  function check(bytes) {
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    const files=unzipSync(bytes);
    for (const key of ["word/media/wrap.png","word/styles.xml","word/footnotes.xml","docProps/core.xml","docProps/custom.xml"])
      expect(Buffer.from(files[key]).equals(Buffer.from(parts[key])),key).toBe(true);
    if (settings) {
      expect(strFromU8(parts["word/settings.xml"])).toContain("w:mailMerge");
      expect(strFromU8(files["word/settings.xml"])).not.toContain("w:mailMerge");
    }
    const xml=strFromU8(files[body]);
    expect(xml).not.toMatch(/MERGEFIELD|과거 값|이전 결과/);
    return xml;
  }
  return {...ctx,input,csv,download,check};
}

test("DOCX-611,613~616,618~620 CSV와 Word 필드, 조건, 제외 및 개별 저장",async({page},info)=>{
  const condition=complex(instr(" IF ")+complex(instr(" MERGEFIELD 금액 "))+instr(' >= 1000 "우대" "일반" '));
  const {button,pane,field,csv,download,check,load,errors}=await setup(page,
    simple("MERGEFIELD 이름")+text(" 님 · ")+complex(instr(" MERGE")+instr('FIELD 금액 \\# "#,##0" '))+
    text(" · ")+simple("MERGEFIELD 날짜")+condition+text("{{비고}}"),true);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await button("편지 병합").click();
  await csv('\uFEFF이름,금액,날짜,비고\r\n가람,1200,2024-02-29,\r\n나래,0,2025-01-02,제외\r\n다온,23,2026-03-02,"안내, 확인"');
  await field("빈 값 표시").fill("미정");
  await field("날짜 형식").selectOption("yyyy년 M월 d일");
  const preview=pane.getByRole("region",{name:"병합 결과 미리보기"});
  await expect(preview).toContainText("1,200");
  await expect(preview).toContainText("2024년 2월 29일");
  await expect(preview).toContainText("우대");
  await expect(preview).toContainText("미정");
  await button("다음 결과").click();
  await expect(preview).toContainText("일반");
  await button("3행 제외").click();
  await expect(preview).toContainText("안내, 확인");
  await button("이전 결과").click();
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-mail-merge";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const {name,bytes}=await download();
  expect(name).toBe("편지-0002.docx");
  const xml=check(bytes);
  expect(xml).toContain("가람");
  expect(xml).toContain("1,200");
  expect(xml).toContain("우대");
  expect(xml).toContain("<w:rPr><w:b/></w:rPr>");
  expect(xml).not.toContain("나래");
  const files=unzipSync((await download(true)).bytes);
  expect(Object.keys(files)).toEqual(["편지-0002.docx","편지-0004.docx"]);
  expect(check(files["편지-0004.docx"])).toContain("다온");
  await field("제외한 행 복원").selectOption("all");
  await expect(pane).toContainText("대상 3명");
  await button("편지 병합 닫기").click();
  await page.setViewportSize({width:1440,height:900});
  await load(bytes);
  await expect(page.locator(".layout-run-text").filter({hasText:"가람"}).first()).toBeAttached();
  expect(errors).toEqual([]);
});

test("DOCX-612,614~615 XLSX 첫 표시 시트의 날짜와 숫자",async({page})=>{
  const {input,pane,field,download,check,errors}=await setup(page,text("{{이")+text("름}} / {{금액}} / {{날짜}}"));
  const ExcelJS=createRequire(import.meta.url)("exceljs/dist/exceljs.min.js");
  const book=new ExcelJS.Workbook();
  book.addWorksheet("비공개",{state:"hidden"}).addRow(["원본"]);
  const sheet=book.addWorksheet("병합");
  sheet.addRows([["이름","금액","날짜"],["다온",1234.5,new Date("2026-06-01T00:00:00Z")]]);
  await input.setInputFiles({name:"목록.xlsx",mimeType:"application/octet-stream",buffer:Buffer.from(await book.xlsx.writeBuffer())});
  await field("금액 형식").selectOption("#,##0.00");
  await field("날짜 형식").selectOption("yyyy.MM.dd");
  await expect(pane).toContainText("1,234.50");
  const xml=check((await download()).bytes);
  expect(xml).toContain("2026.06.01");
  expect(xml).toContain("다온");
  expect(xml).not.toContain("{{");
  expect(errors).toEqual([]);
});

test("DOCX-617~620 NEXT 미리보기와 제외·복원, 마지막 빈 슬롯",async({page})=>{
  const {csv,button,pane,field,save,download,check,errors}=await setup(page,text("{{이름}}")+simple("NEXT")+text("{{이름}}"));
  await csv("이름\n첫째\n둘째\n셋째");
  await expect(pane).toContainText("다음 레코드 · 3행");
  await button("다음 결과").click();
  await expect(pane).toContainText("다음 레코드 · 없음");
  await button("이전 결과").click();
  await button("3행 제외").click();
  await expect(pane).toContainText("다음 레코드 · 4행");
  const {name,bytes}=await download();
  expect(name).toBe("편지-0002-0004.docx");
  const xml=check(bytes);
  expect(xml).toContain("첫째");
  expect(xml).toContain("셋째");
  expect(xml).not.toMatch(/둘째|NEXT/);
  await button("2행 제외").click();
  await button("4행 제외").click();
  await expect(save).toBeDisabled();
  await field("제외한 행 복원").selectOption("4");
  await expect(save).toBeEnabled();
  expect(errors).toEqual([]);
});

test("DOCX-611,613,620 잘못된 목록 차단과 줄 바꿈·기호 보존",async({page})=>{
  const {csv,pane,save,download,check,errors}=await setup(page,text("{{비고}}"));
  await csv("이름\n가람");
  await expect(pane).toContainText("열이 없습니다");
  await expect(save).toBeDisabled();
  await csv('비고\n"미완성');
  await expect(pane).toContainText("따옴표가 닫히지");
  await expect(save).toBeDisabled();
  await csv('비고\n"첫 줄 & <안내>\n""다음 줄"""');
  await expect(save).toBeEnabled();
  const xml=check((await download()).bytes);
  expect(xml).toContain("첫 줄 &amp; &lt;안내&gt;");
  expect(xml).toContain("<w:br/>");
  expect(xml).toContain('"다음 줄"');
  expect(errors).toEqual([]);
});
