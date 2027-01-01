import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-date-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-811~820 날짜 체계 전환, 날짜 복사와 누적 시간",async({page},info)=>{
  test.setTimeout(360000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"dates.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  // Use an isolated in-page clipboard. Never overwrite the user's clipboard.
  await page.addInitScript(()=>{
    let text="";
    Object.defineProperty(navigator,"clipboard",{value:{
      writeText:async v=>{text=v;},
      write:async items=>{text=await (await items[0].getType("text/plain")).text();},
      readText:async ()=>text,
    }});
  });
  await open(await sourceBytes(false));
  await enter("B4","2025-01-02T12:34:56");
  await enter("B5","25:30");
  await enter("A28","-06:00");
  await select("A10");
  await page.keyboard.press("Control+c");
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe("2023-03-15 12:00:00");
  await button("파일").click();
  await button("환경").click();
  const dialog=page.getByRole("dialog",{name:"환경 · 숫자 입력"});
  const old=dialog.locator('[data-command="xlsx.811"]');
  const next=dialog.locator('[data-command="xlsx.812"]');
  await expect(old).toBeChecked();
  await old.focus();
  await page.keyboard.press("ArrowRight");
  await expect(next).toBeChecked();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await capture("dates");
  await page.setViewportSize({width:360,height:760});
  await expect(button("적용")).toBeInViewport({ratio:1});
  await capture("dates-narrow");
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:1440,height:900});
  await button("환경").click();
  await expect(old).toBeChecked();
  await next.check();
  await button("적용").click();
  await expect(dialog).toBeHidden({timeout:90000});
  await expect(bar).toBeEditable({timeout:90000});
  await select("A28");
  await expect(page.getByText(/Excel 표시 -6:00:00/)).toBeVisible();
  await capture("negative-time");
  await select("B3");
  await page.keyboard.press("Control+v");
  await enter("A27","49:02:03");
  const first=await download();
  await open(first);
  await enter("C1","확인");
  for (const data of [first,await download()]) {
    const zip=unzipSync(data);
    expect(strFromU8(zip["xl/workbook.xml"])).toContain('date1904="1"');
    const sheet=strFromU8(zip["xl/worksheets/sheet1.xml"]);
    const cell=address=>sheet.match(new RegExp('<c r="'+address+'"[^>]*>.*?</c>'))?.[0]??"";
    for (const [address,value] of [["A10",45000.5],["A27",49/24+123/86400],["A28",-0.25],
      ["B3",43538.5],["B4",45659+45296/86400],["B5",25.5/24]]) {
      expect(Number(cell(address).match(/<v>([^<]+)<\/v>/)?.[1]),address+" "+cell(address)).toBeCloseTo(value,8);
    }
    expect(cell("B5")).toContain(' s="');
  }
  expect(errors).toEqual([]);
});
