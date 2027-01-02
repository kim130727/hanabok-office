import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-cell-input-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-801~810 셀 타입, 정밀도 경고와 파일 환경 구분자",async({page},info)=>{
  test.setTimeout(360000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"cell-types.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  await page.keyboard.press("F2");
  const cell=page.getByTestId("xlsx-cell-editor");
  await expect(cell).toBeVisible();
  await cell.fill("00123");
  await cell.press("Enter");
  await enter("A2","123456789012345678");
  await expect(page.getByText(/16자리 이상 정수/)).toBeVisible();
  await capture("precision");
  await enter("A3","1.25E+3");
  await expect(page.getByText(/16자리 이상 정수/)).toBeHidden();
  await enter("A4","TRUE");
  await enter("A5","'TRUE");
  await enter("A6","'=1+1");
  await enter("A7",'=""');
  await enter("A8","''원문");
  await enter("A9","'");
  await enter("A10","1,234.56");
  await select("A13");
  await page.keyboard.press("Delete");
  await button("파일").click();
  const settings=button("환경");
  await settings.click();
  const dialog=page.getByRole("dialog",{name:"환경 · 숫자 입력"});
  const decimal=dialog.locator('[data-command="xlsx.805"]');
  const group=dialog.locator('[data-command="xlsx.806"]');
  await expect(decimal).toBeFocused();
  await decimal.selectOption(",");
  await expect(button("적용")).toBeDisabled();
  await page.keyboard.press("Tab");
  await expect(group).toBeFocused();
  await group.selectOption(".");
  await expect(dialog.getByText("1.234,56")).toBeVisible();
  await capture("separators");
  await page.setViewportSize({width:360,height:760});
  await expect(dialog).toBeInViewport({ratio:1});
  await expect(button("적용")).toBeInViewport({ratio:1});
  await capture("separators-narrow");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.setViewportSize({width:1440,height:900});
  await settings.click();
  await expect(decimal).toHaveValue(".");
  await decimal.selectOption(",");
  await group.selectOption(".");
  await button("적용").press("Enter");
  await expect(dialog).toBeHidden();
  await enter("A11","1.234,56");
  await enter("A12","-7,5e-2");
  const first=await download();
  await open(first);
  await enter("C1","확인");
  for (const data of [first,await download()]) {
    const sheet=strFromU8(unzipSync(data)["xl/worksheets/sheet1.xml"]);
    const content=address=>sheet.match(new RegExp('<c r="'+address+'"[^>]*>.*?</c>'))?.[0]??"";
    for (const [n,value] of [[1,"00123"],[2,"123456789012345678"],[5,"TRUE"],[6,"=1+1"],[8,"&apos;원문"],[9,""]]) {
      expect(content("A"+n),"A"+n).toContain('t="inlineStr"');
      expect(content("A"+n)).toContain(">"+value+"</t>");
    }
    for (const [n,value] of [[3,1250],[10,1234.56],[11,1234.56],[12,-0.075]]) {
      expect(content("A"+n),"A"+n).toContain("<v>"+value+"</v>");
    }
    expect(content("A4")).toContain('t="b"><v>1</v>');
    expect(content("A7")).toContain('<f>&quot;&quot;</f>');
    expect(content("A13")).toBe("");
  }
  expect(errors).toEqual([]);
});
