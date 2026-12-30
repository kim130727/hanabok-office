import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const relations="word/_rels/document.xml.rels";
async function setup(page) {
  const ctx=await pictureFixture(page,"북마크와 상호 참조","참조 사본 저장");
  const {parts,body,pane,save,button,load,field}=ctx;
  const run=t=>"<w:r><w:t>"+t+"</w:t></w:r>";
  const data='<w:p>'+run("참조 삽입 위치")+'</w:p>'+
    '<w:p><w:pPr><w:outlineLvl w:val="0"/></w:pPr><w:bookmarkStart w:id="21" w:name="Intro"/>'+
    run("운영 안내")+'<w:bookmarkEnd w:id="21"/></w:p>'+
    '<w:p><w:bookmarkStart w:id="22" w:name="Note"/>'+run("근거")+
    '<w:r><w:footnoteReference w:id="42"/></w:r><w:bookmarkEnd w:id="22"/></w:p>'+
    '<w:p><w:hyperlink w:anchor="Intro">'+run("안내로")+'</w:hyperlink>'+
    '<w:fldSimple w:instr=" REF Intro \\h ">'+run("운영 안내")+'</w:fldSimple>'+
    '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGEREF In</w:instrText></w:r>'+
    '<w:r><w:instrText xml:space="preserve">tro \\h </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>'+
    run("1")+'<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>'+
    '<w:p><w:fldSimple w:instr=" REF Missing ">'+run("오류")+'</w:fldSimple></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  const notes="word/footnotes.xml";
  parts[notes]=strToU8(strFromU8(parts[notes]).replace("</w:footnotes>",
    '<w:footnote w:id="42"><w:p><w:r><w:footnoteRef/></w:r>'+run("각주 본문")+'</w:p></w:footnote></w:footnotes>'));
  async function open(action,bytes) {
    if (bytes) {await load(bytes);await button("삽입").click();}
    await button("상호 참조").press("Enter");
    await expect(pane).toBeVisible();
    await field("참조 작업").selectOption(action);
  }
  async function download(mail=false) {
    await expect(save).toBeEnabled();
    const event=page.waitForEvent("download");
    await save.click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes);
    for (const k of ["word/media/wrap.png","word/styles.xml","word/settings.xml",notes,"[Content_Types].xml",...(mail?[]:[relations])])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k]))).toBe(true);
    return {bytes,xml:strFromU8(files[body]),rels:strFromU8(files[relations])};
  }
  return {...ctx,open,download,fixture:zipSync(parts)};
}

test("DOCX-521~523 이메일·제목 연결, 파일 경로 차단 및 취소",async({page})=>{
  const {fixture,field,pane,open,download,save,errors}=await setup(page);
  await open("file",fixture);
  await field("파일 경로 또는 링크").fill("file:///sample.docx");
  await expect(pane).toContainText("차단");
  await expect(save).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open("mail");
  await field("이메일 주소").fill("a@example.org?bcc=b");
  await expect(save).toBeDisabled();
  await field("이메일 주소").fill("office+help@example.org");
  await field("표시 문구").fill("문의 & 신청");
  const mail=await download(true);
  expect(mail.rels).toContain('Target="mailto:office+help@example.org"');
  expect(mail.xml).toContain("문의 &amp; 신청");
  await open("heading");
  await pane.getByRole("combobox",{name:"삽입 문단 끝",exact:true}).selectOption("0");
  await pane.getByRole("combobox",{name:"대상 제목",exact:true}).selectOption("1");
  const heading=await download();
  expect(heading.xml).toContain('w:anchor="HBHeading1"');
  expect(heading.xml).toContain('w:name="HBHeading1"');
  await open("broken",heading.bytes);
  await expect(pane).toContainText("대상을 찾을 수 없는 참조 1개");
  expect(errors).toEqual([]);
});

test("DOCX-524~526,530 이름과 참조 동기화, 중첩 범위, 삭제 제한과 오류 확인",async({page},info)=>{
  const {fixture,field,pane,open,download,save,errors}=await setup(page);
  await open("broken",fixture);
  await expect(pane).toContainText("REF · Missing");
  await field("참조 작업").selectOption("remove");
  await pane.getByRole("combobox",{name:"대상 북마크",exact:true}).selectOption("Intro");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("참조 3개");
  await field("참조 작업").selectOption("rename");
  await field("새 이름").fill("note");
  await expect(save).toBeDisabled();
  await field("새 이름").fill("운영_안내");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-references";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const changed=await download();
  expect(changed.xml).toContain('w:anchor="운영_안내"');
  expect(changed.xml).toContain('w:instr=" REF 운영_안내 \\h "');
  expect(changed.xml.replace(/<[^>]+>/g,"")).toContain(" PAGEREF 운영_안내 \\h ");
  await page.setViewportSize({width:1280,height:850});
  await open("range",changed.bytes);
  await pane.getByRole("combobox",{name:"시작 문단",exact:true}).selectOption("1");
  await pane.getByRole("combobox",{name:"마지막 문단",exact:true}).selectOption("2");
  await field("북마크 이름").fill("Outer");
  const nested=await download();
  expect(nested.xml.indexOf('w:name="Outer"')).toBeLessThan(nested.xml.indexOf('w:name="운영_안내"'));
  await open("range",nested.bytes);
  await pane.getByRole("combobox",{name:"시작 문단",exact:true}).selectOption("2");
  await pane.getByRole("combobox",{name:"마지막 문단",exact:true}).selectOption("3");
  await field("북마크 이름").fill("Cross");
  await expect(save).toBeDisabled();
  await field("참조 작업").selectOption("remove");
  await pane.getByRole("combobox",{name:"대상 북마크",exact:true}).selectOption("Outer");
  const removed=await download();
  expect(removed.xml).not.toContain('w:name="Outer"');
  expect(removed.xml).toContain('w:name="운영_안내"');
  expect(removed.xml).toContain("근거");
  await open("range",removed.bytes);
  await pane.getByRole("combobox",{name:"시작 문단",exact:true}).selectOption("1");
  await pane.getByRole("combobox",{name:"마지막 문단",exact:true}).selectOption("1");
  await field("북마크 이름").fill("Missing");
  const repaired=await download();
  expect(repaired.xml).toContain('w:instr=" REF Missing " w:dirty="true"');
  await open("broken",repaired.bytes);
  await expect(pane).toContainText("끊어진 본문 참조가 없습니다.");
  expect(errors).toEqual([]);
});

test("DOCX-527~529 REF 본문, PAGEREF 실제 쪽과 NOTEREF 각주 순서",async({page})=>{
  const {fixture,open,pane,download,save,errors}=await setup(page);
  for(const [op,target,result] of [["REF","Intro","운영 안내"],["PAGEREF","Intro","1"],["NOTEREF","Note","1"]]) {
    await open(op,op==="REF"?fixture:undefined);
    await pane.getByRole("combobox",{name:"삽입 문단 끝",exact:true}).selectOption("0");
    if(op==="NOTEREF") {
      await pane.getByRole("combobox",{name:"대상 북마크",exact:true}).selectOption("Intro");
      await expect(save).toBeDisabled();
    }
    await pane.getByRole("combobox",{name:"대상 북마크",exact:true}).selectOption(target);
    const {xml}=await download();
    expect(xml).toContain('w:instr=" '+op+' '+target+' \\h " w:dirty="true"><w:r><w:t>'+result+'</w:t>');
  }
  expect(errors).toEqual([]);
});
