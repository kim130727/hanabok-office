import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

async function setup(page) {
  const ctx=await pictureFixture(page,"언어 검사","언어 사본 저장");
  const {parts,body,load,pane,button,field}=ctx;
  const raw=strFromU8(parts[body]);
  const data='<w:p><w:r><w:t>가나다</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>라마바</w:t></w:r></w:p>'+
    '<w:p><w:r><w:t xml:space="preserve">teh teh TEH </w:t></w:r><w:proofErr w:type="spellStart"/>'+
    '<w:r><w:t>새말</w:t></w:r><w:proofErr w:type="spellEnd"/></w:p>'+
    '<w:p><w:r><w:rPr><w:noProof/></w:rPr><w:t>teh. hidden.</w:t></w:r></w:p>'+
    '<w:p><w:r><w:t>"hello.</w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>" it\'s fine. iPhone.</w:t></w:r></w:p>'+
    '<w:p><w:fldSimple w:instr=" TITLE "><w:r><w:t>teh. field.</w:t></w:r></w:fldSimple></w:p>';
  parts[body]=strToU8(raw.replace("<w:body>","<w:body>"+data));
  const fixture=zipSync(parts);
  const pick=name=>pane.getByRole("button",{name,exact:true});
  async function open(bytes) {
    if (bytes) {await load(bytes);await button("검토").click();}
    await button("언어 검사").press("Enter");
    await expect(pick("언어")).toBeFocused();
  }
  async function download(name="언어 사본 저장") {
    const capture=page.waitForEvent("download");
    await pick(name).click();
    const bytes=await readFile(await (await capture).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const out=unzipSync(bytes),xml=strFromU8(out[body]);
    for (const path of ["word/media/wrap.png","word/settings.xml","word/footnotes.xml","docProps/core.xml","docProps/custom.xml"])
      expect(Buffer.from(out[path]).equals(Buffer.from(parts[path])),path).toBe(true);
    expect(xml).toContain('w:instr=" TITLE "><w:r><w:t>teh. field.');
    expect(xml).toContain('w:type="spellStart"');
    return {bytes,xml,styles:strFromU8(out["word/styles.xml"])};
  }
  return {...ctx,open,fixture,pick,download};
}

test("DOCX-671~673 문서 언어와 런에 걸친 선택 글자, 검사 제외 사본 재열기",async({page},info)=>{
  const {open,fixture,field,pane,pick,save,download,errors}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(save).toBeDisabled();
  await field("문서 기본 언어").fill("en_US");
  await save.click();
  await expect(pane.getByRole("alert")).toContainText("언어 태그");
  await field("문서 기본 언어").fill("ko-kr");
  await field("본문 문단").selectOption("0");
  await field("시작 글자").fill("2");
  await field("끝 글자").fill("5");
  await expect(pane.getByLabel("선택한 글자")).toHaveText("나다라마");
  await field("선택 언어").fill("en-gb");
  await field("맞춤법 검사").selectOption("yes");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-language";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.querySelector("footer").getBoundingClientRect().bottom<=innerHeight+1)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const first=await download();
  expect(first.styles).toMatch(/<w:docDefaults>[\s\S]*?<w:lang[^>]*w:val="ko-KR"/);
  expect(first.styles).toContain('w:eastAsia="ko-KR"');
  expect(first.xml.match(/<w:noProof w:val="1"/g)).toHaveLength(2);
  expect(first.xml).toContain('<w:b/><w:noProof w:val="1"/><w:lang w:val="en-GB"/>');
  expect(first.xml).toContain('>라마</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">바');
  await page.setViewportSize({width:1440,height:900});
  await open(first.bytes);
  await expect(pane).toContainText("현재 ko-KR");
  await field("본문 문단").selectOption("0");
  await field("시작 글자").fill("2");
  await field("끝 글자").fill("5");
  await expect(pane).toContainText("en-GB · 검사 제외");
  await field("맞춤법 검사").selectOption("no");
  const next=await download();
  expect(next.xml.match(/<w:noProof w:val="0"/g)).toHaveLength(2);
  expect(errors).toEqual([]);
});

test("DOCX-674~677 한 번·모두 무시, 사용자 사전 저장과 제거",async({page})=>{
  const {open,fixture,field,pane,pick,errors}=await setup(page);
  await open(fixture);
  await pick("맞춤법").click();
  await expect(pane).toContainText("확인할 단어 · 4건");
  await pick("한 번 무시").click();
  await expect(pane).toContainText("확인할 단어 · 3건");
  await pick("모두 무시").click();
  await expect(pane.locator("mark")).toHaveText("새말");
  await pick("사전에 추가").click();
  await expect(pane).toContainText("확인할 단어가 없습니다");
  await field("사용자 사전 단어").fill("TEH");
  await field("사용자 사전 단어").press("Enter");
  await pick("설정 저장").click();
  await expect(pane.getByRole("status")).toContainText("저장했습니다");
  await pick("닫기").click();
  await open(fixture);
  await pick("맞춤법").click();
  await expect(pane).toContainText("확인할 단어 · 0건");
  await pick("TEH 제거").click();
  await expect(pane).toContainText("확인할 단어 · 3건");
  await pick("새말 제거").click();
  await expect(pane).toContainText("확인할 단어 · 4건");
  await pick("설정 저장").click();
  expect(errors).toEqual([]);
});

test("DOCX-678~680 예외와 자동 고침 설정 유지, 제외 문단과 글자 서식 보존",async({page})=>{
  const {open,fixture,pick,field,pane,download,errors}=await setup(page);
  await open(fixture);
  await pick("자동 고침").click();
  await expect(pick("자동 고침 사본 저장")).toBeDisabled();
  await field("스마트 따옴표").check();
  await field("영문 문장 첫 글자 대문자").check();
  await field("자동 고침 예외 단어").fill("iPhone");
  await pick("자동 고침 예외 추가").click();
  await expect(pane).toContainText("“Hello.” It’s fine. iPhone.");
  await pick("설정 저장").click();
  await pick("닫기").click();
  await open(fixture);
  await pick("자동 고침").click();
  await expect(field("스마트 따옴표")).toBeChecked();
  await expect(field("영문 문장 첫 글자 대문자")).toBeChecked();
  const result=await download("자동 고침 사본 저장");
  expect(result.xml).toContain("“Hello.</w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>” It’s fine. iPhone.");
  expect(result.xml).toContain("<w:noProof/></w:rPr><w:t>teh. hidden.");
  await open(result.bytes);
  await pick("자동 고침").click();
  await expect(pick("자동 고침 사본 저장")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("DOCX-671~680 보호 문서 언어 변경 차단",async({page})=>{
  const {parts,load,button,errors}=await setup(page);
  const settings="word/settings.xml";
  parts[settings]=strToU8(strFromU8(parts[settings]).replace("<w:defaultTabStop",'<w:documentProtection w:edit="readOnly" w:enforcement="1"/><w:defaultTabStop'));
  await load(zipSync(parts));
  await button("검토").click();
  await expect(button("언어 검사")).toBeDisabled();
  expect(errors).toEqual([]);
});
