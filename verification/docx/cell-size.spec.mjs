import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("DOCX-401~410 혼합 셀 폭과 병합 표 크기 보존",async({page},info)=>{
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
  const pane=page.getByRole("dialog",{name:"표 셀 크기"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("표 사본 저장");
  async function open(){
    await button("셀 크기").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function load(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:85000});
    await page.locator("input[type=file]").first().setInputFiles({name:"sizes.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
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
    for (const key of ["word/footnotes.xml","word/styles.xml","word/settings.xml"])
      expect(Buffer.from(result[key]).equals(Buffer.from(parts[key]))).toBe(true);
    return {bytes,xml:strFromU8(result[body])};
  }
  await load(zipSync(parts));
  await expect(field("본문 표")).toHaveValue("0");
  await expect(field("대상 행")).toHaveValue("1");
  await expect(button("1열 예배부")).toHaveAttribute("aria-pressed","true");
  await field("셀 폭 방식").selectOption("pct");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(save).toBeDisabled();
  await field("셀 폭 방식").selectOption("pct");
  await field("셀 폭").fill("100.02");
  await expect(save).toBeDisabled();
  await field("셀 폭").fill("33.34");
  await button("2열 주보 편집").click();
  await field("셀 폭 방식").selectOption("dxa");
  await field("셀 폭").fill("400");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("2행");
  await field("폭 초과 처리").selectOption("autofit");
  await expect(save).toBeEnabled();
  await field("셀 폭").fill("123.45");
  await button("3열 정상").click();
  await field("셀 폭 방식").selectOption("auto");
  await field("행 높이 방식").selectOption("atLeast");
  await field("행 높이").fill("23.5");
  await field("기본 셀 간격").fill("2");
  await field("들여쓰기").fill("9");
  await field("대상 행").selectOption("0");
  await field("행 높이 방식").selectOption("auto");
  await field("대상 행").selectOption("2");
  await expect(button("1~2열 합계 (2열 병합)")).toHaveAttribute("aria-pressed","true");
  await field("셀 폭 방식").selectOption("pct");
  await field("셀 폭").fill("60");
  await field("행 높이 방식").selectOption("exact");
  await field("행 높이").fill("28");
  await field("대상 행").selectOption("1");
  await expect(field("셀 폭")).toHaveValue("33.34");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-cell-size";
  await pane.screenshot({path:prefix+".png"});
  const {bytes,xml}=await download();
  expect(xml).toContain(appended);
  expect(xml).toContain(original.match(/<w:tblGrid>.*?<\/w:tblGrid>/)[0]);
  expect(xml.match(/<w:t(?: [^>]*)?>[^]*?<\/w:t>/g)).toEqual(strFromU8(parts[body]).match(/<w:t(?: [^>]*)?>[^]*?<\/w:t>/g));
  for(const pair of ['pct" w:w="1667','dxa" w:w="2469','auto" w:w="0']) expect(xml).toContain('<w:tcW w:type="'+pair+'"/>');
  expect(xml).toContain('<w:tcW w:type="pct" w:w="3000"/><w:gridSpan w:val="2"/>');
  for(const pair of ['auto" w:val="0','atLeast" w:val="470','exact" w:val="560'])
    expect(xml).toContain('<w:trHeight w:hRule="'+pair+'"/>');
  expect(xml).toContain('<w:tblCellSpacing w:type="dxa" w:w="40"/><w:tblInd w:type="dxa" w:w="180"/>');
  expect(xml).toContain('<w:tblLayout w:type="autofit"/>');
  await load(bytes);
  await expect(button("1열 예배부")).toContainText("33.34%");
  await expect(field("행 높이 방식").locator("option:checked")).toContainText("23.5pt");
  await field("대상 행").selectOption("2");
  await expect(field("셀 폭")).toHaveAttribute("placeholder","60");
  await expect(pane.getByText("셀 폭 (%)",{exact:true})).toBeVisible();
  await expect(field("폭 초과 처리").locator("option:checked")).toContainText("원본 자동 맞춤");
  await page.setViewportSize({width:480,height:750});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  await field("본문 표").selectOption("1");
  await field("셀 폭 방식").selectOption("dxa");
  await field("셀 폭").fill("90");
  await field("대상 행").selectOption("1");
  await expect(field("셀 폭")).toHaveValue("90");
  await field("폭 초과 처리").selectOption("fixed");
  const moved=(await download()).xml;
  expect(moved.match(/<w:tcW w:type="dxa" w:w="1800"\/><w:vMerge/g)).toHaveLength(2);
  expect(moved).toContain('<w:tblLayout w:type="fixed"/>');
  expect(moved).toContain(xml.match(/<w:tbl>[^]*?<\/w:tbl>/)[0]);
  expect(errors).toEqual([]);
});
