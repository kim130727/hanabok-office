import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const core="docProps/core.xml",custom="docProps/custom.xml";
async function setup(page) {
  const ctx=await pictureFixture(page,"문서 정보 필드","필드 사본 저장");
  const {parts,body,pane,save,button,load,field}=ctx;
  const properties=strFromU8(parts[core]).replace("Un-named","문서팀")
    .replace(/(<dcterms:created [^>]+>)[^<]+/,"$1"+"2023-02-01T10:00:00Z")
    .replace(/(<dcterms:modified [^>]+>)[^<]+/,"$1"+"2024-03-02T19:20:00Z")
    .replace("</cp:coreProperties>",'<dc:title>기획 &amp; 운영</dc:title><dc:subject>일정</dc:subject>'+
      '<cp:lastPrinted>2024-04-03T10:00:00Z</cp:lastPrinted></cp:coreProperties>');
  parts[core]=strToU8(properties);
  parts[custom]=strToU8(strFromU8(parts[custom]).replace("/>",
    '><property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="2" name="담당 부서">'+
    '<vt:lpwstr>기획팀</vt:lpwstr></property></Properties>'));
  const data='<w:p><w:r><w:t>필드 위치</w:t></w:r></w:p>'+
    '<w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText>TI</w:instrText></w:r>'+
    '<w:r><w:instrText>TLE</w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>'+
    '<w:r><w:rPr><w:b/></w:rPr><w:t>변경 전</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>'+
    '<w:p><w:fldSimple w:instr=" AUTHOR " w:fldLock="true"><w:r><w:t>잠금</w:t></w:r></w:fldSimple></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  async function open(bytes,menu=false) {
    if(bytes) {await load(bytes);await button("삽입").click();}
    if(menu) {
      await button("문서 정보 필드 목록").press("ArrowDown");
      await button("파일 이름 · FILENAME").press("Enter");
    } else await button("문서 정보").press("Enter");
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

test("DOCX-531~532 사용자 지정 속성과 경로 옵션 및 취소",async({page},info)=>{
  const {fixture,open,pane,field,download,errors}=await setup(page);
  await open(fixture,true);
  await expect(field("필드 종류")).toHaveValue("FILENAME");
  await expect(field("경로 포함")).not.toBeChecked();
  await field("경로 포함").check();
  await expect(pane).toContainText("폴더 경로");
  const file=await download();
  expect(file.xml).toContain('w:instr=" FILENAME \\p " w:dirty="true"');
  expect(file.xml).toContain('>wrap.docx</w:t>');
  await open();
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await field("문서 속성 선택").selectOption("담당 부서");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-info-fields";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const customField=await download();
  expect(customField.xml).toContain('w:instr=" DOCPROPERTY &quot;담당 부서&quot; "');
  expect(customField.xml).toContain(">기획팀</w:t>");
  expect(errors).toEqual([]);
});

test("DOCX-533~538 문서 속성과 세 가지 날짜 결과, 기존 단순·복합 필드 갱신",async({page})=>{
  const {fixture,open,field,pane,download,errors}=await setup(page);
  let saved;
  for (const [kind,value] of [["AUTHOR","문서팀"],["TITLE","기획 &amp; 운영"],["SUBJECT","일정"],
    ["SAVEDATE","2024-03-02"],["CREATEDATE","2023-02-01"],["PRINTDATE","2024-04-03"]]) {
    await open(kind==="AUTHOR"?fixture:undefined);
    await field("필드 종류").selectOption(kind);
    await field("삽입 문단 끝").selectOption("0");
    const {bytes,xml}=await download();
    expect(xml).toContain('w:instr=" '+kind+(kind.endsWith("DATE")?' \\@ &quot;yyyy-MM-dd&quot;':'')+' " w:dirty="true"');
    expect(xml).toContain(">"+value+"</w:t>");
    if(kind==="AUTHOR") saved=unzipSync(bytes);
  }
  saved[core]=strToU8(strFromU8(saved[core]).replace("문서팀","새 작성팀"));
  await open(zipSync(saved));
  await expect(field("필드 작업").locator("option")).toHaveCount(3);
  await field("필드 작업").selectOption("0");
  await expect(pane).toContainText("새 작성팀");
  const refreshed=await download(saved);
  expect(refreshed.xml).toContain(">새 작성팀</w:t>");
  await open(fixture);
  await field("필드 작업").selectOption("0");
  const result=await download();
  expect(result.xml).not.toContain("변경 전");
  expect(result.xml).toContain('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">기획 &amp; 운영</w:t>');
  expect(result.xml).toContain("<w:instrText>TI</w:instrText>");
  expect(errors).toEqual([]);
});

test("DOCX-539~540 구역 경계 앞뒤 번호와 전체 쪽 수",async({page})=>{
  const {fixture,parts,body,open,field,download,errors}=await setup(page);
  const xml=strFromU8(parts[body]).replace("<w:p><w:r><w:t>필드 위치",
    '<w:p><w:pPr><w:sectPr><w:type w:val="nextPage"/></w:sectPr></w:pPr><w:r><w:t>필드 위치');
  await open(zipSync({...parts,[body]:strToU8(xml)}));
  await field("필드 종류").selectOption("SECTION");
  await field("삽입 문단 끝").selectOption("1");
  const section=await download();
  expect(section.xml).toContain('w:instr=" SECTION " w:dirty="true"><w:r><w:t xml:space="preserve">2</w:t>');
  await open(fixture);
  await field("필드 종류").selectOption("SECTIONPAGES");
  const pages=await download();
  expect(pages.xml).toMatch(/w:instr=" SECTIONPAGES " w:dirty="true"><w:r><w:t xml:space="preserve">[1-9]\d*<\/w:t>/);
  expect(errors).toEqual([]);
});
