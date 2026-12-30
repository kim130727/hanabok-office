import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const core="docProps/core.xml",custom="docProps/custom.xml";
async function setup(page) {
  const ctx=await pictureFixture(page,"콘텐츠 컨트롤","컨트롤 사본 저장");
  const {button,load,parts,body,pane,field}=ctx;
  const rel="word/_rels/document.xml.rels",types="[Content_Types].xml";
  const data='<w:p><w:r><w:t>양식 문단</w:t></w:r></w:p><w:p><w:r><w:t>다음 문단</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  async function open(bytes) {
    if (bytes) {await load(bytes);await button("개발").click();}
    await button("콘텐츠 컨트롤").press("Enter");
    await expect(pane).toBeVisible();
    await expect(field("편집 대상")).toBeFocused();
  }
  async function download(label="컨트롤 사본 저장") {
    const event=page.waitForEvent("download",{timeout:20000});
    await button(label).click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes),xml=strFromU8(files[body]);
    for (const k of [core,custom,"word/media/wrap.png","word/styles.xml","word/settings.xml","word/footnotes.xml"])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k])),k).toBe(true);
    expect(xml).toContain("양식 문단");
    expect(xml).toContain("다음 문단");
    return {bytes,xml,files};
  }
  return {...ctx,open,download,rel,types,fixture:zipSync(parts)};
}

test("DOCX-601~604,607 자리 표시자, 기본값과 입력 정책, 내부만 편집",async({page},info)=>{
  const {open,fixture,field,pane,button,download,save,errors,rel,types}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await field("삽입 문단").selectOption("0");
  await field("제목").fill("담당 부서");
  await field("태그").fill("department");
  await field("자리 표시자").fill("부서를 입력하세요");
  await field("기본값").fill("기획팀");
  await field("글자 수 제한").fill("3");
  await field("컨트롤 삭제 허용").uncheck();
  await expect(pane).toContainText("컨트롤 내부만 편집");
  const {bytes,xml,files}=await download();
  expect(xml).toContain("w:showingPlcHdr");
  expect(xml).toContain('w:lock w:val="sdtLocked"');
  expect(xml).toContain('w:docPart w:val="HanabokPlaceholder1"');
  expect(strFromU8(files["word/glossary/document.xml"])).toContain("부서를 입력하세요");
  expect(strFromU8(files[rel])).toContain("relationships/glossaryDocument");
  expect(strFromU8(files[types])).toContain("document.glossary+xml");
  await open(bytes);
  await expect(field("자리 표시자")).toHaveValue("부서를 입력하세요");
  await expect(field("기본값")).toHaveValue("기획팀");
  await expect(field("입력값")).toHaveValue("");
  await expect(field("글자 수 제한")).toHaveValue("3");
  await field("필수 입력").check();
  await expect(save).toBeDisabled();
  await field("입력값").fill("담당부서");
  await expect(save).toBeDisabled();
  await button("기본값 적용").click();
  await expect(save).toBeEnabled();
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-controls";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const next=await download();
  expect(next.xml).toContain(">기획팀<");
  expect(next.xml).toContain('hb:required="1"');
  expect(next.xml).not.toContain("showingPlcHdr");
  expect(errors).toEqual([]);
});

test("DOCX-605~608,610 중복 태그와 XML 누락 경고, 잠금과 내용 보존 제거",async({page})=>{
  const {open,parts,body,pane,field,download,save,errors}=await setup(page);
  const data='<w:sdt><w:sdtPr><w:id w:val="12"/><w:tag w:val="team"/>'+
    '<w:dataBinding w:storeItemID="{A1111111-1111-1111-1111-111111111111}" w:xpath="/root/team"/><w:text/></w:sdtPr>'+
    '<w:sdtContent><w:r><w:t>연결 원문</w:t></w:r></w:sdtContent></w:sdt>'+
    '<w:sdt><w:sdtPr><w:id w:val="14"/><w:tag w:val="team"/><w:text/></w:sdtPr><w:sdtEndPr><w:rPr><w:b/></w:rPr></w:sdtEndPr>'+
    '<w:sdtContent><w:r><w:rPr><w:i/></w:rPr><w:t>편집 전</w:t></w:r></w:sdtContent></w:sdt>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("양식 문단</w:t></w:r>","양식 문단</w:t></w:r>"+data));
  await open(zipSync(parts));
  await expect(pane).toContainText("XML 매핑 원본을 찾을 수 없습니다.");
  await expect(save).toBeDisabled();
  await field("편집 대상").selectOption("1");
  await expect(pane).toContainText("같은 태그");
  await field("입력값").fill("편집 후");
  await field("읽기 전용").check();
  const {bytes,xml}=await download();
  expect(xml).toContain('w:lock w:val="contentLocked"');
  expect(xml).toContain('w:id w:val="14"');
  expect(xml).toContain("<w:sdtEndPr><w:rPr><w:b/></w:rPr></w:sdtEndPr>");
  expect(xml).toContain('w:xpath="/root/team"');
  await open(bytes);
  await field("편집 대상").selectOption("1");
  await expect(field("입력값")).toBeDisabled();
  await field("기존 내용을 남기고 컨트롤만 제거").check();
  const next=await download("제거한 사본 저장");
  expect(next.xml).toContain("<w:rPr><w:i/></w:rPr><w:t");
  expect(next.xml).toContain("편집 후");
  expect(next.xml).toContain("연결 원문");
  expect(next.xml).not.toContain('w:id w:val="14"');
  expect(errors).toEqual([]);
});

test("DOCX-609 반복 섹션 생성·추가·삭제와 식별자 유지",async({page})=>{
  const {fixture,open,field,pane,download,errors}=await setup(page);
  await open(fixture);
  await field("편집 대상").selectOption("-2");
  await field("삽입 문단").selectOption("0");
  await field("태그").fill("schedule");
  await field("항목 1").fill("회의");
  await pane.getByRole("button",{name:"항목 추가",exact:true}).click();
  await field("항목 2").fill("검토");
  const {bytes,xml}=await download();
  expect(xml).toContain("w15:repeatingSection");
  expect(xml.match(/<w15:repeatingSectionItem/g)).toHaveLength(2);
  expect(xml.match(/<w:id w:val="[123]"/g)).toHaveLength(3);
  await open(bytes);
  await expect(field("항목 2")).toHaveValue("검토");
  await pane.getByRole("button",{name:"항목 추가",exact:true}).click();
  await field("항목 3").fill("수정");
  const more=await download();
  expect(more.xml).toContain('w:id w:val="4"');
  await open(more.bytes);
  await pane.getByRole("button",{name:"마지막 항목 삭제"}).click();
  const fewer=await download();
  expect(fewer.xml).not.toContain(">수정<");
  expect(fewer.xml).toContain('w:id w:val="3"');
  expect(errors).toEqual([]);
});

test("DOCX-610 XML 원본과 경로 확인, 연결된 값과 원본 파일 유지",async({page})=>{
  const {open,parts,body,rel,types,pane,field,download,save,errors}=await setup(page);
  const store="{A1111111-1111-1111-1111-111111111111}";
  const uri="http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  const mapped=(id,path)=>'<w:sdt><w:sdtPr><w:id w:val="'+id+'"/><w:dataBinding w:storeItemID="'+store+
    '" w:xpath="/root/'+path+'"/><w:text/></w:sdtPr><w:sdtContent><w:r><w:t>기록</w:t></w:r></w:sdtContent></w:sdt>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("양식 문단</w:t></w:r>","양식 문단</w:t></w:r>"+mapped(21,"team[1]")+mapped(22,"missing")));
  parts[rel]=strToU8(strFromU8(parts[rel]).replace("</Relationships>",'<Relationship Id="rHbXml" Type="'+uri+'customXml" Target="../customXml/item1.xml"/></Relationships>'));
  parts[types]=strToU8(strFromU8(parts[types]).replace("</Types>",'<Override PartName="/customXml/itemProps1.xml" ContentType="application/vnd.openxmlformats-officedocument.customXmlProperties+xml"/></Types>'));
  parts["customXml/item1.xml"]=strToU8("<root><team>기록</team></root>");
  parts["customXml/_rels/item1.xml.rels"]=strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+uri+'customXmlProps" Target="itemProps1.xml"/></Relationships>');
  parts["customXml/itemProps1.xml"]=strToU8('<ds:datastoreItem xmlns:ds="http://schemas.openxmlformats.org/officeDocument/2006/customXml" ds:itemID="'+store+'"/>');
  await open(zipSync(parts));
  await expect(pane).toContainText("XML 원본에 연결되어 있습니다.");
  await expect(save).toBeDisabled();
  await field("편집 대상").selectOption("1");
  await expect(pane).toContainText("XML 매핑 경로에 값이 없습니다.");
  await expect(save).toBeDisabled();
  await field("편집 대상").selectOption("-1");
  await field("삽입 문단").selectOption("1");
  await field("태그").fill("비고");
  const {files,xml}=await download();
  for (const k of Object.keys(parts).filter(k=>k.startsWith("customXml/")))
    expect(Buffer.from(files[k]).equals(Buffer.from(parts[k]))).toBe(true);
  expect(xml).toContain('w:xpath="/root/team[1]"');
  expect(xml).toContain('w:xpath="/root/missing"');
  expect(errors).toEqual([]);
});
