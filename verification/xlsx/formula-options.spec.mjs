import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes,cases} from "../office-oracle/xlsx-option-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-791~800 수식줄 직접 입력, 원문과 결과 저장 및 재열기",async({page})=>{
  test.setTimeout(210000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"options.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
    await page.getByTestId("xlsx-scroll").locator("canvas[data-painted-sheet]").waitFor({timeout:85000});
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
    await button("파일").click();
    const pending=page.waitForEvent("download");
    await button("편집본 저장").click();
    const bytes=await readFile(await (await pending).path());
    expect(inspectOoxmlPackage(bytes,"xlsx").errors).toEqual([]);
    return bytes;
  }
  const xml=bytes=>strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]);
  await open(await sourceBytes());
  for (const {address,formula} of cases.slice(0,10)) await enter(address,"="+formula);
  await enter("W2","=MATCH(20,A23:A27,-1)");
  await enter("T2",'=XMATCH("~",A10:A21,2)');
  await enter("T3",'=XMATCH("a~~",A10:A21,2)');
  const first=await download();
  const text=xml(first);
  expect(text).not.toContain("hanabok.xlsx.options");
  for (const [i,value] of ["beta","없음","delta",30,1,3,103,103,40,"beta"].entries()) {
    const {address,formula}=cases[i];
    const cell=text.match(new RegExp('<c r="'+address+'"[^>]*>.*?</c>'))?.[0]??"";
    expect(cell,address).toContain("<v>"+value+"</v>");
    expect(cell,address).toContain(formula.split("(")[0]+"(");
    if (i<3) expect(cell).toContain('cm="1"');
  }
  expect(text).toContain('<c r="W2"><f>MATCH(20,A23:A27,-1)</f><v>3</v></c>');
  expect(text).toMatch(/<c r="T2" t="e"><f>_xlfn\.XMATCH\([^<]*<\/f><v>#N\/A<\/v>/);
  expect(text).toMatch(/<c r="T3"><f>_xlfn\.XMATCH\([^<]*<\/f><v>4<\/v>/);
  await open(first);
  await enter("B3","55");
  const second=xml(await download());
  expect(second).not.toContain("hanabok.xlsx.options");
  expect(second).toMatch(/<c r="Q1"[^>]*><f>_xlfn\.XLOOKUP\([^<]+<\/f><v>55<\/v>/);
  expect(second).toContain('ref="H1:H3"');
  expect(second).toContain('ref="N1:O5"');
  expect(errors).toEqual([]);
});
