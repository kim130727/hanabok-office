import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const core="docProps/core.xml",custom="docProps/custom.xml";
async function setup(page) {
  const ctx=await pictureFixture(page,"변경 목록","기록한 사본 저장");
  const {button,load,parts,body,pane,field}=ctx;
  const date="2026-03-15T09:32:00+09:00";
  const stamp=(id,name)=>' w:id="'+id+'" w:author="'+name+'" w:date="'+date+'"';
  const cell=s=>'<w:tc><w:tcPr/><w:p><w:r><w:t>'+s+'</w:t></w:r></w:p></w:tc>';
  const row=(a,b)=>'<w:tr>'+cell(a)+cell(b)+'</w:tr>';
  const data='<w:p><w:r><w:t>첫째</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>문단입니다</w:t></w:r></w:p>'+
    '<w:p><w:r><w:t>둘째 문단</w:t></w:r></w:p>'+
    '<w:tbl><w:tblPr/><w:tblGrid><w:gridCol w:w="2400"/><w:gridCol w:w="2400"/></w:tblGrid>'+
    row("표 제목","구분")+row("기록","")+'</w:tbl>'+
    '<w:p><w:ins'+stamp(70,"검토 A")+'><w:r><w:t>추가 문장</w:t></w:r></w:ins>'+
    '<w:del'+stamp(71,"검토 B")+'><w:r><w:delText>삭제 문장</w:delText></w:r></w:del></w:p>'+
    '<w:p><w:r><w:rPr><w:b/><w:rPrChange'+stamp(72,"검토 A")+'><w:rPr><w:i/></w:rPr></w:rPrChange></w:rPr>'+
    '<w:t>기울임에서 굵게</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  parts["word/styles.xml"]=strToU8(strFromU8(parts["word/styles.xml"]).replace("</w:styles>",
    '<w:style w:type="paragraph" w:styleId="ChangeTest"><w:name w:val="검토 제목"/></w:style></w:styles>'));
  async function open(bytes) {
    if (bytes) {await load(bytes);await button("검토").click();}
    await button("변경 목록").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function download(label) {
    const event=page.waitForEvent("download",{timeout:18000});
    await button(label+" 사본 저장").click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes);
    for(const k of [core,custom,"word/media/wrap.png","word/styles.xml","word/settings.xml","word/footnotes.xml",
      "word/_rels/document.xml.rels","[Content_Types].xml"])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k])),k).toBe(true);
    return {bytes,xml:strFromU8(files[body])};
  }
  async function draft(action) {
    await button("변경 기록").click();
    await field("작성자").fill("편집자");
    await field("변경 종류").selectOption(action);
  }
  return {...ctx,open,download,draft,date,fixture:zipSync(parts)};
}

test("DOCX-581~582,588~590 작성자·시간 확인 및 필터 안의 탐색과 서식 복원",async({page},info)=>{
  const {fixture,open,field,pane,date,download,errors}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await field("작성자 필터").selectOption({label:"검토 A"});
  await expect(field("변경 항목").locator("option")).toHaveCount(2);
  await expect(pane).toContainText(date);
  await page.keyboard.press("Alt+ArrowDown");
  await expect(field("변경 항목")).toHaveValue("2");
  await expect(pane).toContainText("문자 서식 변경");
  await expect(pane).toContainText("기울임");
  await expect(pane).toContainText("굵게");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-revisions";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const {xml}=await download("거부한");
  expect(xml).toContain("<w:rPr><w:i/></w:rPr><w:t>기울임에서 굵게");
  expect(xml).not.toContain("w:rPrChange");
  expect(xml).toContain("삭제 문장");
  expect(errors).toEqual([]);
});

test("DOCX-583~585 행 삽입 거부와 삭제 승인, 세로 병합 복원",async({page})=>{
  const {fixture,open,field,pane,button,download,draft,errors}=await setup(page);
  for(const action of ["rowIn","rowOut","merge"]) {
    await open(fixture);
    await draft(action);
    if (action==="merge") {
      await button("기록한 사본 저장").click();
      await expect(pane.getByRole("alert")).toContainText("비어 있는 열");
      await field("병합할 열").selectOption("1");
    }
    const {bytes,xml}=await download("기록한");
    expect(xml).toMatch(/w:author="편집자" w:date="\d{4}-\d\d-\d\dT[^"]+Z"/);
    expect(xml).toContain(action==="merge"?'w:vMerge="cont"':action==="rowIn"?"<w:trPr><w:ins":"<w:trPr><w:del");
    await open(bytes);
    await field("작성자 필터").selectOption({label:"편집자"});
    const result=await download(action==="rowOut"?"승인한":"거부한");
    expect(result.xml).not.toContain('w:author="편집자"');
    expect(result.xml).toContain("기록");
    if(action==="rowOut") expect(result.xml).not.toContain(">표 제목<");
    else expect(result.xml).toContain(">표 제목<");
    if(action==="merge") expect(result.xml.split("</w:tbl>")[0]).not.toContain("w:vMerge");
  }
  expect(errors).toEqual([]);
});

test("DOCX-586~588 문단 나누기 거부·병합 승인과 스타일 이전 값",async({page})=>{
  const {fixture,open,field,download,draft,errors}=await setup(page);
  for(const action of ["split","join","style"]) {
    await open(fixture);
    await draft(action);
    if(action==="split") await field("나눌 위치 (글자 뒤)").fill("3");
    if(action==="style") await field("새 문단 스타일").selectOption("ChangeTest");
    const {bytes,xml}=await download("기록한");
    expect(xml).toContain(action==="style"?"<w:pPrChange":action==="split"?"<w:rPr><w:ins":"<w:rPr><w:del");
    await open(bytes);
    await field("작성자 필터").selectOption({label:"편집자"});
    const result=await download(action==="join"?"승인한":"거부한");
    const first=result.xml.split("<w:body>")[1].split("</w:p>")[0];
    expect(first).toContain("첫째");
    expect(first).toContain("<w:b/>");
    if (action==="join") expect(first).toContain("둘째 문단");
    if (action==="split") expect(first).toContain("단입니다");
    expect(first).not.toContain("ChangeTest");
    expect(result.xml).not.toContain('w:author="편집자"');
    expect(result.xml).toContain("검토 B");
  }
  expect(errors).toEqual([]);
});

test("DOCX-581,588~590 보호 문서의 검토 권한과 표 서식 복원",async({page})=>{
  const {parts,body,open,field,button,pane,download,errors}=await setup(page);
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:tblPr/>",
    '<w:tblPr><w:tblW w:w="4800" w:type="dxa"/><w:tblPrChange w:id="32" w:author="표 검토"><w:tblPr><w:tblW w:w="2400" w:type="dxa"/></w:tblPr></w:tblPrChange></w:tblPr>'));
  await open(zipSync(parts));
  await field("작성자 필터").selectOption({label:"표 검토"});
  await expect(pane).toContainText("표 너비 2400");
  await expect(pane).toContainText("표 너비 4800");
  const {xml}=await download("거부한");
  expect(xml).toContain('<w:tblPr><w:tblW w:w="2400" w:type="dxa"/></w:tblPr>');
  expect(xml).not.toContain("<w:tblPrChange");
  const settings="word/settings.xml";
  parts[settings]=strToU8(strFromU8(parts[settings]).replace("<w:defaultTabStop",'<w:documentProtection w:edit="readOnly" w:enforcement="1"/><w:defaultTabStop'));
  await open(zipSync(parts));
  await expect(pane).toContainText("읽기 전용");
  await expect(button("변경 기록")).toHaveCount(0);
  await expect(button("거부한 사본 저장")).toHaveCount(0);
  await expect(button("승인한 사본 저장")).toHaveCount(0);
  expect(errors).toEqual([]);
});
