import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const types="[Content_Types].xml",rel="word/_rels/document.xml.rels";
const normal="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml";
const template=normal.replace(".document.main",".template.main");
const macro="application/vnd.ms-word.document.macroEnabled.main+xml";
const picture="word/media/wrap.png";
const title="열기·가져오기";
async function setup(page) {
  const ctx=await pictureFixture(page,title,"DOCX 사본 저장");
  const {parts,button,load,pane,body}=ctx;
  const p=(level,text)=>'<w:p><w:pPr><w:outlineLvl w:val="'+level+'"/></w:pPr><w:r><w:t>'+text+'</w:t></w:r></w:p>';
  const table=header=>'<w:tbl><w:tblPr/><w:tblGrid><w:gridCol w:w="3500"/></w:tblGrid><w:tr><w:trPr>'+
    (header?'<w:tblHeader/>':'<w:tblHeader w:val="0"/>')+'</w:trPr><w:tc><w:p><w:r><w:t>구분</w:t></w:r></w:p></w:tc></w:tr>'+
    '<w:tr><w:tc><w:p><w:r><w:t>일반 셀</w:t></w:r></w:p></w:tc></w:tr></w:tbl>';
  const data=p(0,"첫 단락")+table(true)+p(2,"셋째 수준")+table(false)+
    '<w:p><w:r><w:t>&lt;script&gt;본문&lt;/script&gt;</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  const fixture=zipSync(parts);
  const input=pane.locator('input[type=file]');
  async function start(bytes=fixture) {
    await load(bytes);
    await button("파일").click();
    await button(title).press("Enter");
    await expect(input).toBeFocused();
  }
  async function open(name,data) {
    await input.setInputFiles({name,mimeType:"application/octet-stream",buffer:Buffer.from(data)});
  }
  async function download(label="DOCX 사본 저장") {
    const done=page.waitForEvent("download");
    await button(label).click();
    const file=await done;
    const bytes=await readFile(await file.path());
    if (label==="HTML 저장") {
      expect(file.suggestedFilename()).toMatch(/\.html$/);
      return bytes.toString("utf8");
    }
    expect(file.suggestedFilename()).toMatch(/\.docx$/);
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    return bytes;
  }
  return {...ctx,fixture,start,open,download};
}

test("DOCX-691~693 템플릿 사본 재열기와 DOCM 읽기 전용 분리",async({page})=>{
  const {parts,body,start,open,pane,download,save,errors}=await setup(page);
  const ct=strFromU8(parts[types]);
  const dotx=zipSync({...parts,[types]:strToU8(ct.replace(normal,template))});
  const docm=zipSync({...parts,[types]:strToU8(ct.replace(normal,macro).replace("</Types>",
    '<Override PartName="/word/vbaProject.bin" ContentType="application/vnd.ms-office.vbaProject"/></Types>')),
    [rel]:strToU8(strFromU8(parts[rel]).replace("</Relationships>",
      '<Relationship Id="rIdVBA" Type="http://schemas.microsoft.com/office/2006/relationships/vbaProject" Target="vbaProject.bin"/></Relationships>')),
    "word/vbaProject.bin":strToU8("INERT TEST DATA")});
  await start();
  await open("양식.dotx",dotx);
  await expect(pane).toContainText("첫 단락");
  const copy=await download(),out=unzipSync(copy);
  expect(strFromU8(out[types])).toContain(normal);
  for (const key of [body,rel,"word/styles.xml",picture])
    expect(Buffer.from(out[key]).equals(Buffer.from(parts[key])),key).toBe(true);
  await start(copy);
  await open("읽기.docm",docm);
  await expect(pane).toContainText("VBA와 서명은 원본에만 보존");
  await expect(pane).toContainText("셋째 수준");
  await expect(pane).not.toContainText("INERT TEST DATA");
  await expect(save).toHaveCount(0);
  await open("위장.dotx",docm);
  await expect(pane.getByRole("alert")).toContainText("종류가 다릅니다");
  await expect(save).toHaveCount(0);
  await open("사본.docx",copy);
  await expect(pane).toContainText("첫 단락");
  expect(errors).toEqual([]);
});

test("DOCX-694~696 RTF 제한, 한국어 TXT 인코딩, HTML 정제와 사본 재열기",async({page})=>{
  const {start,open,field,pane,save,download,body,errors}=await setup(page);
  await start();
  await open("개체.rtf","{\\rtf1\\object unsupported}");
  await expect(pane.getByRole("alert")).toContainText("지원하지 않는 RTF");
  await expect(save).toHaveCount(0);
  await open("문자.rtf","{\\rtf1\\ansi hello\\par \\u-21504?}");
  await expect(pane).toContainText("hello");
  expect(strFromU8(unzipSync(await download())[body])).toContain("가");
  await open("한국어.txt",[0xb0,0xa1,9,65,13,10,66]);
  await expect(pane.getByRole("alert")).toContainText("인코딩");
  await field("TXT 인코딩").selectOption("euc-kr");
  await expect(pane).toContainText("EUC-KR ·");
  const txt=strFromU8(unzipSync(await download())[body]);
  expect(txt).toContain("가");
  expect(txt).toContain("<w:tab");
  const remote=[];
  page.on("request",r=>{if(r.url().includes("example.invalid")) remote.push(r.url());});
  await open("본문.html",'<h2 onclick="bad()">안내</h2><script>forbidden()</script>'+
    '<p>우리 <b>소식</b></p><img src="https://example.invalid/img" alt="그림 설명">');
  await expect(pane).toContainText("우리 소식");
  const copy=await download(),xml=strFromU8(unzipSync(copy)[body]);
  expect(xml).toContain('w:val="Heading2"');
  expect(xml).not.toMatch(/onclick|forbidden|example\.invalid/);
  expect(remote).toEqual([]);
  await start(copy);
  await open("변환.docx",copy);
  await expect(pane).toContainText("제목 2");
  await expect(pane).toContainText("우리 소식");
  expect(errors).toEqual([]);
});

test("DOCX-697~700 의미 태그 내보내기와 제목, 표 머리글, 읽기 순서",async({page},info)=>{
  const {load,fixture,button,download,errors}=await setup(page);
  await load(fixture);
  await button("파일").click();
  await button("HTML 내보내기").press("Enter");
  const html=await download("HTML 저장");
  expect(html).toContain("<h1>첫 단락</h1>");
  expect(html).toContain("<h3>셋째 수준</h3>");
  expect(html).toContain('<thead><tr><th scope="col">구분</th>');
  expect(html).toContain("&lt;script&gt;본문&lt;/script&gt;");
  expect(html).not.toContain("<script>");
  await page.keyboard.press("Escape");
  await button("검토").click();
  await button("접근성 검사").press("Enter");
  const pane=page.getByRole("dialog",{name:"접근성 검사"});
  await expect(pane.getByRole("button",{name:"창 닫기"})).toBeFocused();
  const list=pane.locator("li");
  await expect(list.nth(0)).toContainText("첫 단락");
  await expect(list.nth(1)).toContainText("표 2행");
  await expect(list.nth(2)).toContainText("H1 → H3");
  await expect(list.nth(3)).toContainText("표 머리글 표시가 없습니다");
  await pane.getByLabel("확인할 항목만").check();
  await expect(list.first()).toContainText("3 · 제목 3");
  await expect(list.nth(1)).toContainText("4 · 표 2행");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-conversion";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.querySelector("footer").getBoundingClientRect().bottom<=innerHeight+1)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("DOCX-691~700 보호 문서 변환과 본문 미리보기 제한",async({page})=>{
  const {parts,load,button,errors}=await setup(page);
  const settings="word/settings.xml";
  parts[settings]=strToU8(strFromU8(parts[settings]).replace("<w:defaultTabStop",'<w:documentProtection w:edit="readOnly" w:enforcement="1"/><w:defaultTabStop'));
  await load(zipSync(parts));
  await button("파일").click();
  await expect(button(title)).toBeDisabled();
  await expect(button("HTML 내보내기")).toBeDisabled();
  await button("검토").click();
  await expect(button("접근성 검사")).toHaveCount(0);
  expect(errors).toEqual([]);
});
