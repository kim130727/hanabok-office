import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-shift-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-841~850 셀 삽입, 삭제, 복제 및 머리글 이동",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"shifts.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const options=button("셀 삽입과 삭제 옵션");
  const dialog=page.getByRole("dialog");
  const fields=dialog.getByRole("textbox");
  const range=fields.first();
  async function command(id) {
    await options.click();
    await page.locator('[data-command="xlsx.'+id+'"]').click();
    await expect(dialog).toBeVisible();
  }
  async function commit(remove=false) {
    await dialog.getByRole("button",{name:remove?"삭제":"적용",exact:true}).click();
    await expect(dialog).toBeHidden({timeout:40000});
    await expect(bar).toBeEditable({timeout:100000});
    await expect(options).toBeEnabled();
  }
  async function change(id,lines) {
    await command(id);
    await range.fill(lines);
    await commit(id===843 || id===844);
  }
  async function drag(axis,from,to) {
    const group=page.getByTestId(axis==="row"?"xlsx-row-headers":"xlsx-column-headers");
    const point=async index=>{
      const rect=await group.locator("[data-"+axis+'="'+index+'"]').boundingBox();
      return [rect.x+rect.width/2,rect.y+rect.height/2];
    };
    await page.keyboard.down("Shift");
    await page.mouse.move(...await point(from));
    await page.mouse.down();
    await page.mouse.move(...await point(to),{steps:6});
    await page.mouse.up();
    await page.keyboard.up("Shift");
    await expect(range).toHaveValue(axis==="row"?"3":"C");
    await expect(fields.nth(1)).toHaveValue(axis==="row"?"4":"D");
    await commit();
  }
  await options.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-command="xlsx.841"]')).toBeFocused();
  await capture("shifts-menu");
  await page.keyboard.press("Escape");
  await select("B2");
  await page.keyboard.press("Shift+ArrowDown");
  await button("셀 삽입").click();
  await expect(range).toHaveValue("B2:B3");
  await range.fill("B2,D3");
  await expect(button("적용")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await change(841,"B2");
  await select("C2");
  await expect(bar).toHaveValue("22");
  await change(843,"B2");
  await change(842,"C2");
  await change(844,"C2");
  await change(845,"2");
  await change(846,"B");
  await drag("row",2,3);
  await drag("col",2,3);
  await command(849);
  await range.fill("4:5");
  await capture("shifts");
  await page.setViewportSize({width:360,height:760});
  await expect(button("적용")).toBeInViewport({ratio:1});
  await capture("shifts-narrow");
  await page.setViewportSize({width:1440,height:900});
  await commit();
  await change(850,"D:E");
  const first=await download();
  await open(first);
  await enter("A1","111");
  const again=await download();
  for (const [bytes,sum] of [[first,197],[again,297]]) {
    const parts=unzipSync(bytes);
    const xml=strFromU8(parts["xl/worksheets/sheet1.xml"]);
    expect(xml).toContain("<f>SUM(A1:A7)</f><v>"+sum+"</v>");
    expect(xml).toContain("<f>C2+$A$1</f><v>"+(sum-163)+"</v>");
    expect(xml).toMatch(/<c r="F2"[^>]*><v>22<\/v>/);
    expect(xml).toMatch(/<c r="A6"[^>]*><v>21<\/v>/);
    expect(xml).toMatch(/<row\b(?=[^>]* r="5")(?=[^>]* hidden="1")/);
    expect(strFromU8(parts["xl/worksheets/sheet2.xml"])).toContain("<f>Data!C2</f><v>23</v>");
  }
  expect(errors).toEqual([]);
});
