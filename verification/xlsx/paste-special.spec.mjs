import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-paste-special-cases.mjs";
import {inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-991~1000 선택 붙여넣기 적용과 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"paste-special.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
    await page.getByTestId("xlsx-scroll").locator("canvas[data-painted-sheet]").waitFor({timeout:110000});
    await expect(bar).toBeEditable();
  }
  async function select(address) {
    await box.fill(address);
    await box.press("Enter");
    await expect(box).toHaveValue(address);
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
  await page.addInitScript(()=>{
    let data="";
    Object.defineProperty(navigator,"clipboard",{value:{
      writeText:async value=>{data=value},readText:async()=>data,write:async()=>{},read:async()=>[]
    },configurable:true});
  });
  const dialog=page.getByRole("dialog",{name:"선택 붙여넣기"});
  const pick=name=>dialog.getByRole("button",{name,exact:true});
  const apply=pick("적용");
  const source=dialog.getByRole("textbox",{name:"원본 범위"});
  const dest=dialog.getByRole("textbox",{name:"붙여넣을 위치"});
  async function show(address) {
    await select(address);
    await page.keyboard.press("Control+Alt+v");
    await expect(source).toBeFocused();
    await expect(source).toHaveValue(address);
    await expect(dest).toHaveValue("");
  }
  async function commit() {
    const old=await bar.elementHandle();
    await apply.click();
    await expect(dialog).toBeHidden({timeout:55000});
    await old.waitForElementState("hidden",{timeout:50000});
    await expect(bar).toBeEditable({timeout:90000});
  }
  await open(await sourceBytes());
  await select("A1");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Control+c");
  await select("D1");
  await button("붙여넣기 옵션").press("ArrowDown");
  await expect(button("선택 붙여넣기")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(source).toBeFocused();
  await expect(source).toHaveValue("A1:A2");
  await expect(dest).toHaveValue("D1");
  await dest.fill("D1:D3");
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(apply).toBeDisabled();
  await dest.fill("D1");
  await pick("더하기").press("Enter");
  await expect(pick("더하기")).toHaveAttribute("aria-pressed","true");
  await expect(dialog).toContainText("A1:A2 → D1:D2 · 2셀");
  await capture("paste-special");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("paste-special-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  for(const [from,to,label] of [["B3","D4","수식과 숫자 형식"],["B6","D6","메모만"],["B7","D7","유효성 검사만"]]) {
    await show(from);
    await dest.fill(to);
    await pick(label).click();
    await commit();
  }
  const saved=await download();
  await open(saved);
  await show("D4");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const second=await download();
  for (const bytes of [saved,second]) {
    expect(inspectStyle(bytes,"Data","D4").formatCode).toBe('0.00" kg"');
    const parts=unzipSync(bytes);
    const sheet=strFromU8(parts["xl/worksheets/sheet1.xml"]);
    expect(sheet).toMatch(/<c [^>]*r="D1"[^>]*><v>24<\/v>/);
    expect(sheet).toMatch(/<c [^>]*r="D2"[^>]*><v>9<\/v>/);
    expect(sheet).toContain("<f>C4+$A4+D$1+$A$1</f><v>45</v>");
    expect(sheet).toContain('sqref="D7"');
    expect(sheet).toContain("<formula1>C7</formula1>");
    expect(strFromU8(parts["xl/comments1.xml"])).toContain('ref="D6"');
  }
  expect(errors).toEqual([]);
});
