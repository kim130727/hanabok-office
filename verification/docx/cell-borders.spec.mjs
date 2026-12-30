import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("DOCX-421~430 셀 테두리와 대각선 및 인접 셀 충돌",async({page},info)=>{
  test.setTimeout(280000);
  page.setDefaultTimeout(30000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml";
  const original=strFromU8(parts[body]);
  const appended='<w:tbl><w:tblPr><w:tblW w:w="4500" w:type="dxa"/></w:tblPr><w:tblGrid><w:gridCol w:w="2100"/><w:gridCol w:w="2400"/></w:tblGrid>'+
    '<w:tr><w:tc><w:tcPr><w:vMerge w:val="restart"/></w:tcPr><w:p><w:r><w:t>세로 병합</w:t></w:r></w:p></w:tc><w:tc><w:p/></w:tc></w:tr>'+
    '<w:tr><w:tc><w:tcPr><w:vMerge/></w:tcPr><w:p/></w:tc><w:tc><w:p/></w:tc></w:tr></w:tbl>';
  parts[body]=strToU8(original.replace("<w:sectPr>",appended+"<w:sectPr>"));
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"셀 테두리"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("테두리 사본 저장");
  async function open(){
    await button("셀 테두리").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function load(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:85000});
    await page.locator("input[type=file]").first().setInputFiles({name:"borders.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    const cell=page.locator(".layout-run-text").filter({hasText:"예배부"}).first();
    await expect(cell).toBeVisible({timeout:85000});
    await expect(button("표")).toHaveCount(0);
    await cell.scrollIntoViewIfNeeded();
    const box=await cell.boundingBox();
    await page.mouse.click(box.x+4,box.y+box.height/2);
    await button("표").click();
    await open();
  }
  async function download() {
    const event=page.waitForEvent("download",{timeout:40000});
    await save.click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const result=unzipSync(bytes);
    for (const key of ["word/footnotes.xml","word/styles.xml","word/settings.xml","word/theme/theme1.xml"])
      expect(Buffer.from(result[key]).equals(Buffer.from(parts[key]))).toBe(true);
    return {bytes,xml:strFromU8(result[body])};
  }
  await load(zipSync(parts));
  await expect(field("행")).toHaveValue("1");
  await expect(field("셀")).toHaveValue("0");
  await field("선 종류").selectOption("double");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await button("테두리 옵션").press("ArrowDown");
  await button("오른쪽 테두리").click();
  await expect(button("오른쪽")).toHaveAttribute("aria-pressed","true");
  await expect(save).toBeDisabled();
  await field("선 종류").selectOption("double");
  await field("굵기").fill("0.3");
  await expect(save).toBeDisabled();
  await field("굵기").fill("1.5");
  await field("선 색").selectOption("accent1");
  const sync=pane.getByRole("checkbox");
  await sync.check();
  await button("아래쪽").click();
  await field("선 종류").selectOption("dotted");
  await expect(pane.getByRole("alert")).toContainText("병합");
  await expect(save).toBeDisabled();
  await sync.uncheck();
  await expect(pane.getByText(/표시 예상 · 실선/)).toBeVisible();
  await button("변경 초기화").click();
  for (const [name,style] of [["위쪽","double"],["왼쪽","nil"],["대각선 ↘","dotted"],["대각선 ↗","dashed"],["오른쪽","double"]]) {
    await button(name).click();
    await field("선 종류").selectOption(style);
    if (style!=="nil") await field("선 색").selectOption("accent1");
  }
  await field("굵기").fill("1.5");
  await sync.check();
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-cell-borders";
  await pane.screenshot({path:prefix+".png"});
  const {bytes,xml}=await download();
  expect(xml).toContain(appended);
  expect(xml.match(/<w:t(?: [^>]*)?>[^]*?<\/w:t>/g)).toEqual(strFromU8(parts[body]).match(/<w:t(?: [^>]*)?>[^]*?<\/w:t>/g));
  expect(xml.match(/<w:tcBorders>/g)).toHaveLength(3);
  expect(xml).toContain('<w:left w:val="nil"/>');
  expect(xml.match(/w:themeColor="accent1"/g)).toHaveLength(6);
  expect(xml.match(/w:color="4472C4"/g)).toHaveLength(6);
  expect(xml).toContain('<w:tl2br w:val="dotted"');
  expect(xml).toContain('<w:tr2bl w:val="dashed"');
  expect(xml).toContain('<w:left w:val="double" w:sz="12"');
  await load(bytes);
  await expect(field("선 색")).toHaveValue("accent1");
  await button("오른쪽").click();
  await expect(field("굵기")).toHaveValue("1.5");
  await button("아래쪽").click();
  await field("선 종류").selectOption("dotted");
  await page.setViewportSize({width:480,height:750});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const result=(await download()).xml;
  expect(result).toContain('<w:bottom w:val="dotted"');
  expect(result.match(/w:themeColor="accent1"/g)).toHaveLength(6);
  expect(errors).toEqual([]);
});
