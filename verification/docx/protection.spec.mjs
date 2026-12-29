import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const settings="word/settings.xml";
const run=v=>'<w:r><w:rPr><w:b/></w:rPr><w:t>'+v+'</w:t></w:r>';
async function setup(page,mode="",extra="",data="") {
  const ctx=await pictureFixture(page,"문서 보호","보호 사본 저장");
  const {button,load,parts,body,pane}=ctx;
  const content="<w:p>"+run("신청 내용")+"</w:p><w:p>"+run("유지할 문단")+"</w:p>"+data;
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+content));
  if (mode) parts[settings]=strToU8(strFromU8(parts[settings]).replace("<w:defaultTabStop",
    '<w:documentProtection w:edit="'+mode+'" w:enforcement="1" '+extra+'/><w:defaultTabStop'));
  async function open(bytes=zipSync(parts)) {
    await load(bytes);
    await button("검토").click();
    await button("문서 보호").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function download(label="보호 사본 저장") {
    const event=page.waitForEvent("download",{timeout:25000});
    await button(label).click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    const files=unzipSync(bytes);
    for (const key of ["word/media/wrap.png","word/styles.xml","word/footnotes.xml","docProps/core.xml","docProps/custom.xml"])
      expect(Buffer.from(files[key]).equals(Buffer.from(parts[key])),key).toBe(true);
    const xml=strFromU8(files[body]);
    expect(xml).toContain("유지할 문단");
    return {bytes,xml,files,settingsXml:strFromU8(files[settings])};
  }
  return {...ctx,open,download};
}

test("DOCX-622,626~630 읽기 전용, 허용 영역과 복사 제한, 해제 확인",async({page},info)=>{
  const {open,field,button,pane,download,errors}=await setup(page);
  await open();
  await expect(field("보호 방식")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await button("문서 보호").click();
  await field("편집 허용 영역").selectOption("0");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-protection";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const first=await download();
  expect(first.settingsXml).toContain('w:edit="readOnly"');
  expect(first.xml).toContain('w:edGrp="everyone"');
  expect(first.xml).toContain('<w:permEnd w:id="1"');
  await page.setViewportSize({width:1440,height:900});
  await open(first.bytes);
  await expect(pane).toContainText("편집 허용 영역 있음");
  await expect(field("변경 대상").locator("option")).toHaveCount(1);
  await field("변경할 내용").fill("신청 수정");
  const next=await download("보호 유지 사본 저장");
  expect(next.settingsXml).toBe(first.settingsXml);
  expect(next.xml).toContain("신청 수정");
  expect(next.xml).toContain("w:permStart");
  await expect(button("보호 설정 확인")).toBeVisible();
  const canvas=page.locator(".hanabok-office-canvas").first();
  for (const event of ["copy","cut","dragstart"])
    expect(await canvas.evaluate((el,name)=>el.dispatchEvent(new Event(name,{bubbles:true,cancelable:true})),event)).toBe(false);
  await button("홈").click();
  await expect(page.locator('button[data-command="copy"]')).toHaveCount(0);
  await open(next.bytes);
  await expect(button("보호 해제 사본 저장")).toHaveCount(0);
  await field("보호 해제에 동의합니다").check();
  const released=await download("보호 해제 사본 저장");
  expect(released.settingsXml).not.toContain("documentProtection");
  expect(released.xml).not.toMatch(/permStart|permEnd/);
  expect(released.xml).toContain("신청 수정");
  await open(released.bytes);
  await expect(field("보호 방식")).toBeVisible();
  expect(errors).toEqual([]);
});

test("DOCX-621,628 서식 제한 적용과 서식 보존",async({page})=>{
  const {open,field,download,errors}=await setup(page);
  await open();
  await field("보호 방식").selectOption("none");
  await expect(field("서식 변경 제한")).toBeChecked();
  const first=await download();
  expect(first.settingsXml).toContain('w:formatting="1"');
  await open(first.bytes);
  await field("변경할 내용").fill("내용만 변경");
  const saved=await download("보호 유지 사본 저장");
  expect(saved.xml).toContain('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">내용만 변경');
  expect(saved.settingsXml).toBe(first.settingsXml);
  expect(errors).toEqual([]);
});

test("DOCX-623 댓글 추가만 허용하고 본문 삭제 차단",async({page})=>{
  const {open,button,download,parts,errors}=await setup(page,"comments");
  await open();
  await button("댓글 관리 열기").click();
  const pane=page.getByRole("dialog",{name:"댓글 관리"});
  await pane.getByLabel("작성자",{exact:true}).fill("검토 담당");
  await pane.getByLabel("댓글 내용",{exact:true}).fill("내용 확인");
  const saved=await download("댓글 사본 저장");
  expect(strFromU8(saved.files["word/comments.xml"])).toContain("내용 확인");
  expect(saved.settingsXml).toBe(strFromU8(parts[settings]));
  expect(saved.xml).toContain("신청 내용");
  await open(saved.bytes);
  await button("댓글 관리 열기").click();
  await expect(pane).toContainText("내용 확인");
  await expect(pane.getByText("사본에서 대상 글자만 삭제하고 댓글 유지")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("DOCX-624 변경 추적을 강제하고 작성자와 삭제·삽입 쌍 보존",async({page})=>{
  const {open,field,button,download,errors}=await setup(page);
  await open();
  await field("보호 방식").selectOption("trackedChanges");
  const first=await download();
  expect(first.settingsXml).toContain('w:trackRevisions w:val="1"');
  await open(first.bytes);
  await field("변경할 내용").fill("추적 수정");
  await expect(button("보호 유지 사본 저장")).toBeDisabled();
  await field("변경 작성자").fill("검토팀");
  const next=await download("보호 유지 사본 저장");
  expect(next.settingsXml).toBe(first.settingsXml);
  expect(next.xml).toContain("<w:del ");
  expect(next.xml).toContain("<w:ins ");
  expect(next.xml).toContain('w:author="검토팀"');
  expect(next.xml).toContain("신청 내용</w:delText>");
  expect(next.xml).toContain("추적 수정");
  expect(errors).toEqual([]);
});

test("DOCX-625 텍스트 양식만 입력하고 잠긴 항목과 설정 보존",async({page})=>{
  const control=(id,lock)=>'<w:sdt><w:sdtPr><w:id w:val="'+id+'"/>'+lock+'<w:text/></w:sdtPr><w:sdtContent>'+run("기존"+id)+'</w:sdtContent></w:sdt>';
  const {open,field,download,parts,errors}=await setup(page,"forms","",
    "<w:p>"+control(1,"")+control(2,'<w:lock w:val="contentLocked"/>')+"</w:p>");
  await open();
  await expect(field("변경 대상").locator("option")).toHaveCount(1);
  await field("변경할 내용").fill("입력 완료");
  const next=await download("보호 유지 사본 저장");
  expect(next.xml).toContain("입력 완료");
  expect(next.xml).toContain("기존2");
  expect(next.xml).toContain("신청 내용");
  expect(next.settingsXml).toBe(strFromU8(parts[settings]));
  expect(errors).toEqual([]);
});

test("DOCX-627~630 추가 보호 속성이 있으면 해제와 사본 변경 차단",async({page})=>{
  const {open,field,pane,button,errors}=await setup(page,"readOnly",'w:cryptSpinCount="100000"');
  await open();
  await expect(pane).toContainText("보기만 가능");
  await expect(field("보호 해제에 동의합니다")).toHaveCount(0);
  await expect(field("변경 대상")).toHaveCount(0);
  await expect(button("보호 사본 저장")).toHaveCount(0);
  expect(errors).toEqual([]);
});
