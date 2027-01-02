import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-recalculation-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-911~920 계산 진행, 취소, Worker 재시도",async({page},info)=>{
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
  const apply=button("계산 적용");
  async function settings() {
    if (!await button("계산 옵션").isVisible()) await page.getByText("수식",{exact:true}).first().click();
    const control=page.locator('[data-command="xlsx.901"]').first();
    await control.focus();
    await page.keyboard.press("Enter");
    await expect(scope).toBeFocused();
  }
  // Hold real messages for deterministic screenshots and cancellation. Fail
  // one startup, then allow the replacement worker to complete normally.
  await page.addInitScript(()=>{
    window.calculationStarts=0;
    window.Worker=class extends Worker {
      constructor(url,opts) {
        super(url,opts);
        if (opts?.name!=="hanabok-calculation") return;
        const attempt=++window.calculationStarts;
        this.addEventListener("message",event=>{
          if (attempt<=2 && event.data?.update?.label!=="계산값 반영") event.stopImmediatePropagation();
        });
        if (attempt===3) queueMicrotask(()=>this.dispatchEvent(new ErrorEvent("error",{cancelable:true})));
      }
    };
  });
  await open(await sourceBytes(false));
  await select("A1");
  await settings();
  await mode.selectOption("autoNoTable");
  const stop=button("계산 중지");
  const progress=dialog.getByRole("progressbar");
  for (const narrow of [false,true]) {
    await page.setViewportSize(narrow?{width:360,height:760}:{width:1440,height:900});
    await apply.click();
    await expect(progress).toHaveAttribute("value","2",{timeout:70000});
    await expect(stop).toBeFocused();
    await expect(stop).toBeInViewport({ratio:1});
    await expect(scope).toBeDisabled();
    await capture(narrow?"formula-performance-narrow":"formula-performance");
    if (narrow) await stop.click();
    else await page.keyboard.press("Escape");
    await expect(progress).toBeHidden();
    await expect(mode).toHaveValue("autoNoTable");
    await expect(apply).toBeEnabled();
  }
  await page.setViewportSize({width:1440,height:900});
  await button("취소").click();
  await expect(box).toHaveValue("A1");
  await settings();
  await expect(mode).toHaveValue("auto");
  await mode.selectOption("autoNoTable");
  await apply.click();
  await expect(dialog).toBeHidden({timeout:75000});
  await expect(bar).toBeEditable({timeout:95000});
  expect(await page.evaluate(()=>window.calculationStarts)).toBe(4);
  const bytes=await download();
  const parts=unzipSync(bytes);
  expect(strFromU8(parts["xl/workbook.xml"])).toContain('calcMode="autoNoTable"');
  expect(strFromU8(parts["xl/worksheets/sheet2.xml"])).toContain("<f>Inputs!E1+Inputs!J128</f><v>219</v>");
  await open(bytes);
  await settings();
  await expect(mode).toHaveValue("autoNoTable");
  expect(errors).toEqual([]);
});
