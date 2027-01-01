import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes,center,distributed} from "../office-oracle/xlsx-alignment-cases.mjs";
import {mergeInfo} from "../../src/adapters/office/xlsxMerge.js";
import {inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-961~970 맞춤과 병합 적용과 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"alignment.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"맞춤과 병합"});
  const action=dialog.getByRole("combobox",{name:"작업"});
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  const pick=name=>dialog.getByRole("button",{name,exact:true});
  async function show(address,right=0,down=0) {
    if (address) await select(address);
    for(let i=0;i<right;i++) await page.keyboard.press("Shift+ArrowRight");
    for(let i=0;i<down;i++) await page.keyboard.press("Shift+ArrowDown");
    await button("맞춤과 병합").press("Enter");
    await expect(action).toBeFocused();
  }
  async function commit() {
    const old=await bar.elementHandle();
    await apply.click();
    await expect(dialog).toBeHidden({timeout:55000});
    await old.waitForElementState("hidden",{timeout:50000});
    await expect(bar).toBeEditable({timeout:90000});
  }
  await open(await sourceBytes());
  await show("A2",1);
  await action.selectOption("merge");
  await expect(dialog.getByRole("alert")).toContainText("데이터 손실");
  await expect(apply).toBeDisabled();
  await page.keyboard.press("Escape");
  await show("A1",2);
  await expect(dialog).toContainText("A1:C1");
  await pick("선택 영역 가운데").click();
  await commit();
  await show("B2");
  await pick("분산 맞춤").click();
  await dialog.getByLabel("세로 맞춤").selectOption("distributed");
  await dialog.getByLabel("읽기 방향").selectOption("2");
  await capture("alignment");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("alignment-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  await show("G5",1,1);
  await action.selectOption("merge");
  await expect(dialog).toContainText("G5:H6");
  await commit();
  await show("G5");
  await expect(dialog).toContainText("병합 영역 · G5:H6");
  await pick("전체 선택").click();
  await expect(dialog).toBeHidden();
  await show();
  await expect(dialog).toContainText("Data · G5:H6");
  await action.selectOption("copy");
  await dialog.getByRole("textbox").fill("K5");
  await commit();
  await show("A1");
  await action.selectOption("row");
  await dialog.getByRole("textbox").fill("6");
  await commit();
  const saved=await download();
  await open(saved);
  await show("B2");
  await expect(pick("분산 맞춤")).toHaveAttribute("aria-pressed","true");
  await pick("양쪽 맞춤").click();
  await pick("선택 초기화").click();
  await expect(apply).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const second=await download();
  for (const bytes of [saved,second]) {
    expect(inspectStyle(bytes,"Data","C1")).toMatchObject(center);
    expect(inspectStyle(bytes,"Data","B2")).toMatchObject(distributed);
    expect(mergeInfo(bytes,"Data","G5").merged).toBe("G5:H7");
    expect(mergeInfo(bytes,"Data","K5").merged).toBe("K5:L7");
    expect(strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"])).toContain("SUM(H8:H9)");
  }
  expect(errors).toEqual([]);
});
