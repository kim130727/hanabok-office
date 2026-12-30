import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

async function setup(page) {
  const ctx=await pictureFixture(page,"부동 도형","도형 사본 저장");
  const {parts,body,pane,save,button,load}=ctx;
  async function open(bytes) {
    if (bytes) {
      await load(bytes);
      await button("삽입").click();
    }
    await button("부동 도형").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function download() {
    const event=page.waitForEvent("download");
    await save.click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes),xml=strFromU8(files[body]);
    for (const k of ["word/media/wrap.png","word/styles.xml","word/settings.xml","word/_rels/document.xml.rels","[Content_Types].xml"])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k]))).toBe(true);
    const pictures=s=>s.match(/<wp:inline[^]*?<\/wp:inline>/g);
    expect(pictures(xml)).toEqual(pictures(strFromU8(parts[body])));
    return {bytes,files,xml};
  }
  return {...ctx,open,download};
}

test("DOCX-501~506 부동 도형 여섯 종류와 위치 및 크기",async({page})=>{
  const {parts,field,open,pane,save,button,download,errors}=await setup(page);
  await open(zipSync(parts));
  await button("직선").click();
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  const cases=[["직선","line"],["둥근 사각형","roundRect"],["삼각형","triangle"],["마름모","diamond"],
    ["말풍선","wedgeRoundRectCallout"],["블록 화살표","rightArrow"]];
  for (const [name,prst] of cases) {
    await open();
    await expect(button("둥근 사각형")).toHaveAttribute("aria-pressed","true");
    await button(name).click();
    await field("기준 문단").selectOption("0");
    await field("가로 위치").fill("-2.25");
    await field("세로 위치").fill("18");
    if (prst==="line") {
      await field("직선 기울기 반전").check();
      await expect(field("도형 안 텍스트")).toHaveCount(0);
    } else {
      await field("높이").fill("0");
      await expect(save).toBeDisabled();
      await field("높이").fill("72");
    }
    const {xml}=await download();
    expect(xml).toContain('prst="'+prst+'"');
    expect(xml).toContain('<wp:positionH relativeFrom="column"><wp:posOffset>-28575</wp:posOffset>');
    expect(xml).toContain('<wp:positionV relativeFrom="paragraph"><wp:posOffset>228600</wp:posOffset>');
    expect(xml).toContain('<wp:extent cx="1828800" cy="914400"/>');
    expect(xml).toContain('<wp:wrapSquare wrapText="bothSides"/>');
    expect(xml.indexOf("<wp:anchor")).toBeLessThan(xml.indexOf("두 번째 풍경"));
    if (prst==="line") expect(xml).toContain('flipV="1"');
  }
  expect(errors).toEqual([]);
});

test("DOCX-507 자유형 경로의 점 편집, 열린 선과 닫힌 도형",async({page},info)=>{
  const {parts,field,open,pane,save,button,download,errors}=await setup(page);
  await open(zipSync(parts));
  await button("자유형").click();
  await button("+ 점 추가").click();
  await field("점 x").fill("110");
  await expect(save).toBeDisabled();
  await button("점 삭제").click();
  await field("경로점").selectOption("1");
  const box=await pane.locator("circle").nth(1).boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+20,y+10,{steps:3});
  await page.mouse.up();
  expect(Number(await field("점 x").inputValue())).toBeGreaterThan(35);
  await field("점 x").fill("42");
  await field("점 y").fill("10");
  await pane.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/docx-floating-shape.png"});
  const closed=await download();
  expect(closed.xml).toContain('<a:lnTo><a:pt x="42" y="10"/></a:lnTo>');
  expect(closed.xml).toContain("<a:close/>");
  await open();
  await button("자유형").press("Enter");
  await field("경로 닫기").uncheck();
  const line=await download();
  expect(line.xml).toContain('<a:path w="100" h="100" fill="none" stroke="1">');
  expect(line.xml).not.toContain("<a:close/>");
  expect(errors).toEqual([]);
});

test("DOCX-508~510 연결된 텍스트 상자 본문과 순서, 수직 정렬·여백 및 재열기",async({page},info)=>{
  const {parts,body,field,open,pane,save,button,download,errors}=await setup(page);
  await open(zipSync(parts));
  await button("말풍선").click();
  await field("도형 안 텍스트").fill("첫 줄 & <보존>\n두 번째 줄");
  await button("위쪽").click();
  await field("왼쪽 여백").fill("144");
  await expect(save).toBeDisabled();
  await field("왼쪽 여백").fill("6");
  const {xml,files}=await download();
  expect(xml).toContain("첫 줄 &amp; &lt;보존&gt;");
  expect(xml).toContain('anchor="t" lIns="76200"');
  const drawing=xml.match(/<w:drawing><wp:anchor[^]*?<\/wp:anchor><\/w:drawing>/)[0];
  const head=drawing.replace("<wps:txbx>",'<wps:txbx id="19">');
  const next=drawing.replace(/<wps:txbx>[^]*?<\/wps:txbx>/,'<wps:linkedTxbx id="19" seq="1"/>')
    .replace(/<wp:docPr id="\d+" name="[^"]+"/,'<wp:docPr id="99" name="다음 상자"');
  const chain=xml.replace(drawing,head+next);
  const linked=zipSync({...files,[body]:strToU8(chain)});
  await open(linked);
  await expect(field("편집 대상").locator("option")).toHaveCount(3);
  await field("편집 대상").selectOption("1");
  await expect(pane).toContainText("연결 19 · 순서 1");
  await expect(save).toBeDisabled();
  await button("아래쪽").click();
  for (const [key,value] of [["왼쪽","8"],["오른쪽","4"],["위쪽","2.25"],["아래쪽","5"]])
    await field(key+" 여백").fill(value);
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  const positions=await pane.locator('input[aria-label$="여백"]').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));
  expect(positions[0]).toBe(positions[1]);
  expect(positions[2]).toBe(positions[3]);
  expect(positions[2]).toBeGreaterThan(positions[0]);
  await pane.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/docx-floating-shape-narrow.png"});
  const edited=await download();
  expect(edited.xml).toContain(head);
  expect(edited.xml).toContain('<wps:linkedTxbx id="19" seq="1"/>');
  expect(edited.xml).toContain('anchor="b" lIns="101600" rIns="50800" tIns="28575" bIns="63500"');
  await page.setViewportSize({width:1280,height:850});
  await open(edited.bytes);
  await field("편집 대상").selectOption("1");
  await expect(button("아래쪽")).toHaveAttribute("aria-pressed","true");
  await expect(field("위쪽 여백")).toHaveValue("2.25");
  await button("가운데").click();
  const center=await download();
  expect(center.xml).toContain('anchor="ctr" lIns="101600"');
  expect(center.xml).toContain(head);
  await open(linked);
  await button("마름모").click();
  const withShape=await download();
  expect(withShape.xml).toContain(head+next);
  const locked=chain.replace(next,next.replace('locked="0"','locked="1"'));
  await open(zipSync({...files,[body]:strToU8(locked)}));
  await field("편집 대상").selectOption("1");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("잠긴");
  expect(withShape.xml).toContain('prst="diamond"');
  expect(errors).toEqual([]);
});
