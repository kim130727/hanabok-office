import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes,cases,gridCases,shifts} from "../office-oracle/xlsx-reference-move-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-881~890 수식 복제와 참조 이동",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"reference-move.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const tab=name=>page.getByTestId("xlsx-sheet-tabs").getByRole("tab",{name,exact:true});
  const dialog=page.getByRole("dialog");
  async function commit(remove=false) {
    await dialog.getByRole("button",{name:remove?"삭제":"적용",exact:true}).click();
    await expect(dialog).toBeHidden({timeout:40000});
    await expect(bar).toBeEditable({timeout:100000});
  }
  await tab("Rates").click({button:"right"});
  await page.getByRole("menuitem",{name:"시트 이름 변경",exact:true}).click();
  await dialog.getByLabel("시트 이름",{exact:true}).fill("Kim's Data");
  await commit();
  await expect(tab("Kim's Data")).toBeVisible();
  await tab("Gone").click({button:"right"});
  await page.getByRole("menuitem",{name:"시트 삭제",exact:true}).click();
  await commit(true);
  await expect(tab("Gone")).toHaveCount(0);
  for (const [name,id,range] of shifts) {
    await tab(name).click();
    await expect(tab(name)).toHaveAttribute("aria-selected","true");
    await select("A1");
    await button("셀 삽입과 삭제 옵션").click();
    await page.locator('[data-command="xlsx.'+id+'"]').click();
    await dialog.getByRole("textbox").first().fill(range);
    await commit(id===843);
  }
  await tab("Data").click();
  for (const [cell,formula] of cases) {
    if (cell==="M9") continue;
    await select(cell);
    await expect(bar).toHaveValue("="+formula);
  }
  await select("I9");
  await expect(bar).toHaveValue("=B2");
  await capture("reference-move");
  const first=await download();
  await open(first);
  await tab("Data").click();
  await enter("A1","20");
  await enter("A2","30");
  await select("L9");
  await expect(bar).toHaveValue("=$A2");
  await page.setViewportSize({width:360,height:760});
  await expect(bar).toBeInViewport();
  await capture("reference-move-narrow");
  await page.setViewportSize({width:1440,height:900});
  const second=await download();
  for (const [stage,bytes] of [first,second].entries()) {
    const parts=unzipSync(bytes);
    for (const [sheet,list] of [cases,gridCases].entries()) {
      const xml=strFromU8(parts["xl/worksheets/sheet"+(sheet+1)+".xml"]).replaceAll("&apos;","'");
      expect(xml).not.toContain("hanabok.xlsx.intersect");
      for (const [address,formula,v1,v2] of list) {
        const cell=xml.split('<c r="'+address+'"')[1]?.split('</c>')[0];
        expect(cell,address).toContain("<f>"+formula+"</f><v>"+(stage?v2:v1)+"</v>");
      }
    }
  }
  expect(errors).toEqual([]);
});
