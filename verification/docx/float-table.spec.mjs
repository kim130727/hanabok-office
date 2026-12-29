import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("DOCX-411~420 부동 표 배치와 인라인 복원",async({page},info)=>{
  test.setTimeout(280000);
  page.setDefaultTimeout(30000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml";
  const original=strFromU8(parts[body]);
  const p=v=>'<w:p><w:r><w:t>'+v+'</w:t></w:r></w:p>';
  const target=p("배치 기준 문단");
  const guard='<w:p><w:bookmarkStart w:id="95" w:name="keep"/><w:r><w:t>책갈피 경계</w:t></w:r><w:bookmarkEnd w:id="95"/></w:p>';
  const appended='<w:tbl><w:tblPr><w:tblW w:w="4500" w:type="dxa"/></w:tblPr><w:tblGrid><w:gridCol w:w="2100"/><w:gridCol w:w="2400"/></w:tblGrid>'+
    '<w:tr><w:tc><w:tcPr><w:vMerge w:val="restart"/></w:tcPr><w:p><w:r><w:t>세로 병합</w:t></w:r></w:p></w:tc><w:tc><w:p/></w:tc></w:tr>'+
    '<w:tr><w:tc><w:tcPr><w:vMerge/></w:tcPr><w:p/></w:tc><w:tc><w:p/></w:tc></w:tr></w:tbl>';
  const input=original.replace("<w:sectPr>",appended+"<w:sectPr>")
    .replace("<w:tbl>",p("보호할 앞 문단")+guard+target+p("표 앞 문단")+"<w:tbl>")
    .replace('<w:tblW w:type="pct" w:w="5000"/>','<w:tblW w:type="pct" w:w="2050"/>')
    .replaceAll('<w:gridCol w:w="3009"/>','<w:gridCol w:w="1233"/>');
  parts[body]=strToU8(input);
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"표 배치"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("표 배치 사본 저장");
  async function open(){
    await button("표 배치").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function load(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:85000});
    await page.locator("input[type=file]").first().setInputFiles({name:"floating.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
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
  await expect(field("본문 배치")).toHaveValue("inline");
  await field("본문 배치").selectOption("float");
  await field("가로 위치").fill("17");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(field("본문 배치")).toHaveValue("inline");
  await expect(save).toBeDisabled();
  await field("본문 배치").selectOption("float");
  await expect(field("앵커 문단").locator("option").filter({hasText:"보호할 앞 문단"})).toHaveCount(0);
  await field("가로 기준").selectOption("page");
  await field("세로 기준").selectOption("margin");
  await field("가로 위치").fill("620");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("용지");
  await field("가로 위치").fill("122.05");
  await field("세로 위치").fill("24");
  await field("위 간격").fill("-1");
  await expect(save).toBeDisabled();
  await field("위 간격").fill("6");
  await field("아래 간격").fill("3");
  await field("왼쪽 간격").fill("5");
  await field("오른쪽 간격").fill("12");
  await expect(field("다른 부동 표와 겹침 방지")).toBeChecked();
  const option=field("앵커 문단").locator("option").filter({hasText:"배치 기준 문단"});
  await field("앵커 문단").selectOption(await option.getAttribute("value"));
  await expect(pane.getByRole("img",{name:"표와 본문 배치 예시"})).toBeVisible();
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-float-table";
  await pane.screenshot({path:prefix+".png"});
  const {bytes,xml}=await download();
  const floating=xml.match(/<w:tbl>[^]*?<\/w:tbl>/)[0];
  const position=floating.match(/<w:tblpPr [^>]*\/>/)[0];
  for (const attr of ['horzAnchor="page"','vertAnchor="margin"','tblpX="2442"','tblpY="481"',
    'topFromText="120"','bottomFromText="60"','leftFromText="100"','rightFromText="240"'])
    expect(position).toContain("w:"+attr);
  expect(xml).toContain(position+'<w:tblOverlap w:val="never"/><w:tblW');
  expect(xml).toContain(guard+floating+target);
  expect(xml).toContain(appended);
  const oldTable=input.match(/<w:tbl>[^]*?<\/w:tbl>/)[0];
  expect(floating.replace(position,"").replace('<w:tblOverlap w:val="never"/>',"")).toEqual(oldTable);
  await load(bytes);
  await expect(field("본문 배치")).toHaveValue("float");
  await expect(field("가로 위치")).toHaveValue("122.05");
  await expect(field("세로 위치")).toHaveValue("24");
  await expect(field("오른쪽 간격")).toHaveValue("12");
  await field("가로 기준").selectOption("margin");
  await field("가로 정렬").selectOption("right");
  await field("세로 기준").selectOption("text");
  await field("세로 위치").fill("0");
  await field("다른 부동 표와 겹침 방지").uncheck();
  await page.setViewportSize({width:480,height:800});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const relative=await download();
  expect(relative.xml).toContain('w:tblpXSpec="right"');
  expect(relative.xml).not.toContain("w:tblpX=");
  expect(relative.xml).toContain('w:tblpY="1"');
  expect(relative.xml).toContain('w:vertAnchor="text"');
  expect(relative.xml).toContain('<w:tblOverlap w:val="overlap"/>');
  await page.setViewportSize({width:1440,height:900});
  await load(relative.bytes);
  await expect(field("가로 정렬")).toHaveValue("right");
  await expect(field("세로 위치")).toHaveValue("0");
  await field("본문 배치").selectOption("inline");
  const restored=await download();
  expect(restored.xml).not.toContain("w:tblpPr");
  expect(restored.xml).not.toContain("w:tblOverlap");
  expect(restored.xml).toContain(guard+oldTable+target);
  expect(restored.xml).toContain(appended);
  expect(errors).toEqual([]);
});
