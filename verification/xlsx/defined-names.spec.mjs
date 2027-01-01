import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-defined-name-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-861~870 정의 이름과 범위 편집",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"defined-names.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"이름 관리자"});
  const search=dialog.getByRole("textbox",{name:"이름 검색"});
  const name=dialog.getByLabel("정의 이름",{exact:true});
  const scope=dialog.getByRole("combobox");
  const formula=dialog.getByLabel("참조 범위 또는 수식");
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  const row=label=>dialog.getByRole("button").filter({hasText:label});
  async function manager() {
    if (!await button("이름 관리자").isVisible()) await page.getByText("수식",{exact:true}).first().click();
    await button("이름 관리자").click();
    await expect(search).toBeFocused();
  }
  async function commit(remove=false) {
    await (remove?button("삭제 확인"):apply).click();
    await expect(dialog).toBeHidden({timeout:50000});
    await expect(bar).toBeEditable({timeout:95000});
  }
  await select("A1");
  await manager();
  await expect(dialog.getByText("현재 시트에서 우선 적용")).toBeVisible();
  await expect(row("HiddenFee")).toHaveCount(0);
  await dialog.getByRole("checkbox").check();
  await capture("defined-names");
  await search.fill("Hidden");
  await row("HiddenFee").click();
  await expect(formula).not.toBeEditable();
  await expect(dialog).toContainText("Do not change");
  await button("목록").click();
  await search.fill("");
  await button("새 이름").click();
  await expect(formula).toHaveValue("='Sales'!$A$1");
  for (const bad of ["1abc","A1","a b","R1C1","UnitPrice"]) {
    await name.fill(bad);
    await expect(apply).toBeDisabled();
  }
  await scope.selectOption({label:"East"});
  await formula.fill("=Missing!$A$1");
  await expect(apply).toBeDisabled();
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  await capture("defined-names-narrow");
  await page.setViewportSize({width:1440,height:900});
  await formula.fill("=East!$A$1");
  await commit();
  await manager();
  await row("Units").click();
  await expect(dialog).toContainText("Volume & count");
  await formula.fill("=Sales!$A$1:$A$3");
  await capture("defined-names-edit");
  await commit();
  await manager();
  await button("새 이름").click();
  await name.fill("BonusValue");
  await formula.fill("=SUM(Sales!$A$1,East!$A$1)");
  await commit();
  await manager();
  await row("OldFee").click();
  await button("이름 삭제").click();
  await expect(dialog).toContainText("#NAME?");
  await commit(true);
  await manager();
  await expect(row("OldFee")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const first=await download();
  await open(first);
  await enter("A1","12");
  const second=await download();
  for(const [data,a] of [[first,10],[second,12]]) {
    const parts=unzipSync(data);
    const workbook=strFromU8(parts["xl/workbook.xml"]);
    expect(workbook).toContain('comment="Volume &amp; count"');
    expect(workbook).toMatch(/<definedName\b(?=[^>]* name="HiddenFee")(?=[^>]* hidden="1")/);
    expect(workbook).not.toContain('name="OldFee"');
    for (const [i,price] of [2*a,40,60].entries()) {
      const sheet=strFromU8(parts["xl/worksheets/sheet"+(i+1)+".xml"]);
      expect(sheet).toContain("<f>UnitPrice*2</f><v>"+price+"</v>");
      expect(sheet).toContain("<f>SUM(Units)</f><v>"+(a+5)+"</v>");
      expect(sheet).toContain("<f>OldFee+1</f><v>#NAME?</v>");
      expect(sheet).toContain("<f>BonusValue+1</f><v>"+(a+21)+"</v>");
    }
  }
  expect(errors).toEqual([]);
});
