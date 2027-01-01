import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-dimension-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-831~840 행열 크기, 숨김 해제 및 끝 이동",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"dimensions.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
    await page.getByTestId("xlsx-scroll").locator("canvas[data-painted-sheet]").waitFor({timeout:110000});
    await expect(bar).toBeEditable();
  }
  async function select(address) {
    await box.fill(address);
    await box.press("Enter");
    await expect(box).toHaveValue(address);
  }
  async function enter(address,input) {
    await select(address);
    await bar.click();
    await bar.fill(input);
    await bar.press("Enter");
    await expect(box).not.toHaveValue(address);
  }
  async function download() {
    if (!await button("편집본 저장").isVisible()) await button("파일").click();
    const pending=page.waitForEvent("download");
    await button("편집본 저장").click();
    const bytes=await readFile(await (await pending).path());
    expect(inspectOoxmlPackage(bytes,"xlsx").errors).toEqual([]);
    return bytes;
  }
  const capture=async name=>{
    await page.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/xlsx-"+name+".png",animations:"disabled"});
  };
  await open(await sourceBytes());
  await select("A1");
  const options=button("행과 열 옵션");
  const dialog=page.getByRole("dialog");
  const range=dialog.getByRole("textbox");
  const size=dialog.getByRole("spinbutton");
  const apply=button("적용");
  async function command(id) {
    await options.click();
    await page.locator('[data-command="xlsx.'+id+'"]').click();
  }
  async function commit() {
    await apply.click();
    await expect(dialog).toBeHidden({timeout:30000});
    await expect(bar).toBeEditable({timeout:100000});
    await expect(options).toBeEnabled();
  }
  async function set(id,lines,amount) {
    await command(id);
    if (lines) await range.fill(lines);
    if (amount) await size.fill(amount);
    await commit();
  }
  async function drag(axis,index,delta) {
    const row=axis==="row";
    const node=page.getByTestId(row?"xlsx-row-headers":"xlsx-column-headers").locator("[data-"+axis+'="'+index+'"]');
    const rect=await node.boundingBox();
    const handle=page.locator('[data-resize-axis="'+axis+'"][data-resize-index="'+index+'"]');
    const edge=await handle.boundingBox();
    const x=edge.x+edge.width/2, y=edge.y+edge.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(row?x:x+delta,row?y+delta:y,{steps:6});
    await expect(page.getByTestId("xlsx-resize-guide")).toBeVisible();
    await page.mouse.up();
    const dim=row?"height":"width";
    await expect.poll(async()=>(await node.boundingBox())[dim]).toBeGreaterThan(rect[dim]+delta/2);
  }
  await options.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-command="xlsx.831"]')).toBeFocused();
  await capture("dimensions-menu");
  await page.keyboard.press("Escape");
  for (const id of [835,836]) {
    await command(id);
    const slider=dialog.getByRole("slider");
    await slider.focus();
    await slider.press("ArrowRight");
    await expect(size).toHaveValue(id===835?"15.01":"9.01");
    await slider.press("Escape");
    await expect(dialog).toBeHidden();
  }
  await set(831,"3:4");
  await set(832,"C:D");
  await select("C3");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowRight");
  await button("행 높이 설정").click();
  await expect(range).toHaveValue("3:4");
  await size.fill("410");
  await expect(apply).toBeDisabled();
  await size.fill("30");
  await capture("dimensions");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  await capture("dimensions-narrow");
  await page.setViewportSize({width:1440,height:900});
  await commit();
  await set(834,"C:D","20");
  await set(837,null,"18");
  await set(838,null,"15");
  await drag("row",5,28);
  await drag("col",5,49);
  await select("A1");
  await command(839);
  await expect(box).toHaveValue("A1048576");
  await command(840);
  await expect(box).toHaveValue("XFD1048576");
  const first=await download();
  await open(first);
  await enter("A1","11");
  const again=await download();
  let savedSizes;
  for (const [bytes,sum] of [[first,28],[again,38]]) {
    const xml=strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]);
    expect(xml).toContain('defaultRowHeight="18"');
    expect(xml).toContain('defaultColWidth="15"');
    expect(xml).toMatch(/<row\b(?=[^>]* r="3")(?=[^>]* ht="30")[^>]*>/);
    expect(xml).toMatch(/<col\b(?=[^>]* min="3")(?=[^>]* width="20")[^>]*>/);
    const height=Number(xml.match(/<row\b(?=[^>]* r="6")[^>]* ht="([\d.]+)"/)?.[1]);
    const width=Number(xml.match(/<col\b(?=[^>]* min="6")[^>]* width="([\d.]+)"/)?.[1]);
    expect(height).toBeGreaterThan(25);
    expect(width).toBeGreaterThan(18);
    savedSizes??=[height,width];
    expect([height,width]).toEqual(savedSizes);
    expect(xml).toContain("<f>SUM(A1:A7)</f><v>"+sum+"</v>");
  }
  expect(errors).toEqual([]);
});
