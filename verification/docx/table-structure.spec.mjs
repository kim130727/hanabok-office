import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("DOCX-441~450 표 구조 편집과 텍스트 왕복",async({page},info)=>{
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
  parts[body]=strToU8(original.replace('<w:t xml:space="preserve">예배부','<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">예배부'));
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"표 구조 편집"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("구조 사본 저장");
  async function open(){
    await button("표 구조").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function load(bytes,asText=false) {
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:85000});
    await page.locator("input[type=file]").first().setInputFiles({name:"structure.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    if (asText) {
      await expect(page.locator(".layout-run-text").filter({hasText:"예배부"}).first()).toBeVisible({timeout:85000});
      await button("삽입").click();
      await button("표 삽입").click();
      await button("텍스트를 표로 변환").click();
      await expect(pane).toBeVisible();
      return;
    }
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
  const action=value=>field("작업").selectOption(value);
  const output=field("대상 내용");
  await expect(output).toHaveValue("예배부");
  await field("끝 열").selectOption("1");
  await expect(output).toHaveValue("예배부\t주보 편집");
  await button("내용 선택").click();
  expect(await output.evaluate(e=>e.selectionEnd-e.selectionStart===e.value.length)).toBe(true);
  await button("행 전체").click();
  await expect(output).toHaveValue("예배부\t주보 편집\t정상");
  await button("열 전체").click();
  await expect(output).toHaveValue(/구분\t담당/);
  await button("표 전체").click();
  await expect(button("표 전체")).toHaveAttribute("aria-pressed","true");
  await expect(output).toHaveValue(/합계 \(2열 병합\)\t\t완료/);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await button("표 구조 옵션").press("ArrowDown");
  await button("행 복제").click();
  await expect(field("작업")).toHaveValue("rows");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-table-structure";
  await pane.screenshot({path:prefix+".png"});
  const rows=await download();
  expect(rows.xml.match(/예배부/g)).toHaveLength(2);
  expect(rows.xml.match(/<w:tr>/g)).toHaveLength(4);
  expect(rows.xml.match(/<w:b\/>/g).length).toBe(strFromU8(parts[body]).match(/<w:b\/>/g).length+1);
  await open();
  await action("cols");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("가로 병합");
  await field("끝 열").selectOption("1");
  const cols=await download();
  expect(cols.xml.match(/<w:gridCol /g)).toHaveLength(5);
  expect(cols.xml.match(/<w:gridSpan w:val="2"/g)).toHaveLength(2);
  expect(cols.xml.match(/주보 편집/g)).toHaveLength(2);
  await open();
  await action("join");
  await expect(save).toBeDisabled();
  await action("split");
  await field("새 표 시작 행").selectOption("0");
  await expect(save).toBeDisabled();
  await field("새 표 시작 행").selectOption("2");
  const split=await download();
  expect(split.xml).toContain("</w:tbl><w:p/><w:tbl>");
  await load(split.bytes);
  await action("join");
  const joined=await download();
  expect(joined.xml.match(/<w:tbl>[^]*?<\/w:tbl>/)[0]).toBe(strFromU8(parts[body]).match(/<w:tbl>[^]*?<\/w:tbl>/)[0]);
  await load(joined.bytes);
  await action("to");
  await button("세로줄").click();
  const text=await download();
  expect(text.xml).not.toContain("<w:tbl>");
  expect(text.xml).toContain("예배부");
  await load(text.bytes,true);
  await field("구분자").selectOption("pipe");
  async function paragraph(label,s) {
    const option=field(label).locator("option").filter({hasText:s}).first();
    await field(label).selectOption(await option.getAttribute("value"));
  }
  await paragraph("시작 문단","구분|담당");
  await paragraph("끝 문단","합계 (2열 병합)");
  await expect(pane.getByText("3행 × 3열 표로 변환")).toBeVisible();
  await page.setViewportSize({width:480,height:750});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const converted=await download();
  expect(converted.xml.match(/<w:tc>/g)).toHaveLength(9);
  expect(converted.xml).toContain('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">예배부');
  await page.setViewportSize({width:1280,height:850});
  await load(converted.bytes);
  await expect(output).toHaveValue("예배부");
  await page.keyboard.press("Escape");
  parts[body]=strToU8(original.replace("<w:sectPr>",appended+"<w:sectPr>"));
  await load(zipSync(parts));
  await field("본문 표").selectOption("1");
  await action("split");
  await field("새 표 시작 행").selectOption("1");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("세로 병합");
  await action("rows");
  await field("시작 행").selectOption("0");
  await field("끝 행").selectOption("1");
  const merged=await download();
  expect(merged.xml.match(/<w:vMerge w:val="restart"/g)).toHaveLength(2);
  // Use a conditional style to verify that positions, not copied flags, win.
  parts["word/styles.xml"]=strToU8(strFromU8(parts["word/styles.xml"]).replace("</w:styles>",
    '<w:style w:type="table" w:styleId="Bands"><w:name w:val="Bands"/>'+
    '<w:tblStylePr w:type="lastRow"><w:tcPr><w:shd w:val="clear" w:fill="88FFAA"/></w:tcPr></w:tblStylePr></w:style></w:styles>'));
  const styled=original.replace("<w:tblPr>",'<w:tblPr><w:tblStyle w:val="Bands"/>')
    .replace("</w:tblPr>",'<w:tblLook w:val="0640"/></w:tblPr>')
    .replace('<w:tcPr><w:gridSpan w:val="2"/></w:tcPr><w:p>', '<w:tcPr><w:gridSpan w:val="2"/></w:tcPr><w:p w14:paraId="4211AAAA">');
  parts[body]=strToU8(styled);
  await load(zipSync(parts));
  await action("rows");
  await field("시작 행").selectOption("2");
  const result=await download();
  expect(result.xml.match(/w14:paraId="4211AAAA"/g)).toHaveLength(1);
  const trs=result.xml.split("<w:tr>").slice(1);
  expect(trs).toHaveLength(4);
  expect(trs[2]).toContain('w:lastRow="0"');
  expect(trs[3]).toContain('w:lastRow="1"');
  parts[body]=strToU8(original.replace('<w:t xml:space="preserve">구분</w:t></w:r>',
    '<w:t xml:space="preserve">구분</w:t></w:r><w:bookmarkStart w:id="22" w:name="keep"/><w:bookmarkEnd w:id="22"/>'));
  await load(zipSync(parts));
  await action("rows");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("책갈피");
  expect(errors).toEqual([]);
});
