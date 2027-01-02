import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-number-format-cases.mjs";
import {inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-971~980 숫자 형식 세부 적용과 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"number-format.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"숫자 형식 세부"});
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  const pick=name=>dialog.getByRole("button",{name,exact:true});
  async function show(address) {
    await select(address);
    await button("숫자 형식").press("ArrowDown");
    await expect(button("숫자 형식 세부")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(pick("음수 괄호")).toBeFocused();
    await expect(dialog).toContainText("Data · "+address);
  }
  async function commit() {
    const old=await bar.elementHandle();
    await apply.click();
    await expect(dialog).toBeHidden({timeout:55000});
    await old.waitForElementState("hidden",{timeout:50000});
    await expect(bar).toBeEditable({timeout:90000});
  }
  await open(await sourceBytes());
  await show("A1");
  await expect(apply).toBeDisabled();
  await page.keyboard.press("Space");
  await expect(dialog).toContainText("(1,234.50)");
  await commit();
  await show("A4");
  await pick("텍스트 접두사").click();
  await dialog.getByRole("textbox").fill('bad"');
  await expect(dialog.getByRole("alert")).toContainText("접두사");
  await expect(apply).toBeDisabled();
  await dialog.getByRole("textbox").fill("ID & < ");
  await expect(dialog).toContainText("ID & < ABC");
  await commit();
  await show("A8");
  await pick("조건부 숫자").click();
  await dialog.getByRole("spinbutton").fill("150");
  await expect(dialog).toContainText("[Blue][>=150]");
  await capture("number-format");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("number-format-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  await show("A9");
  await pick("로캘 날짜").click();
  await dialog.getByRole("combobox").selectOption("en-US");
  await expect(dialog).toContainText("January 1, 2024");
  await commit();
  await show("A10");
  await pick("경과 시간").click();
  await expect(dialog).toContainText("36:00:00");
  await commit();
  const saved=await download();
  await open(saved);
  await show("A8");
  await expect(dialog).toContainText("[Blue][>=150]");
  await pick("유효 숫자").click();
  await dialog.getByRole("spinbutton").fill("4");
  await expect(dialog).toContainText("1.235E+04");
  await pick("선택 초기화").click();
  await expect(apply).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const second=await download();
  for (const bytes of [saved,second]) {
    const code=address=>inspectStyle(bytes,"Data",address).formatCode;
    expect(code("A1")).toContain("(#,##0.00)");
    expect(code("A4")).toContain('"ID & < "@');
    expect(code("A8")).toContain("[Blue][>=150]");
    expect(code("A9")).toContain("[$-409]");
    expect(code("A10")).toBe("[h]:mm:ss");
    expect(inspectStyle(bytes,"Archive","A1").formatCode).toBe('0.00" kg"');
    const sheet=strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]);
    expect(sheet).toContain("B1*2");
    expect(sheet).toContain("<v>45292</v>");
  }
  expect(errors).toEqual([]);
});
