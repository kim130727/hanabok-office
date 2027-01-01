import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes,main,alternate} from "../office-oracle/xlsx-borders-cases.mjs";
import {inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-951~960 테두리 상세 적용과 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"borders.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"테두리 상세"});
  const theme=dialog.getByLabel("테마 선 색");
  const angle=dialog.getByRole("spinbutton");
  const vertical=dialog.getByLabel("세로 정렬");
  const stacked=dialog.getByLabel("세로 쓰기");
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  const pick=name=>dialog.getByRole("button",{name,exact:true});
  async function show(address) {
    await select(address);
    await button("테두리").press("ArrowDown");
    await expect(button("테두리 상세")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(pick("이중")).toBeFocused();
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
  await dialog.getByLabel("RGB 선 색").fill("#125640");
  await pick("왼쪽").click();
  await pick("가늘게").click();
  await pick("↘ 하향").click();
  await theme.selectOption("4");
  await pick("굵게").click();
  await pick("위쪽").click();
  await pick("자동").click();
  await pick("가늘게").click();
  await pick("오른쪽").click();
  await pick("점선").click();
  await pick("아래쪽").click();
  await angle.fill("-45");
  await vertical.selectOption("center");
  await capture("borders");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("borders-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  await show("C1");
  await theme.selectOption("5");
  await pick("굵게").click();
  await pick("↗ 상향").click();
  await stacked.check();
  await expect(angle).toBeDisabled();
  await vertical.selectOption("top");
  await commit();
  const saved=await download();
  await open(saved);
  await show("C1");
  await expect(stacked).toBeChecked();
  await expect(pick("↗ 상향")).toHaveAttribute("aria-pressed","true");
  await pick("선 없음").click();
  await pick("선택 초기화").click();
  await expect(apply).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(box).toHaveValue("C1");
  const second=await download();
  for (const bytes of [saved,second]) {
    expect(inspectStyle(bytes,"Data","A1")).toMatchObject(main);
    expect(inspectStyle(bytes,"Data","C1")).toMatchObject(alternate);
    expect(inspectStyle(bytes,"Archive","A1").edges).toEqual({});
    expect(strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"])).toContain("SUM(A2:B2)");
  }
  expect(errors).toEqual([]);
});
