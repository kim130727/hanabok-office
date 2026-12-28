import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

test("DOCX-361~370 첫 장 여백·제본·문서 격자·세로 맞춤",async({page},info)=>{
  test.setTimeout(240000);
  page.setDefaultTimeout(25000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml",settings="word/settings.xml";
  const cover='<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>연간 활동 보고서</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+cover));
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"페이지 격자와 제본"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const align=name=>pane.getByRole("button",{name,exact:true});
  const save=button("페이지 적용 사본 저장");
  async function open(){
    await button("격자와 제본").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function load(bytes){
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:75000});
    await page.locator("input[type=file]").first().setInputFiles({name:"layout.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    await expect(page.locator(".layout-run-text").filter({hasText:"연간 활동 보고서"}).first()).toBeVisible({timeout:75000});
    await page.getByText("레이아웃",{exact:true}).first().click();
    await open();
  }
  async function copy(){
    const file=page.waitForEvent("download",{timeout:30000});
    await save.click();
    const bytes=await readFile(await (await file).path());
    const zip=unzipSync(bytes);
    const xml=strFromU8(zip[body]);
    return {bytes,xml,prefs:strFromU8(zip[settings]),sections:xml.match(/<w:sectPr\b[^>]*>[^]*?<\/w:sectPr>/g)};
  }
  await load(zipSync(parts));
  await field("제본 여백").fill("800");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("본문 영역");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(field("제본 여백")).toHaveValue("");
  await expect(save).toBeDisabled();
  await field("제본 방식").selectOption("book");
  await field("제본 위치").selectOption("right");
  await field("제본 여백").fill("24");
  await field("첫 장 마지막 문단").selectOption("0");
  await field("위 여백").fill("96");
  await field("문자 피치").fill("14");
  await field("줄 피치").fill("21.5");
  await align("가운데").click();
  await expect(align("가운데")).toHaveAttribute("aria-pressed","true");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-page-layout";
  await pane.screenshot({path:prefix+".png"});
  const result=await copy();
  expect(result.sections).toHaveLength(2);
  for (const token of ['w:top="1920"','w:gutter="480"','<w:rtlGutter w:val="1"','w:charSpace="12288"',
    'w:linePitch="430"','w:type="linesAndChars"','<w:vAlign w:val="center"','w:header="708"'])
    expect(result.sections[0]).toContain(token);
  expect(result.sections[1]).toContain('w:top="1440"');
  expect(result.sections[1]).toContain('w:linePitch="360"');
  expect(result.sections[1]).toContain('<w:type w:val="nextPage"');
  expect(result.sections[1]).not.toContain("rtlGutter");
  expect(result.prefs).toContain('<w:bookFoldPrinting w:val="1"');
  expect(result.xml).toContain('<w:rPr><w:b/></w:rPr><w:t>연간 활동 보고서</w:t>');
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  await load(result.bytes);
  await expect(field("문자 피치")).toHaveAttribute("placeholder","14");
  await expect(field("줄 피치")).toHaveAttribute("placeholder","21.5");
  await expect(field("제본 위치")).toHaveValue("right");
  await expect(field("제본 방식")).toHaveValue("book");
  await expect(align("가운데")).toHaveAttribute("aria-pressed","true");
  await field("편집할 구역").selectOption("1");
  await expect(field("위 여백")).toHaveAttribute("placeholder","72");
  await field("제본 방식").selectOption("top");
  await expect(field("제본 위치")).toBeDisabled();
  await field("제본 여백").fill("20");
  await align("아래").click();
  await expect(align("아래")).toHaveAttribute("aria-pressed","true");
  await align("위").click();
  await expect(align("위")).toHaveAttribute("aria-pressed","true");
  await align("분산").click();
  await page.setViewportSize({width:480,height:740});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const next=await copy();
  expect(next.prefs).toContain('<w:gutterAtTop w:val="1"');
  expect(next.prefs).not.toContain("bookFoldPrinting");
  expect(next.sections[0]).toEqual(result.sections[0]);
  expect(next.sections[1]).toContain('<w:vAlign w:val="both"');
  expect(next.sections[1]).toContain('w:gutter="400"');
  expect(errors).toEqual([]);
});
