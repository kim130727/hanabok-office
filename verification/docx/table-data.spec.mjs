import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("DOCX-451~460 표 데이터 정렬과 수식 및 셀 서식",async({page},info)=>{
  test.setTimeout(280000);
  page.setDefaultTimeout(30000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml";
  const original=strFromU8(parts[body]);
  const format='<w:tcBorders><w:top w:val="double" w:sz="12"/></w:tcBorders><w:shd w:val="clear" w:fill="CCEEDD"/><w:vAlign w:val="center"/>';
  const tc=(s,style="")=>'<w:tc><w:tcPr><w:tcW w:type="dxa" w:w="3009"/>'+style+'</w:tcPr><w:p>'+
    (s?'<w:r><w:t>'+s+'</w:t></w:r>':'')+'</w:p></w:tc>';
  const row=(a,b,c,style="")=>'<w:tr>'+tc(a,style)+tc(b)+tc(c)+'</w:tr>';
  const head=row("부서","금액","날짜").replace("<w:tr>","<w:tr><w:trPr><w:tblHeader/></w:trPr>");
  const first=row("예배부","100","2025-01-05",format);
  const second=row("기획부","9","2025-02-02");
  const third=row("교육부","9","2024-12-01");
  const last=row("계산","","").replaceAll("<w:p></w:p>","<w:p/>");
  const merged='<w:tr>'+tc("비고",'<w:gridSpan w:val="2"/>')+tc("끝")+'</w:tr>';
  const input=original.replace(/<w:tr>[^]*?<\/w:tbl>/,head+first+second+third+last+merged+"</w:tbl>");
  parts[body]=strToU8(input);
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"표 데이터"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("데이터 사본 저장");
  async function open(){
    await button("표 데이터").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function load(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:85000});
    await page.locator("input[type=file]").first().setInputFiles({name:"data.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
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
  const action=k=>field("작업").selectOption(k);
  await expect(pane.getByRole("checkbox",{name:"머리글 제외"})).toBeChecked();
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("6행");
  await field("끝 행").selectOption("3");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(field("끝 행")).toHaveValue("5");
  await field("끝 행").selectOption("3");
  await field("기준 열 1").selectOption("1");
  await field("유형 1").selectOption("number");
  await button("+ 기준 추가").click();
  await field("기준 열 2").selectOption("2");
  await field("유형 2").selectOption("date");
  await expect(pane.getByText(/4행 → 2행/)).toBeVisible();
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-table-data";
  await pane.screenshot({path:prefix+".png"});
  const sorted=await download();
  expect(sorted.xml).toContain(head+third+second+first+last+merged);
  await load(sorted.bytes);
  await action("SUM");
  await expect(save).toBeDisabled();
  await button("B5").click();
  await expect(pane.getByText(/SUM.*118/)).toBeVisible();
  await field("계산 범위").fill("B2:B5");
  await expect(pane.getByRole("alert")).toContainText("순환");
  await field("계산 범위").fill("B2:B4");
  const sum=await download();
  expect(sum.xml).toContain('<w:fldSimple w:instr=" =SUM(B2:B4) "><w:r><w:t>118</w:t>');
  await load(sum.bytes);
  await action("AVERAGE");
  await field("대상 셀").fill("C5");
  await field("계산 범위").fill("B2:B4");
  await expect(pane.getByText(/AVERAGE.*39.33/)).toBeVisible();
  await page.setViewportSize({width:480,height:750});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const avg=await download();
  expect(avg.xml).toContain("=AVERAGE(B2:B4)");
  await page.setViewportSize({width:1280,height:850});
  const modified=unzipSync(avg.bytes);
  modified[body]=strToU8(avg.xml.replace(">100</w:t>",">12</w:t>"));
  await load(zipSync(modified));
  await action("recalc");
  await expect(pane.getByText(/SUM.*30/)).toBeVisible();
  const result=await download();
  expect(result.xml).toContain('=SUM(B2:B4) "><w:r><w:t>30</w:t>');
  expect(result.xml).toContain('=AVERAGE(B2:B4) "><w:r><w:t>10</w:t>');
  await open();
  await action("style");
  await field("원본 셀").fill("A4");
  await button("A2").click();
  await expect(pane.getByText(/테두리 · 배경 · 세로 정렬/)).toBeVisible();
  const styled=await download();
  expect(styled.xml).toContain(tc("교육부",format));
  expect(styled.xml).toContain(first.replace(">100<",">12<"));
  expect(styled.xml).toBe(strFromU8(modified[body]).replace(tc("교육부"),tc("교육부",format)));
  expect(styled.xml).toContain(merged);
  // Word can expand a simple field into separate begin/code/result runs.
  const complex='<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> =SUM(B2:B4) </w:instrText></w:r>'+
    '<w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>999</w:t></w:r>'+
    '<w:r><w:fldChar w:fldCharType="end"/></w:r>';
  modified[body]=strToU8(result.xml.replace(/<w:fldSimple [^]*?<\/w:fldSimple>/,complex)
    .replace('<w:fldSimple w:instr=" =AVERAGE(B2:B4) "', '<w:fldSimple w:fldLock="1" w:instr=" =AVERAGE(B2:B4) "'));
  await load(zipSync(modified));
  await action("recalc");
  await expect(pane.getByText("1개 수식 계산")).toBeVisible();
  const updated=await download();
  expect(updated.xml).toContain(complex.replace(">999<",">30<"));
  expect(updated.xml).toContain('w:fldLock="1"');
  expect(errors).toEqual([]);
});
