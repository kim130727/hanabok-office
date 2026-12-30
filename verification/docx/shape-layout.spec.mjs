import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

async function setup(page) {
  const ctx=await pictureFixture(page,"도형 선택 창","배열 사본 저장");
  const {parts,body,pane,save,button,load}=ctx;
  async function open(bytes) {
    if (bytes) {
      await load(bytes);
      await button("삽입").click();
    }
    await button("도형 배열").press("ArrowDown");
    await button("선택 창").press("Enter");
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
  const shapes=[["별",0,0,48,48,"star5"],["화살표",24,16,84,36,"rightArrow"],["상자",80,28,50,44,"rect"]];
  const runs=shapes.map(([name,x,y,w,h,kind],i)=>{
    const size='cx="'+w*12700+'" cy="'+h*12700+'"';
    const ns="http://schemas.microsoft.com/office/word/2010/wordprocessingShape";
    return '<w:r><w:drawing><wp:anchor simplePos="0" relativeHeight="100" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1">'+
      '<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>'+x*12700+'</wp:posOffset></wp:positionH>'+
      '<wp:positionV relativeFrom="paragraph"><wp:posOffset>'+y*12700+'</wp:posOffset></wp:positionV>'+
      '<wp:extent '+size+'/><wp:wrapSquare wrapText="bothSides"/><wp:docPr id="'+(11+i)+'" name="'+name+'"/>'+
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="'+ns+'">'+
      '<wps:wsp xmlns:wps="'+ns+'"><wps:cNvSpPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext '+size+'/></a:xfrm>'+
      '<a:prstGeom prst="'+kind+'"><a:avLst/></a:prstGeom></wps:spPr><wps:bodyPr/></wps:wsp>'+
      '</a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>';
  });
  function fixture(nodes=runs.join("")) {
    return zipSync({...parts,[body]:strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body><w:p>"+nodes+"</w:p>"))});
  }
  return {...ctx,open,download,fixture,runs};
}

test("DOCX-511~513,520 선택 창 키보드 탐색과 그룹 사본 재열기 및 해제",async({page},info)=>{
  const {pane,field,open,save,button,download,fixture,errors}=await setup(page);
  await open(fixture());
  await expect(save).toBeDisabled();
  await expect(field("상자")).toBeFocused();
  await page.keyboard.press("End");
  await expect(field("별")).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowUp");
  await expect(field("화살표")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(field("별")).toBeChecked();
  await expect(field("화살표")).toBeChecked();
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-shape-layout";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  await button("그룹화").click();
  await expect(pane.getByRole("checkbox",{name:/그룹/})).toBeChecked();
  const grouped=await download();
  expect(grouped.xml).toContain("<wpg:wgp");
  expect(grouped.xml).toContain('<a:chExt cx="1371600" cy="660400"');
  expect(grouped.xml).toContain('<a:off x="304800" y="203200"');
  expect(grouped.xml.match(/<wps:cNvPr /g)).toHaveLength(2);
  await page.setViewportSize({width:1280,height:850});
  await open(grouped.bytes);
  await pane.getByRole("checkbox",{name:/그룹/}).check();
  await button("그룹 해제").click();
  await expect(field("별")).toBeChecked();
  await expect(field("화살표")).toBeChecked();
  const restored=await download();
  expect(restored.xml).not.toContain("<wpg:wgp");
  expect(restored.xml).not.toContain("<wps:cNvPr");
  expect(restored.xml).toContain('<wp:docPr id="12" name="화살표"');
  expect(restored.xml).toContain('<wp:posOffset>304800</wp:posOffset>');
  expect(restored.xml).toContain('<wp:posOffset>203200</wp:posOffset>');
  expect(restored.xml).toContain('<wp:extent cx="1066800" cy="457200"');
  expect(errors).toEqual([]);
});

test("DOCX-514~519 순서 변경과 가로·세로 정렬 사본 검증",async({page})=>{
  const {pane,field,open,save,button,download,fixture,errors}=await setup(page);
  await open(fixture());
  const order=()=>pane.getByRole("checkbox").evaluateAll(nodes=>nodes.map(n=>n.getAttribute("aria-label")));
  await field("별").check();
  for(const [label,expected] of [["앞으로 한 단계","상자 별 화살표"],["뒤로 한 단계","상자 화살표 별"],
    ["맨 앞으로","별 상자 화살표"],["맨 뒤로","상자 화살표 별"],["맨 앞으로","별 상자 화살표"]]) {
    await button(label).click();
    expect(await order()).toEqual(expected.split(" "));
  }
  await field("상자").check();
  await button("오른쪽 정렬").click();
  await button("아래쪽 정렬").click();
  const {bytes,xml}=await download();
  expect(xml).toContain('<wp:posOffset>1041400</wp:posOffset>');
  expect(xml).toContain('<wp:posOffset>304800</wp:posOffset>');
  expect(xml.match(/relativeHeight="\d+"/g)).toEqual(['relativeHeight="102"','relativeHeight="100"','relativeHeight="101"']);
  await open(bytes);
  expect(await order()).toEqual(["별","상자","화살표"]);
  await field("상자").check();
  await button("맨 앞으로").click();
  await button("초기화").click();
  expect(await order()).toEqual(["별","상자","화살표"]);
  await expect(save).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("DOCX-511~520 잠금 및 다른 기준 문단 보호",async({page})=>{
  const {pane,field,open,save,button,fixture,runs,errors}=await setup(page);
  await open(fixture(runs[0]+runs[1].replace('locked="0"','locked="1"')+"</w:p><w:p>"+runs[2]));
  await expect(field("화살표")).toBeDisabled();
  await field("별").check();
  await field("상자").check();
  await button("그룹화").click();
  await expect(pane.getByRole("alert")).toContainText("기준 문단");
  await button("맨 뒤로").click();
  await expect(pane.getByRole("alert")).toContainText("잠긴");
  await expect(save).toBeDisabled();
  await open(fixture(runs[0]+runs[1].replace('<wp:wrapSquare wrapText="bothSides"/>','<wp:wrapNone/>')));
  await field("별").check();
  await field("화살표").check();
  await button("그룹화").click();
  await expect(pane.getByRole("alert")).toContainText("감싸기");
  await expect(save).toBeDisabled();
  expect(errors).toEqual([]);
});
