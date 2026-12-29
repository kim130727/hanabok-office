import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const core="docProps/core.xml",custom="docProps/custom.xml";
async function setup(page) {
  const ctx=await pictureFixture(page,"계산 및 자동 필드","자동 필드 사본 저장");
  const {parts,body,pane,save,button,load,field}=ctx;
  parts[custom]=strToU8(strFromU8(parts[custom]).replace("/>",
    '><property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="2" name="담당 부서">'+
    '<vt:lpwstr>기획팀</vt:lpwstr></property></Properties>'));
  const cell=v=>'<w:tc><w:tcPr><w:tcW w:w="1400" w:type="dxa"/></w:tcPr><w:p>'+
    (v?'<w:r><w:t>'+v+'</w:t></w:r>':'')+'</w:p></w:tc>';
  const data='<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>연간 소식</w:t></w:r></w:p>'+
    '<w:p><w:r><w:t>자동 필드 위치</w:t></w:r></w:p>'+
    '<w:p><w:fldSimple w:instr=" AUTHOR " w:fldLock="true"><w:r><w:t>잠금</w:t></w:r></w:fldSimple></w:p>'+
    '<w:tbl><w:tblPr><w:tblW w:type="dxa" w:w="4200"/></w:tblPr><w:tblGrid>'+
    '<w:gridCol w:w="1400"/>'.repeat(3)+'</w:tblGrid><w:tr>'+cell("12")+cell("8")+cell("")+'</w:tr></w:tbl>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  async function open(bytes,menu=false) {
    if(bytes) {await load(bytes);await button("삽입").click();}
    if(menu) {
      await button("계산 및 자동 필드 목록").press("ArrowDown");
      await button("사용자 속성 · DOCPROPERTY").press("Enter");
    } else await button("계산·자동").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function download(expected=parts) {
    await expect(save).toBeEnabled();
    const event=page.waitForEvent("download");
    await save.click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes),xml=strFromU8(files[body]);
    for(const k of [core,custom,"word/media/wrap.png","word/styles.xml","word/settings.xml","word/footnotes.xml",
      "[Content_Types].xml","word/_rels/document.xml.rels"])
      expect(Buffer.from(files[k]).equals(Buffer.from(expected[k])),k).toBe(true);
    expect(xml).toContain('w:fldLock="true"><w:r><w:t>잠금</w:t>');
    return {bytes,xml};
  }
  return {...ctx,open,download,fixture:zipSync(parts)};
}

test("DOCX-541~542 사용자 속성과 IF 비교, 취소 및 좁은 화면",async({page},info)=>{
  const {fixture,open,save,pane,field,download,errors}=await setup(page);
  await open(fixture,true);
  await expect(field("사용자 속성")).toHaveValue("담당 부서");
  const prop=await download();
  expect(prop.xml).toContain('w:instr=" DOCPROPERTY &quot;담당 부서&quot; "');
  expect(prop.xml).toContain(">기획팀</w:t>");
  await open();
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(save).toBeDisabled();
  await field("삽입 문단 끝").selectOption("1");
  await field("왼쪽 값").fill("86");
  await field("비교 연산").selectOption(">=");
  await field("오른쪽 값").fill("90");
  await field("참일 때").fill("통과");
  await field("거짓일 때").fill("재검토");
  await expect(pane.getByText("재검토",{exact:true})).toBeVisible();
  await field("오른쪽 값").fill("80");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-auto-fields";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const result=await download();
  expect(result.xml).toMatch(/w:instr=" IF 86 (?:&gt;|>)= 80 &quot;통과&quot; &quot;재검토&quot; "/);
  expect(result.xml).toContain(">통과</w:t>");
  expect(errors).toEqual([]);
});

test("DOCX-543~547 순번과 제목·목록 번호, 문서 통계 사본 재열기",async({page})=>{
  const {fixture,open,field,download,errors}=await setup(page);
  for(const [kind,instruction,value] of [["SEQ","SEQ Figure \\r 5","5"],["STYLEREF","STYLEREF","연간 소식"],
    ["LISTNUM","LISTNUM NumberDefault \\l 1 \\s 5","5)"],["NUMWORDS","NUMWORDS"],["NUMCHARS","NUMCHARS"]]) {
    await open(kind==="SEQ"?fixture:undefined);
    await field("필드 종류").selectOption(kind);
    await field("삽입 문단 끝").selectOption("1");
    if(kind==="SEQ"||kind==="LISTNUM") await field("시작 번호").fill("5");
    const {bytes,xml}=await download();
    expect(xml).toContain('w:instr=" '+instruction+' ');
    const match=xml.match(/w:dirty="true"><w:r><w:t xml:space="preserve">([^<]*)<\/w:t>/);
    if(value) expect(match[1]).toBe(value);
    else {
      expect(Number(match[1])).toBeGreaterThan(0);
      await open(bytes);
      await field("필드 작업").selectOption("0");
      const updated=await download();
      expect(updated.xml).toContain(match[0]);
    }
  }
  expect(errors).toEqual([]);
});

test("DOCX-548~550 인용문·링크 안전 검사와 표 수식 계산",async({page})=>{
  const {fixture,open,field,pane,download,save,errors}=await setup(page);
  await open(fixture);
  await field("필드 종류").selectOption("QUOTE");
  await field("표시할 텍스트").fill('A "B"');
  await expect(save).toBeDisabled();
  await field("표시할 텍스트").fill("한글 & 문서");
  expect((await download()).xml).toContain(">한글 &amp; 문서</w:t>");
  await open();
  await field("필드 종류").selectOption("HYPERLINK");
  for(const invalid of ["file:///sample.docx","javascript:alert(0)","https://user:pw@example.org","mailto:x@example.org%0a"]) {
    await field("링크 주소").fill(invalid);
    await expect(save).toBeDisabled();
  }
  await field("링크 주소").fill("https://example.org/docs");
  expect((await download()).xml).toContain('w:instr=" HYPERLINK &quot;https://example.org/docs&quot; "');
  await open();
  await field("필드 종류").selectOption("FORMULA");
  await field("결과 셀").fill("A1");
  await expect(save).toBeDisabled();
  await field("결과 셀").fill("C1");
  await field("표 수식").fill("=SUM(A1:C1)");
  await expect(pane.getByRole("alert")).toContainText("순환");
  await field("표 수식").fill("=SUM(LEFT)");
  await expect(pane).toContainText("→  20");
  const {xml}=await download();
  expect(xml).toContain('<w:fldSimple w:instr=" =SUM(LEFT) "><w:r><w:t>20</w:t></w:r></w:fldSimple>');
  expect(errors).toEqual([]);
});
