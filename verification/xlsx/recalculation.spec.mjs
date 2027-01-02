import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-recalculation-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-901~910 재계산 설정과 시트 의존성",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"recalculation.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"계산 옵션"});
  const scope=dialog.getByLabel("계산 범위");
  const mode=dialog.getByLabel("계산 방식");
  const iterate=dialog.getByRole("checkbox");
  const count=dialog.getByLabel("최대 반복 횟수");
  const delta=dialog.getByLabel("변화 한도");
  const apply=button("계산 적용");
  async function settings() {
    if (!await button("계산 옵션").isVisible()) await page.getByText("수식",{exact:true}).first().click();
    const control=page.locator('[data-command="xlsx.901"]').first();
    await control.focus();
    await page.keyboard.press("Enter");
    await expect(scope).toBeFocused();
  }
  async function commit() {
    await apply.click();
    await expect(dialog).toBeHidden({timeout:60000});
    await expect(bar).toBeEditable({timeout:95000});
  }
  await open(await sourceBytes());
  await select("A1");
  await settings();
  await expect(mode).toHaveValue("auto");
  await expect(iterate).not.toBeChecked();
  await scope.selectOption("sheet");
  await expect(mode).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await settings();
  await scope.selectOption("rebuild");
  await mode.selectOption("autoNoTable");
  await iterate.check();
  await count.fill("0");
  await expect(apply).toBeDisabled();
  await page.setViewportSize({width:360,height:760});
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(apply).toBeInViewport({ratio:1});
  await capture("recalculation-narrow");
  await page.setViewportSize({width:1440,height:900});
  await count.fill("1");
  await delta.fill("0.000001");
  await apply.click();
  await expect(dialog.getByRole("alert")).toContainText("수렴",{timeout:50000});
  await count.fill("100");
  await capture("recalculation");
  await commit();
  await settings();
  await expect(mode).toHaveValue("autoNoTable");
  await expect(iterate).toBeChecked();
  await expect(delta).toHaveValue("0.000001");
  await scope.selectOption("sheet");
  await commit();
  const first=await download();
  await open(first);
  await enter("A1","20");
  await select("E1");
  await expect(bar).toHaveValue("=C1+D1");
  const second=await download();
  for (const [i,bytes] of [first,second].entries()) {
    const x=i?20:10,parts=unzipSync(bytes);
    const wb=strFromU8(parts["xl/workbook.xml"]);
    expect(wb).toContain('calcMode="autoNoTable"');
    expect(wb).toContain('iterate="1"');
    const data=strFromU8(parts["xl/worksheets/sheet1.xml"]);
    const summary=strFromU8(parts["xl/worksheets/sheet2.xml"]);
    expect(data).toContain("<f>C1+D1</f><v>"+(8*x+1)+"</v>");
    expect(data).toContain("<f>J127+1</f><v>"+(x+128)+"</v>");
    expect(summary).toContain("<f>Inputs!E1+Inputs!J128</f><v>"+(9*x+129)+"</v>");
    expect(Number(data.split("<f>(H1+A1)/2</f><v>")[1]?.split("</v>")[0])).toBeCloseTo(x,5);
  }
  expect(errors).toEqual([]);
});
