import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const core="docProps/core.xml",custom="docProps/custom.xml";
async function setup(page) {
  const ctx=await pictureFixture(page,"목차 설정","목차 사본 저장");
  const {parts,body,pane,save,button,load,field}=ctx;
  parts["word/styles.xml"]=strToU8(strFromU8(parts["word/styles.xml"]).replace("</w:styles>",
    '<w:style w:type="paragraph" w:styleId="Notice"><w:name w:val="알림 제목"/></w:style></w:styles>'));
  const data='<w:p><w:r><w:t>앞 문단</w:t></w:r></w:p>'+
    '<w:p><w:r><w:t>뒤 문단</w:t></w:r></w:p>'+
    '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>큰 제목</w:t></w:r></w:p>'+
    '<w:p><w:pPr><w:outlineLvl w:val="1"/></w:pPr><w:r><w:t>작은 제목</w:t></w:r></w:p>'+
    '<w:p><w:pPr><w:pStyle w:val="Notice"/></w:pPr><w:r><w:t>공지 사항</w:t></w:r></w:p>'+
    '<w:p><w:r><w:t>표 </w:t></w:r><w:fldSimple w:instr=" SEQ Table "><w:r><w:t>1</w:t></w:r></w:fldSimple>'+
    '<w:r><w:t> 연간 일정</w:t></w:r></w:p>'+
    '<w:p><w:fldSimple w:instr=" AUTHOR " w:fldLock="true"><w:r><w:t>잠금</w:t></w:r></w:fldSimple></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  async function open(bytes) {
    if(bytes) {await load(bytes);await button("삽입").click();}
    await button("목차 옵션").press("ArrowDown");
    await button("목차 설정").press("Enter");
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
    const toc=xml.match(/<w:sdt>[^]*?<\/w:sdt>/)?.[0];
    expect(toc).toBeTruthy();
    return {bytes,xml,toc};
  }
  return {...ctx,open,download,fixture:zipSync(parts)};
}

test("DOCX-551~555,558 제목, 스타일 매핑과 수준별 서식, 탭과 앞뒤 문단",async({page},info)=>{
  const {fixture,pane,field,open,download,errors}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await field("삽입 위치").selectOption("1");
  await field("목차 제목").fill("연간 계획");
  await pane.locator("summary").click();
  await field("알림 제목 매핑").selectOption("2");
  await pane.locator("summary").click();
  await field("탭 채움선").selectOption("hyphen");
  await field("서식 수준").selectOption("2");
  await field("들여쓰기 (pt)").fill("20");
  await field("글자 크기 (pt)").fill("13");
  await field("굵게").check();
  await expect(pane.getByLabel("목차 미리보기")).toContainText("공지 사항");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-toc";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const {toc,xml}=await download();
  expect(toc).toContain('TOC \\o "1-3" \\u \\t "알림 제목,2"');
  expect(toc).toContain('w:leader="hyphen"');
  expect(toc).toContain('w:left="400"');
  expect(toc).toContain('<w:b w:val="1"/><w:sz w:val="26"/>');
  expect(toc).toContain("연간 계획");
  expect(toc).toContain("공지 사항");
  expect(xml).toContain("앞 문단</w:t></w:r></w:p>"+toc+"<w:p><w:r><w:t>뒤 문단");
  expect(errors).toEqual([]);
});

test("DOCX-556~558 사본 재열기, 일부 수준만 갱신한 뒤 전체 갱신",async({page})=>{
  const {fixture,field,open,download,body,errors}=await setup(page);
  await open(fixture);
  await field("삽입 위치").selectOption("1");
  const saved=await download(),files=unzipSync(saved.bytes);
  const old=strFromU8(files[body]),end=old.indexOf("</w:sdt>")+8;
  files[body]=strToU8(old.slice(0,end)+old.slice(end).replace("큰 제목","바뀐 대제목").replace("작은 제목","바뀐 소제목"));
  await open(zipSync(files));
  await expect(field("작업 대상")).toHaveValue("0");
  await field("갱신 범위").selectOption("2");
  await expect(field("목차 제목")).toBeDisabled();
  const partial=await download();
  expect(partial.toc).toContain("큰 제목");
  expect(partial.toc).not.toContain("바뀐 대제목");
  expect(partial.toc).toContain("바뀐 소제목");
  expect(partial.toc.match(/w:fldCharType="begin"/g)).toHaveLength(1);
  await open(partial.bytes);
  await field("목차 제목").fill("");
  await field("쪽번호 표시").uncheck();
  const full=await download();
  expect(full.toc).toContain("바뀐 대제목");
  expect(full.toc).toContain("바뀐 소제목");
  expect(full.toc).toContain("\\n ");
  expect(full.toc).not.toContain("<w:tab");
  expect(full.toc).not.toContain("TOCHeading");
  expect(full.xml.match(/<w:sdt>/g)).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("DOCX-559~560 표 캡션과 수동 목차 재편집",async({page})=>{
  const {fixture,field,save,open,download,errors}=await setup(page);
  await open(fixture);
  await field("목차 종류").selectOption("tables");
  await field("표 캡션의 SEQ 이름").fill("Unknown");
  await expect(save).toBeDisabled();
  await field("표 캡션의 SEQ 이름").fill("Table");
  const captions=await download();
  expect(captions.toc).toContain('TOC \\c "Table"');
  expect(captions.toc).toContain("표 1 연간 일정");
  expect(captions.toc).not.toContain("큰 제목");
  await open(captions.bytes);
  await field("목차 종류").selectOption("manual");
  await field("수동 항목").fill("1 | 안내 | i\n2 | 질문 & 답변 | 6");
  const manual=await download();
  expect(manual.toc).not.toContain("w:instrText");
  expect(manual.toc).toContain("질문 &amp; 답변");
  await open(manual.bytes);
  await expect(field("수동 항목")).toHaveValue("1 | 안내 | i\n2 | 질문 & 답변 | 6");
  await field("수동 항목").fill("1 | 새 항목 | 3");
  const changed=await download();
  expect(changed.toc).toContain("새 항목");
  expect(changed.toc).not.toContain("질문 &amp; 답변");
  expect(errors).toEqual([]);
});
