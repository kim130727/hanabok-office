import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";

test("DOCX-291~300 스크립트별 글꼴과 복합 문자 서식",async ({page},info)=>{
  test.setTimeout(200000);
  page.setDefaultTimeout(20000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const button=name=>page.getByRole("button",{name,exact:true});
  const dialog=page.getByRole("dialog",{name:"스크립트별 글꼴"});
  const field=name=>dialog.getByLabel(name,{exact:true});
  const open=async()=>{
    await button("글꼴 목록").click();
    await button("스크립트별 글꼴").click();
    await expect(dialog).toBeVisible();
  };
  async function focus(buffer){
    await page.goto("/");
    await page.locator("input[type=file]").first().setInputFiles(buffer);
    const line=page.locator(".layout-run-text").filter({hasText:"본 문서는"}).first();
    await expect(line).toBeVisible({timeout:75000});
    await expect.poll(async()=>{
      const box=await line.boundingBox();
      if(!box) return false;
      await page.mouse.click(box.x+2,box.y+box.height/2);
      return page.evaluate(()=>document.activeElement?.tagName==="TEXTAREA");
    }).toBe(true);
    await page.keyboard.press("Home");
  }
  await focus("fixtures/docx/korean-official-doc.docx");
  await open();
  await expect(dialog).toContainText("커서의 서식 구간");
  await field("동아시아 방식").selectOption("major");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>document.activeElement?.tagName)).toBe("TEXTAREA");
  await page.keyboard.press("Home");
  for(let i=0;i<5;i++) await page.keyboard.press("Shift+ArrowRight");
  await open();
  await expect(dialog).toContainText("선택한 글자");
  await expect(field("동아시아 방식")).toHaveValue("keep");
  await field("영문·숫자 방식").selectOption("direct");
  await field("영문·숫자 글꼴").fill("Arial");
  await field("확장 라틴 방식").selectOption("major");
  await field("동아시아 방식").selectOption("direct");
  await field("동아시아 글꼴").fill("김정철명조");
  await field("복합 문자 방식").selectOption("minor");
  await field("크기 (pt)").fill("13.5");
  await field("굵게").selectOption("1");
  await field("기울임").selectOption("0");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-script-fonts";
  await dialog.screenshot({path:prefix+".png"});
  await page.setViewportSize({width:480,height:740});
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await dialog.screenshot({path:prefix+"-narrow.png"});
  const download=page.waitForEvent("download");
  await button("글꼴 적용 사본 저장").click();
  const bytes=await readFile(await (await download).path());
  const xml=strFromU8(unzipSync(bytes)["word/document.xml"]);
  const runs=xml.match(/<w:r\b[^>]*>[^]*?<\/w:r>/g);
  const run=runs.find(r=>r.includes(">본 문서는</w:t>"));
  for(const prop of ['w:ascii="Arial"','w:hAnsiTheme="majorHAnsi"','w:eastAsia="KimjungchulMyungjo"',
    'w:cstheme="minorBidi"','<w:szCs w:val="27"','<w:bCs w:val="1"','<w:iCs w:val="0"']) expect(run).toContain(prop);
  expect(run).not.toMatch(/w:(cs|hAnsi|eastAsiaTheme|asciiTheme)=/);
  expect(runs.find(r=>r.includes(" DOCX 글꼴"))).toContain('w:eastAsia="KimjungchulGothic"');
  await page.setViewportSize({width:1440,height:900});
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  await focus({name:"fonts.docx",mimeType:"application/octet-stream",buffer:bytes});
  await open();
  await expect(dialog).toContainText("KimjungchulMyungjo");
  await expect(dialog).toContainText("Arial");
  await expect(field("크기 (pt)")).toHaveAttribute("placeholder","13.5pt");
  await expect(field("굵게").locator("option:checked")).toHaveText("유지 (설정)");
  await expect(field("기울임").locator("option:checked")).toHaveText("유지 (해제)");
  // Reapply at the caret. Swap theme/direct slots and keep complex-script size.
  await field("영문·숫자 방식").selectOption("minor");
  await field("확장 라틴 방식").selectOption("direct");
  await field("확장 라틴 글꼴").fill("Georgia");
  await field("동아시아 방식").selectOption("major");
  await field("복합 문자 방식").selectOption("direct");
  await field("복합 문자 글꼴").fill("Times New Roman");
  const again=page.waitForEvent("download");
  await button("글꼴 적용 사본 저장").click();
  const second=unzipSync(await readFile(await (await again).path()));
  const saved=strFromU8(second["word/document.xml"]).match(/<w:r\b[^>]*>[^]*?<\/w:r>/g)
    .find(r=>r.includes(">본 문서는</w:t>"));
  for(const prop of ['w:asciiTheme="minorAscii"','w:hAnsi="Georgia"','w:eastAsiaTheme="majorEastAsia"',
    'w:cs="Times New Roman"','<w:szCs w:val="27"']) expect(saved).toContain(prop);
  expect(saved).not.toMatch(/w:(ascii|eastAsia|hAnsiTheme|cstheme)=/);
  expect(errors).toEqual([]);
});
