import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("DOCX-431~440 조건부 표 스타일과 밴드 크기 재열기",async({page},info)=>{
  test.setTimeout(280000);
  page.setDefaultTimeout(30000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml";
  const styles="word/styles.xml";
  const original=strFromU8(parts[body]).replace("<w:tblPr>",'<w:tblPr><w:tblStyle w:val="TableNormal"/>')
    .replace("<w:tc>",'<w:tc><w:tcPr><w:shd w:val="clear" w:fill="FFFACD"/></w:tcPr>');
  const appended='<w:tbl><w:tblPr><w:tblStyle w:val="TableNormal"/><w:tblW w:w="4500" w:type="dxa"/></w:tblPr><w:tblGrid><w:gridCol w:w="2100"/><w:gridCol w:w="2400"/></w:tblGrid>'+
    '<w:tr><w:tc><w:tcPr><w:vMerge w:val="restart"/></w:tcPr><w:p><w:r><w:t>세로 병합</w:t></w:r></w:p></w:tc><w:tc><w:p/></w:tc></w:tr>'+
    '<w:tr><w:tc><w:tcPr><w:vMerge/></w:tcPr><w:p/></w:tc><w:tc><w:p/></w:tc></w:tr></w:tbl>';
  parts[body]=strToU8(original.replace("<w:sectPr>",appended+"<w:sectPr>"));
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"조건부 표 스타일"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("스타일 사본 저장");
  async function open(){
    await button("표 스타일").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function load(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:85000});
    await page.locator("input[type=file]").first().setInputFiles({name:"design.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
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
    for (const key of ["word/footnotes.xml","word/settings.xml","word/theme/theme1.xml"])
      expect(Buffer.from(result[key]).equals(Buffer.from(parts[key]))).toBe(true);
    return {bytes,xml:strFromU8(result[body]),stylesXml:strFromU8(result[styles])};
  }
  await load(zipSync(parts));
  const box=name=>pane.getByRole("checkbox",{name,exact:true});
  const preview=pane.getByRole("table",{name:"표 스타일 미리보기"});
  await expect(field("본문 표")).toHaveValue("0");
  await expect(save).toBeDisabled();
  await button("숲").press("Enter");
  await expect(button("숲")).toHaveAttribute("aria-pressed","true");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(save).toBeDisabled();
  await button("바다").click();
  await expect(box("왼쪽 위")).toBeChecked();
  await expect(preview.getByText("구분")).toHaveCSS("background-color","rgb(255, 250, 205)");
  await expect(preview.getByText("완료")).toHaveAttribute("title","오른쪽 아래");
  await expect(preview.getByText("주보 편집")).toHaveAttribute("title","홀수 열");
  await field("열 밴드").fill("0");
  await expect(preview.getByText("주보 편집")).toHaveAttribute("title","홀수 행");
  await field("열 밴드").fill("3");
  await field("행 밴드").fill("4");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("0~3");
  await field("행 밴드").fill("2");
  await field("마지막 열 색").fill("#11aa77");
  await expect(button("바다")).toHaveAttribute("aria-pressed","false");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-table-style";
  await pane.screenshot({path:prefix+".png"});
  const {bytes,xml,stylesXml}=await download();
  expect(xml).toContain(appended);
  expect(xml).toContain('<w:tblStyle w:val="HanabokTable1"/>');
  expect(xml).toContain('<w:tblLook w:val="01E0"');
  expect(xml).toContain('<w:tblStyleRowBandSize w:val="2"/>');
  expect(xml).toContain('<w:tblStyleColBandSize w:val="3"/>');
  expect(xml).toContain('<w:cnfStyle w:val="010100000001"');
  expect(xml).toContain('<w:shd w:val="clear" w:fill="FFFACD"/>');
  expect(xml.match(/<w:t(?: [^>]*)?>[^]*?<\/w:t>/g)).toEqual(strFromU8(parts[body]).match(/<w:t(?: [^>]*)?>[^]*?<\/w:t>/g));
  expect(stylesXml).toContain(strFromU8(parts[styles]).match(/<w:style w:type="table"[^]*?<\/w:style>/)[0]);
  const added=stylesXml.split('w:styleId="HanabokTable1"')[1];
  expect(added).toContain('w:fill="11AA77"');
  for(const k of ["firstRow","lastRow","firstCol","lastCol","nwCell","seCell","band1Horz","band2Horz","band1Vert","band2Vert"])
    expect(added).toContain('<w:tblStylePr w:type="'+k+'">');
  await load(bytes);
  await expect(field("마지막 열 색")).toHaveValue("#11aa77");
  await expect(field("행 밴드")).toHaveValue("2");
  await expect(field("열 밴드")).toHaveValue("3");
  await expect(save).toBeDisabled();
  await box("짝수 열").uncheck();
  await field("열 밴드").fill("0");
  await page.setViewportSize({width:480,height:750});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const second=await download();
  expect(second.xml).toContain('w:noVBand="1"');
  expect(second.xml).toContain(appended);
  expect(second.stylesXml.split('w:styleId="HanabokTable2"')[1]).not.toContain('w:type="band2Vert"');
  // A locked style is never reused as an editable template. A corner may
  // activate the adjacent column, but not its previously disabled RGB fill.
  parts[styles]=strToU8(strFromU8(parts[styles]).replace("</w:styles>",
    '<w:style w:type="table" w:styleId="Locked"><w:name w:val="Locked"/><w:locked/></w:style>'+
    '<w:style w:type="table" w:styleId="Custom"><w:name w:val="Custom"/>'+
    '<w:tblStylePr w:type="firstCol"><w:tcPr><w:shd w:val="clear" w:fill="332211"/></w:tcPr></w:tblStylePr></w:style></w:styles>'));
  parts[body]=strToU8(strFromU8(parts[body]).replace('w:val="TableNormal"','w:val="Locked"')
    .replace('w:val="TableNormal"','w:val="Custom"').replace('w:w="4500" w:type="dxa"/>','w:w="4500" w:type="dxa"/><w:tblLook w:val="0600"/>'));
  await page.setViewportSize({width:1280,height:850});
  await load(zipSync(parts));
  await expect(pane.getByRole("alert")).toContainText("잠긴");
  await expect(save).toBeDisabled();
  await field("본문 표").selectOption("1");
  await box("왼쪽 위").check();
  await expect(box("첫 열")).not.toBeChecked();
  const corner=await download();
  expect(corner.stylesXml.split('w:styleId="HanabokTable1"')[1]).not.toContain("332211");
  expect(corner.xml).toContain('<w:vMerge w:val="restart"/>');
  expect(errors).toEqual([]);
});
