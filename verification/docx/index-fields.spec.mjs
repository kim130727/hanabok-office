import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const core="docProps/core.xml",custom="docProps/custom.xml";
async function setup(page) {
  const ctx=await pictureFixture(page,"색인과 참고문헌","사본 저장");
  const {parts,body,pane,save,button,load,field}=ctx;
  const source="customXml/item17.xml",rel="word/_rels/document.xml.rels";
  parts[source]=strToU8('<b:Sources xmlns:b="http://schemas.openxmlformats.org/officeDocument/2006/bibliography">'+
    '<b:Source><b:Tag>BookA</b:Tag><b:SourceType>Book</b:SourceType><b:Title>문서 설계</b:Title><b:Year>2024</b:Year></b:Source></b:Sources>');
  parts[rel]=strToU8(strFromU8(parts[rel]).replace("</Relationships>",
    '<Relationship Id="rIdBiblio" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/customXml" Target="../customXml/item17.xml"/></Relationships>'));
  const data='<w:p><w:bookmarkStart w:id="100" w:name="Chapter"/><w:r><w:t>첫 문단</w:t></w:r>'+
    '<w:fldSimple w:instr=" XE &quot;Apple&quot; "/></w:p>'+
    '<w:p><w:r><w:t>둘째 문단</w:t></w:r><w:bookmarkEnd w:id="100"/></w:p>'+
    '<w:p><w:fldSimple w:instr=" BIBLIOGRAPHY " w:fldLock="true"><w:r><w:t>참고문헌 원본</w:t></w:r></w:fldSimple></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  async function open(bytes) {
    if(bytes) {await load(bytes);await button("삽입").click();}
    await button("목차 옵션").press("ArrowDown");
    await button("색인과 참고문헌").press("Enter");
    await expect(pane).toBeVisible();
    await expect(field("작업")).toBeFocused();
  }
  async function download() {
    await expect(save).toBeEnabled();
    const event=page.waitForEvent("download");
    await save.click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes),xml=strFromU8(files[body]);
    for(const k of [core,custom,source,rel,"word/media/wrap.png","word/styles.xml","word/settings.xml","word/footnotes.xml","[Content_Types].xml"])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k])),k).toBe(true);
    expect(xml).toContain('w:instr=" BIBLIOGRAPHY " w:fldLock="true"><w:r><w:t>참고문헌 원본</w:t>');
    return {bytes,xml};
  }
  return {...ctx,open,download,fixture:zipSync(parts)};
}

test("DOCX-561~562,564~568 범위 항목 생성, 재열기 및 색인 갱신",async({page},info)=>{
  const {fixture,pane,field,open,download,errors,save}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await field("삽입할 문단 끝").selectOption("1");
  await field("기본 항목").fill("문서");
  await field("하위 항목").fill("작성");
  await field("참조 방식").selectOption("range");
  await expect(save).toBeDisabled();
  await field("범위 책갈피").selectOption("Chapter");
  await field("정렬 언어").selectOption("en-US");
  await expect(field("결과 미리보기")).toContainText("Apple");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-index-fields";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const {bytes,xml}=await download();
  expect(xml).toContain('XE "문서:작성" \\r "Chapter"');
  expect(xml).toContain('INDEX \\h "A" \\z 1033');
  expect(xml).toContain('w:val="Index2"');
  await page.setViewportSize({width:1280,height:820});
  await open(bytes);
  await expect(field("작업")).toHaveValue("index");
  await expect(field("정렬 언어")).toHaveValue("en-US");
  await field("정렬 언어").selectOption("ko-KR");
  await field("첫 글자별 구분 제목").uncheck();
  const next=await download();
  expect(next.xml.match(/Hanabok\.Index\.1/g)).toHaveLength(1);
  expect(next.xml).toContain("INDEX \\z 1042");
  expect(next.xml).not.toContain("IndexHeading");
  expect(next.xml).toContain(">작성 ");
  expect(errors).toEqual([]);
});

test("DOCX-563,569~570 교차 참조와 기존 원본 연결, 참고문헌 보존",async({page})=>{
  const {fixture,field,open,download,save,errors}=await setup(page);
  await open(fixture);
  await field("기본 항목").fill("목차");
  await field("참조 방식").selectOption("see");
  await expect(save).toBeDisabled();
  await field("참조 문구").fill("색인 참조");
  const {xml,bytes}=await download();
  expect(xml).toContain('XE "목차" \\t "색인 참조"');
  expect(xml).toContain("목차    색인 참조");
  await open(bytes);
  await field("작업").selectOption("cite");
  await expect(field("문서의 인용 원본")).toHaveValue("BookA");
  const next=await download();
  expect(next.xml).toContain(" CITATION BookA ");
  expect(next.xml).toContain("(문서 설계, 2024)");
  expect(next.xml).toContain("목차    색인 참조");
  await open(next.bytes);
  await field("작업").selectOption("cite");
  await expect(field("문서의 인용 원본")).toHaveValue("BookA");
  expect(errors).toEqual([]);
});

test("DOCX-564,568~569 끝이 없는 범위와 중복 인용 태그를 거부",async({page})=>{
  const {parts,body,field,open,save,pane,errors}=await setup(page);
  const source="customXml/item17.xml";
  parts[source]=strToU8(strFromU8(parts[source]).replace("</b:Sources>",
    '<b:Source><b:Tag>BookA</b:Tag><b:Title>중복</b:Title></b:Source></b:Sources>'));
  parts[body]=strToU8(strFromU8(parts[body]).replace('<w:bookmarkEnd w:id="100"/>',"")
    .replace('XE &quot;Apple&quot;','XE &quot;Apple&quot; \\r Chapter'));
  await open(zipSync(parts));
  await field("작업").selectOption("index");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("책갈피");
  await field("작업").selectOption("cite");
  await expect(field("문서의 인용 원본")).toBeDisabled();
  await expect(save).toBeDisabled();
  expect(errors).toEqual([]);
});
