import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

test("DOCX-371~380 구역과 문단 줄 번호",async({page},info)=>{
  test.setTimeout(230000);
  page.setDefaultTimeout(26000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml";
  const p=t=>'<w:p><w:r><w:t>'+t+'</w:t></w:r></w:p>';
  const start=p("검토용 문서")+p("숨기는 문단")+p("세 번째 문단")+p("줄바꿈 확인 ".repeat(28));
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+start));
  const button=name=>page.getByRole("button",{name,exact:true});
  async function load(bytes){
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:75000});
    await page.locator("input[type=file]").first().setInputFiles({name:"lines.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    await expect(page.locator(".layout-run-text").filter({hasText:"검토용 문서"}).first()).toBeVisible({timeout:75000});
    await page.getByText("레이아웃",{exact:true}).first().click();
  }
  await load(zipSync(parts));
  const pane=page.getByRole("dialog",{name:"줄 번호 설정"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("줄 번호 사본 저장");
  async function open() {
    await button("줄 번호 설정").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function download(button) {
    const event=page.waitForEvent("download",{timeout:35000});
    await button.click();
    return readFile(await (await event).path());
  }
  const numbers=para=>pane.locator('[data-paragraph="'+para+'"] [data-line-number]');
  await open();
  await field("번호 매기기").selectOption("newPage");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(field("번호 매기기")).toHaveValue("off");
  await field("번호 매기기").selectOption("continuous");
  await field("시작 번호").fill("3");
  await field("본문과 번호 거리").fill("12");
  await field("표시 간격").fill("101");
  await expect(save).toBeDisabled();
  await field("표시 간격").fill("2");
  await expect(numbers(0)).toHaveText("");
  await expect(numbers(1)).toHaveText("4");
  await field("표시 간격").fill("1");
  await pane.locator('[data-paragraph="1"]').click();
  await field("선택한 문단 줄 번호 숨기기").check();
  await expect(numbers(1)).toHaveText("");
  await expect(numbers(2)).toHaveText("4");
  await expect(numbers(3).first()).toHaveText("5");
  expect(await numbers(3).count()).toBeGreaterThan(1);
  await expect(pane.getByText("예배부",{exact:true})).toHaveCount(0);
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-line-numbers";
  await pane.screenshot({path:prefix+".png"});
  const pdf=button("인쇄용 PDF");
  await expect(pdf).toBeEnabled({timeout:3000});
  const bytes=await download(pdf);
  const {PDFDocument,decodePDFRawStream}=await import("pdf-lib");
  const printed=await PDFDocument.load(bytes);
  expect(printed.getPageCount()).toBe(await field("미리보기 페이지").locator("option").count());
  expect(printed.getPageCount()).toBeGreaterThanOrEqual(2);
  const contents=printed.getPage(0).node.Contents();
  const instructions=contents.asArray().map(ref=>
    Buffer.from(decodePDFRawStream(printed.context.lookup(ref)).decode()).toString("latin1")).join("\n");
  const labels=[...instructions.matchAll(/<([0-9A-F]+)> Tj/g)].map(m=>Buffer.from(m[1],"hex").toString());
  expect(labels.slice(0,3)).toEqual(["3","4","5"]);
  const copy=await download(save);
  const result=unzipSync(copy);
  const xml=strFromU8(result[body]);
  const settings=xml.match(/<w:lnNumType [^>]*\/>/g);
  expect(settings).toHaveLength(1);
  for(const attr of ['w:start="2"','w:restart="continuous"','w:countBy="1"','w:distance="240"'])
    expect(settings[0]).toContain(attr);
  expect(xml).toContain('<w:suppressLineNumbers w:val="1"/></w:pPr><w:r><w:t>숨기는 문단');
  expect(xml).toContain(p("검토용 문서"));
  expect(xml.match(/<w:tbl>[^]*?<\/w:tbl>/)[0]).toEqual(strFromU8(parts[body]).match(/<w:tbl>[^]*?<\/w:tbl>/)[0]);
  for(const part of ["word/footnotes.xml","word/endnotes.xml","word/styles.xml"])
    expect(Buffer.from(result[part]).equals(Buffer.from(parts[part]))).toBe(true);
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  await load(copy);
  await open();
  await expect(field("시작 번호")).toHaveValue("3");
  await expect(field("본문과 번호 거리")).toHaveValue("12");
  await field("대상 문단").selectOption("1");
  await expect(field("선택한 문단 줄 번호 숨기기")).toBeChecked();
  await field("선택한 문단 줄 번호 숨기기").uncheck();
  await field("번호 매기기").selectOption("newPage");
  await field("미리보기 페이지").selectOption("1");
  await expect(pane.locator("[data-line-number]").first()).toHaveText("3");
  await expect(field("대상 문단").locator("option:checked")).toContainText("쪽 나누기");
  await page.setViewportSize({width:480,height:740});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const restored=strFromU8(unzipSync(await download(save))[body]);
  expect(restored).not.toContain("suppressLineNumbers");
  expect(restored).toContain('w:restart="newPage"');
  await page.setViewportSize({width:1440,height:900});
  const section='<w:p><w:pPr><w:sectPr><w:lnNumType w:countBy="5" w:restart="continuous"/></w:sectPr></w:pPr><w:r><w:t>검토용 문서</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace(p("검토용 문서"),section));
  await load(zipSync(parts));
  await open();
  await field("적용 범위").selectOption("1");
  await field("번호 매기기").selectOption("newSection");
  await field("시작 번호").fill("11");
  const split=strFromU8(unzipSync(await download(save))[body]);
  expect(split).toContain(section);
  expect(split).toContain('w:restart="newSection"');
  expect(split).toContain('w:start="10"');
  expect(errors).toEqual([]);
});
