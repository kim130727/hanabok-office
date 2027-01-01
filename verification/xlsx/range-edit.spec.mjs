import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-range-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-821~830 셀 입력과 선택 범위 편집, 지우기 및 재열기",async({page},info)=>{
  test.setTimeout(360000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"ranges.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"셀 범위 편집"});
  const value=dialog.getByRole("textbox",{name:"입력값"});
  const addr=dialog.getByRole("textbox",{name:"범위"});
  const mode=dialog.getByRole("combobox");
  const ready=async()=>{
    await expect(dialog).toBeHidden({timeout:75000});
    await expect(bar).toBeEditable({timeout:95000});
  };
  async function edit(address,action) {
    await select(address);
    await page.keyboard.press("Control+Enter");
    await expect(addr).toHaveValue(address);
    await mode.selectOption(action);
    await dialog.getByRole("button",{name:"지우기"}).click();
    await ready();
  }
  await open(await sourceBytes());
  await select("A2");
  await page.keyboard.press("F2");
  const cell=page.getByTestId("xlsx-cell-editor");
  await cell.fill("첫줄다음");
  await cell.press("ArrowLeft");
  await cell.press("ArrowLeft");
  await cell.press("Alt+Enter");
  await expect(value).toHaveValue("첫줄\n다음");
  await expect(value).toBeFocused();
  await value.press("Control+Enter");
  await ready();
  await select("B2");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Control+Enter");
  await expect(addr).toHaveValue("B2:C3");
  await value.fill("12");
  await capture("range");
  await page.setViewportSize({width:360,height:760});
  await expect(button("적용")).toBeInViewport({ratio:1});
  await capture("range-narrow");
  await addr.fill("B2,C3");
  await expect(dialog.getByRole("alert")).toContainText("불연속");
  await expect(button("적용")).toBeDisabled();
  await addr.fill("B2:C3");
  await value.press("Control+Enter");
  await ready();
  await page.setViewportSize({width:1440,height:900});
  await select("B2");
  await page.keyboard.press("Control+Enter");
  await mode.selectOption("row");
  await page.keyboard.press("Escape");
  await ready();
  await edit("D4","row");
  await edit("F5","column");
  await edit("D1","format");
  await edit("D1","note");
  await edit("D1","link");
  const first=await download();
  await open(first);
  await enter("H1","검증");
  for (const bytes of [first,await download()]) {
    const zip=unzipSync(bytes);
    const sheet=strFromU8(zip["xl/worksheets/sheet1.xml"]);
    const notes=strFromU8(zip["xl/comments1.xml"]);
    expect(notes).not.toContain('ref="D1"');
    expect(notes).toContain('ref="E1"');
    expect(sheet).not.toContain('<hyperlink ref="D1"');
    expect(sheet).toContain('<hyperlink ref="E1"');
    expect(sheet).toContain("첫줄\n다음");
    expect(sheet).toContain("<f>SUM(B2:C3)</f><v>48</v>");
    expect(sheet).toContain("<f>D4+F5</f><v>0</v>");
    expect(sheet).not.toMatch(/<c r="(Z4|F100)"[^>]*><v>/);
  }
  expect(errors).toEqual([]);
});
