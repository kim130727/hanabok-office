import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-auto-fill-cases.mjs";
import {inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-1001~1010 자동 채우기 적용과 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"auto-fill.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"자동 채우기"});
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  const source=dialog.getByRole("textbox",{name:"원본 범위"});
  const end=dialog.getByRole("textbox",{name:"끝 셀"});
  const mode=dialog.getByRole("combobox",{name:"채우기 방식"});
  async function show(address,label) {
    await select(address);
    await button("채우기 옵션").press("ArrowDown");
    await expect(button("값만 복사")).toBeFocused();
    await button(label).press("Enter");
    await expect(mode).toBeFocused();
    await expect(source).toHaveValue(address);
  }
  async function commit() {
    const old=await bar.elementHandle();
    await apply.click();
    await expect(dialog).toBeHidden({timeout:55000});
    await old.waitForElementState("hidden",{timeout:50000});
    await expect(bar).toBeEditable({timeout:90000});
  }
  await open(await sourceBytes());
  await show("H1","증가율 계열");
  await expect(mode).toHaveValue("growth");
  await end.fill("I3");
  await expect(dialog.getByRole("alert")).toContainText("같은 행");
  await expect(apply).toBeDisabled();
  await end.fill("H3");
  await dialog.getByRole("spinbutton").fill("10");
  await expect(dialog).toContainText("채울 범위 H2:H3 · 2셀");
  await capture("auto-fill");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("auto-fill-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  await show("D1","사용자 목록");
  await end.fill("D4");
  await expect(apply).toBeDisabled();
  await dialog.getByRole("textbox",{name:/목록 항목/}).fill("준비, 검토, 완료");
  await commit();
  await show("J1","중간값 보간");
  await end.fill("J5");
  await expect(dialog).toContainText("채울 범위 J2:J4 · 3셀");
  await commit();
  await select("C1");
  await button("자동 채우기").press("Enter");
  await expect(mode).toHaveValue("extend");
  await end.fill("C3");
  await commit();
  const saved=await download();
  await open(saved);
  await show("I1","날짜 근무일");
  await end.fill("I3");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const second=await download();
  for (const bytes of [saved,second]) {
    expect(inspectStyle(bytes,"Data","C2").formatCode).toBe("0.000");
    const sheet=strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]);
    expect(sheet).toContain("<f>B2+$B$1</f><v>19</v>");
    expect(sheet).toContain("<f>SUM(H1:H3)</f><v>331</v>");
    expect(sheet).toMatch(/<c [^>]*r="J3"[^>]*><v>20<\/v>/);
    expect(sheet).toContain("<t>완료</t>");
    expect(sheet).not.toContain("45299.5");
  }
  expect(errors).toEqual([]);
});
