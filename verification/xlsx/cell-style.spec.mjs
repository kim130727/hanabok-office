import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-cell-style-cases.mjs";
import {inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-941~950 셀 스타일 적용과 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"cell-style.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"셀 스타일"});
  const scheme=dialog.getByLabel("테마 글꼴");
  const line=dialog.getByLabel("회계 밑줄");
  const merge=dialog.getByRole("checkbox",{name:/중복 스타일/});
  const tint=dialog.getByRole("slider",{name:"색조"});
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  async function show(address) {
    await select(address);
    const control=button("셀 스타일");
    await control.focus();
    await page.keyboard.press("Enter");
    await expect(scheme).toBeFocused();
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
  await scheme.selectOption("major");
  await line.selectOption("singleAccounting");
  await button("위첨자").click();
  await dialog.getByLabel("글꼴 색 자동").check();
  await button("강조 1").click();
  await tint.focus();
  for(let i=0;i<2;i++) await tint.press("PageUp");
  await expect(tint).toHaveValue("40");
  await merge.check();
  await expect(dialog).toContainText("윤곽 · 그림자 유지");
  await capture("cell-style");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("cell-style-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  await show("B1");
  await expect(merge).toBeDisabled();
  await scheme.selectOption("minor");
  await line.selectOption("doubleAccounting");
  await button("아래첨자").click();
  await dialog.getByLabel("글꼴 색 자동").check();
  await button("강조 2").click();
  await tint.focus();
  await tint.press("PageDown");
  for(let i=0;i<5;i++) await tint.press("ArrowLeft");
  await expect(tint).toHaveValue("-25");
  await commit();
  const saved=await download();
  await open(saved);
  await show("B1");
  await expect(dialog).toContainText("Calibri");
  await expect(tint).toHaveValue("-25");
  await button("위첨자").click();
  await button("선택 초기화").click();
  await expect(apply).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(box).toHaveValue("B1");
  const second=await download();
  for (const bytes of [saved,second]) {
    expect(inspectStyle(bytes,"Data","A1")).toMatchObject({scheme:"major",auto:true,script:"superscript",underline:"singleAccounting",colorIndex:4,tint:0.4,outline:true,shadow:true,duplicates:0});
    expect(inspectStyle(bytes,"Data","B1")).toMatchObject({scheme:"minor",auto:true,script:"subscript",underline:"doubleAccounting",colorIndex:5,tint:-0.25,outline:true,shadow:true});
    expect(inspectStyle(bytes,"Archive","A1").font).toBe("Arial");
    expect(strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"])).toContain("SUM(A2:B2)");
  }
  expect(errors).toEqual([]);
});
