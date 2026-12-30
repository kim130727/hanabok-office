import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const ns="http://schemas.openxmlformats.org/officeDocument/2006/math";
async function setup(page,extra="") {
  const ctx=await pictureFixture(page,"수식 갤러리","수식 사본 저장");
  const {button,load,parts,body,pane,field,save}=ctx;
  const data='<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>수식 위치</w:t></w:r>'+extra+'</w:p><w:p><w:r><w:t>다음 문단</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  const pick=name=>pane.getByRole("button",{name,exact:true});
  async function open(bytes) {
    if (bytes) {await load(bytes);await button("삽입").click();}
    await button("수식 갤러리").press("Enter");
    await expect(field("편집 대상")).toBeFocused();
    await field("삽입 문단").selectOption("0");
  }
  async function download() {
    const event=page.waitForEvent("download",{timeout:30000});
    await save.click();
    const bytes=await readFile(await (await event).path());
    await expect(pane).toHaveCount(0);
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    const out=unzipSync(bytes),xml=strFromU8(out[body]);
    for (const key of ["word/media/wrap.png","word/styles.xml","word/footnotes.xml","word/settings.xml","docProps/core.xml","docProps/custom.xml"])
      expect(Buffer.from(out[key]).equals(Buffer.from(parts[key])),key).toBe(true);
    expect(xml).toContain("<w:b/></w:rPr><w:t>수식 위치</w:t>");
    expect(xml).toContain("다음 문단");
    expect(xml).toContain(ns);
    return {bytes,xml};
  }
  return {...ctx,pick,open,download,fixture:zipSync(parts)};
}

test("DOCX-631~633 적분 재열기와 합계·곱 구조",async({page})=>{
  const {fixture,open,field,pane,pick,save,download,errors}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await field("수식 내용").fill("");
  await expect(save).toBeDisabled();
  await field("수식 내용").fill("x² dx");
  await field("하한").fill("−1");
  const first=await download();
  expect(first.xml).toContain('m:val="∫"');
  expect(first.xml).toContain('m:val="subSup"');
  await open(first.bytes);
  await field("편집 대상").selectOption("0");
  await expect(field("수식 내용")).toHaveValue("x² dx");
  await expect(field("하한")).toHaveValue("−1");
  await field("상한").fill("π");
  const next=await download();
  expect(next.xml).toContain(">π</m:t>");
  expect(next.xml.match(/<m:oMath[ >]/g)).toHaveLength(1);
  for (const [label,symbol] of [["합계","∑"],["곱","∏"]]) {
    await open();
    await pick(label).click();
    await field("상한").fill("");
    const {xml}=await download();
    expect(xml).toContain('m:val="'+symbol+'"');
    expect(xml).toContain('m:val="undOvr"');
    expect(xml).toContain("m:supHide");
    expect(xml.match(/<m:oMath[ >]/g)).toHaveLength(2);
  }
  expect(errors).toEqual([]);
});

test("DOCX-634~638 극한·로그·삼각함수·괄호·악센트 저장",async({page})=>{
  const {open,fixture,field,pick,download,errors}=await setup(page);
  let result;
  for (const [label,tag,symbol] of [["극한","limLow"],["로그","sSub"],["삼각함수","func","cos"],["괄호","dPr","[]"],["악센트","accPr","\u20d7"]]) {
    await open(result?undefined:fixture);
    await pick(label).click();
    await expect(pick(label)).toHaveAttribute("aria-pressed","true");
    if (symbol) await field("수식 기호").selectOption(symbol);
    await field("수식 내용").fill("a < b & c");
    result=await download();
    expect(result.xml).toContain("<m:"+tag);
    expect(result.xml).toContain("a &lt; b &amp; c");
    if (label==="삼각함수") expect(result.xml).toContain(">cos</m:t>");
    if (label==="괄호") expect(result.xml).toContain('m:val="]"');
  }
  await open(result.bytes);
  await field("편집 대상").selectOption("0");
  await expect(field("수식 기호")).toHaveValue("\u20d7");
  await expect(field("수식 내용")).toHaveValue("a < b & c");
  expect(errors).toEqual([]);
});

test("DOCX-639~640 연립 수식과 관계 기호 줄맞춤, 360px",async({page},info)=>{
  const {fixture,open,pick,field,pane,save,download,errors}=await setup(page);
  await open(fixture);
  await pick("연립 수식").click();
  const rows="x + y = 5\n2x − y = 1";
  await field("수식 목록").fill("x=1\n잘못된 식");
  await expect(save).toBeDisabled();
  await field("수식 목록").fill(rows);
  await expect(pane.locator("math mtr")).toHaveCount(2);
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-math-structure";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  expect(await pane.evaluate(e=>e.querySelector("math").getBoundingClientRect().bottom<=e.querySelector("footer").getBoundingClientRect().top)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const first=await download();
  expect(first.xml).toContain("m:eqArr");
  expect(first.xml).toContain('m:val="{"');
  expect(first.xml.match(/<m:aln\b/g)).toHaveLength(2);
  await page.setViewportSize({width:1440,height:900});
  await open(first.bytes);
  await field("편집 대상").selectOption("0");
  await expect(field("수식 목록")).toHaveValue(rows);
  await pick("수식 배열").click();
  await expect(field("수식 목록")).toHaveValue(rows);
  await field("관계 기호에 맞춤").uncheck();
  await field("수식 목록").fill("a + b\nc + d");
  const next=await download();
  expect(next.xml).not.toContain("<m:aln");
  expect(next.xml).not.toContain("<m:dPr");
  await open(next.bytes);
  await field("편집 대상").selectOption("0");
  await expect(field("관계 기호에 맞춤")).not.toBeChecked();
  await expect(field("수식 목록")).toHaveValue("a + b\nc + d");
  expect(errors).toEqual([]);
});

test("DOCX-631~640 기존 복합 수식 보존과 편집 차단",async({page})=>{
  const formula='<m:oMath xmlns:m="'+ns+'"><m:f><m:num><m:r><m:t>분자</m:t></m:r></m:num><m:den><m:r><m:t>분모</m:t></m:r></m:den></m:f></m:oMath>';
  const {open,fixture,pane,field,download,save,errors}=await setup(page,formula);
  await open(fixture);
  await field("편집 대상").selectOption("0");
  await expect(pane).toContainText("보기만 지원");
  await expect(save).toBeDisabled();
  await field("편집 대상").selectOption("-1");
  const next=await download();
  expect(next.xml).toContain("<m:f><m:num><m:r><m:t>분자</m:t></m:r></m:num><m:den><m:r><m:t>분모</m:t></m:r></m:den></m:f>");
  expect(next.xml).toContain("m:nary");
  expect(errors).toEqual([]);
});

test("DOCX-631~640 보호 문서에서 수식 편집 차단",async({page})=>{
  const {parts,load,button,errors}=await setup(page);
  const settings="word/settings.xml";
  parts[settings]=strToU8(strFromU8(parts[settings]).replace("<w:defaultTabStop",'<w:documentProtection w:edit="readOnly" w:enforcement="1"/><w:defaultTabStop'));
  await load(zipSync(parts));
  await button("삽입").click();
  await expect(button("수식 갤러리")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("DOCX-641~642 상하 첨자와 좌측 첨자 전환 및 재편집",async({page})=>{
  const {fixture,open,pick,field,pane,download,save,errors}=await setup(page);
  await open(fixture);
  await pick("상하 첨자").press("Enter");
  await field("수식 내용").fill("A");
  await field("위 첨자").fill("14");
  await field("아래 첨자").fill("");
  await expect(save).toBeDisabled();
  await field("아래 첨자").fill("7");
  await expect(pane.locator("msubsup")).toHaveCount(1);
  const first=await download();
  expect(first.xml).toContain("<m:sSubSup><m:e>");
  await open(first.bytes);
  await field("편집 대상").selectOption("0");
  await pick("좌측 첨자").click();
  await expect(field("위 첨자")).toHaveValue("14");
  await expect(pane.locator("mprescripts")).toHaveCount(1);
  const second=await download();
  expect(second.xml).toContain("<m:sPre><m:sub>");
  expect(second.xml).not.toContain("m:sSubSup");
  await open(second.bytes);
  await field("편집 대상").selectOption("0");
  await expect(field("아래 첨자")).toHaveValue("7");
  await expect(field("수식 내용")).toHaveValue("A");
  expect(errors).toEqual([]);
});

test("DOCX-643~645 자동 크기 괄호와 분수선, 독립 문단 재열기 및 360px",async({page},info)=>{
  const {fixture,open,pick,field,pane,download,save,errors}=await setup(page);
  await open(fixture);
  await pick("분수").click();
  await field("인라인 수식").press("ArrowRight");
  await expect(field("독립 수식 문단")).toBeChecked();
  await field("자동 크기 괄호").selectOption("()");
  await field("분수선 숨기기").check();
  await field("분자").fill("n");
  await field("분모").fill("");
  await expect(save).toBeDisabled();
  await field("분모").fill("k");
  await expect(pane.locator("mfrac")).toHaveAttribute("linethickness","0");
  await expect(pane.locator('mo[stretchy="true"]')).toHaveCount(2);
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-math-expression";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth&&e.querySelector("math").getBoundingClientRect().bottom<=e.querySelector("footer").getBoundingClientRect().top)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const first=await download();
  expect(first.xml).toMatch(/수식 위치<\/w:t><\/w:r><\/w:p><w:p><m:oMathPara[ >]/);
  expect(first.xml).toContain('<m:jc m:val="center"/>');
  expect(first.xml).toContain('</m:oMathPara></w:p><w:p><w:r><w:t>다음 문단');
  expect(first.xml).toContain('<m:grow m:val="1"/><m:shp m:val="match"/>');
  expect(first.xml).toContain('<m:type m:val="noBar"/>');
  await page.setViewportSize({width:1440,height:900});
  await open(first.bytes);
  await field("편집 대상").selectOption("0");
  await expect(pane).toContainText("기존 배치 유지 · 독립 수식 문단");
  await expect(field("자동 크기 괄호")).toHaveValue("()");
  await expect(field("분수선 숨기기")).toBeChecked();
  await field("분수선 숨기기").uncheck();
  const second=await download();
  expect(second.xml).toContain('<m:type m:val="bar"/>');
  expect(second.xml.match(/<m:oMathPara[ >]/g)).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("DOCX-646 근호 차수 숨김과 표시",async({page})=>{
  const {fixture,open,pick,field,pane,save,download,errors}=await setup(page);
  await open(fixture);
  await pick("근호").click();
  await expect(field("근호 차수")).toBeDisabled();
  await expect(pane.locator("msqrt")).toHaveCount(1);
  const first=await download();
  expect(first.xml).toContain('<m:degHide m:val="1"/></m:radPr><m:deg/>');
  await open(first.bytes);
  await field("편집 대상").selectOption("0");
  await field("차수 숨기기").uncheck();
  await expect(save).toBeDisabled();
  await field("근호 차수").fill("3");
  await expect(pane.locator("mroot")).toHaveCount(1);
  const next=await download();
  expect(next.xml).toContain('<m:degHide m:val="0"/></m:radPr><m:deg><m:r><m:t>3');
  expect(errors).toEqual([]);
});

test("DOCX-647~650 인라인 텍스트 공백과 스타일을 보존하고 독립 수식 추가",async({page})=>{
  const {fixture,open,pick,field,download,errors}=await setup(page);
  await open(fixture);
  await pick("텍스트").click();
  await field("수식 내용").fill(" x < y & z ");
  const first=await download();
  expect(first.xml).toContain("수식 위치</w:t></w:r><m:oMath");
  expect(first.xml).toContain('<m:nor/></m:rPr><m:t xml:space="preserve"> x &lt; y &amp; z ');
  let current=first;
  for(const style of ["p","i"]) {
    await open(current.bytes);
    await field("편집 대상").selectOption("0");
    await expect(field("수식 내용")).toHaveValue(" x < y & z ");
    await field("텍스트 스타일").selectOption(style);
    current=await download();
    expect(current.xml).toContain('<m:sty m:val="'+style+'"/>');
  }
  await open(current.bytes);
  await field("독립 수식 문단").check();
  await pick("괄호").click();
  await field("괄호 자동 크기").check();
  const next=await download();
  expect(next.xml).toContain('<m:sty m:val="i"/>');
  expect(next.xml).toContain('<m:grow m:val="1"/>');
  expect(next.xml.match(/<m:oMath[ >]/g)).toHaveLength(2);
  expect(errors).toEqual([]);
});
