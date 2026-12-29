import {test,expect} from "@playwright/test";
import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");
import {readFile} from "node:fs/promises";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

async function setup(page) {
  test.setTimeout(240000);
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const book=new ExcelJS.Workbook(),sheet=book.addWorksheet("계산");
  sheet.addRows([["첫째","둘째"],[3,1],[4,2],[5,3]]);
  sheet.getCell("D2").numFmt="0.00";
  book.addWorksheet("다음").getCell("A1").value="원본";
  const fixture=await book.xlsx.writeBuffer();
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"수학 함수"});
  const args=pane.getByLabel("함수 인수");
  const insert=button("수식 넣기");
  const nameBox=page.getByTestId("xlsx-name-box");
  async function load(bytes=fixture,readonly=false) {
    await page.goto(readonly?"/?readonly=1":"/",{waitUntil:"domcontentloaded",timeout:85000});
    if (readonly&&test.info().project.name==="demo") {
      await page.getByText("2026년 상반기 부서 예산 집행표 (샘플)").first().click();
    } else await page.locator('input[type=file]').first().setInputFiles({name:"math.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
    await page.getByTestId("xlsx-scroll").locator("canvas[data-painted-sheet]").waitFor({timeout:85000});
    await button("수식").click();
  }
  async function open(address) {
    await nameBox.fill(address);
    await nameBox.press("Enter");
    await expect(nameBox).toHaveValue(address);
    await button("수학 함수").press("Enter");
    await expect(button("SUMSQ")).toBeFocused();
    await expect(pane).toContainText("계산 · "+address);
  }
  async function download() {
    await button("파일").click();
    const wait=page.waitForEvent("download");
    await button("편집본 저장").click();
    const bytes=await readFile(await (await wait).path());
    expect(inspectOoxmlPackage(bytes,"xlsx").errors).toEqual([]);
    return bytes;
  }
  return {errors,button,pane,args,insert,open,load,download};
}

test("XLSX-401~410 선택 셀, 키보드, 수식과 계산값 저장 및 재열기",async({page},info)=>{
  const {errors,button,pane,args,insert,open,load,download}=await setup(page);
  await load();
  await open("D2");
  await page.keyboard.press("ArrowRight");
  await expect(button("SUMX2MY2")).toHaveAttribute("aria-pressed","true");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open("D2");
  await args.fill("D2:D3");
  await expect(insert).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("순환");
  await args.fill("a2:a4");
  await expect(pane.locator("code")).toHaveText("=SUMSQ(A2:A4)");
  const path="verification/ribbon-snapshots/"+info.project.name+"/xlsx-integer";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.querySelector("footer").getBoundingClientRect().bottom<=innerHeight)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("D2 = 50.00");
  await button("닫기").click();
  await page.setViewportSize({width:1440,height:900});
  await open("D3");
  await button("SUMXMY2").click();
  await args.fill("A2:A4,B2:B4");
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("D3 = 12");
  await button("닫기").click();
  const bytes=await download();
  const book=new ExcelJS.Workbook();await book.xlsx.load(bytes);
  const sheet=book.getWorksheet("계산");
  expect(sheet.getCell("D2").value).toMatchObject({formula:"SUMSQ(A2:A4)",result:50});
  expect(sheet.getCell("D2").numFmt).toBe("0.00");
  expect(sheet.getCell("D3").result).toBe(12);
  expect(book.getWorksheet("다음").getCell("A1").text).toBe("원본");
  await load(bytes);
  await open("D2");
  await expect(pane).toContainText("기존 내용 바꾸기 · =SUMSQ(A2:A4)");
  await expect(insert).toBeDisabled();
  expect(errors).toEqual([]);
});

test("XLSX-405~410 기존 값 확인, 인수 제한과 나눗셈 오류 결과",async({page})=>{
  const {errors,button,pane,args,insert,open,load}=await setup(page);
  await load();
  await open("A2");
  await expect(insert).toBeDisabled();
  await button("QUOTIENT").click();
  await args.fill("7");
  await expect(pane.getByRole("alert")).toContainText("분모");
  await args.fill("7,0");
  await pane.getByRole("checkbox").check();
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("#DIV/0!");
  await button("닫기").click();
  await open("A2");
  await expect(pane).toContainText("=QUOTIENT(7,0)");
  expect(errors).toEqual([]);
});

test("XLSX-401~410 읽기 전용에서 수학 함수 입력 차단",async({page})=>{
  const {errors,button,load}=await setup(page);
  await load(undefined,true);
  await expect(button("수학 함수")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("XLSX-411~420 함수 전환, 소수 배수와 큰 계승 저장 및 재열기",async({page},info)=>{
  const {errors,button,pane,args,insert,open,load,download}=await setup(page);
  await load();
  await open("D2");
  await button("반올림·조합").press("Enter");
  await expect(button("CEILING")).toHaveAttribute("aria-pressed","true");
  await button("CEILING").press("ArrowRight");
  await expect(button("FLOOR")).toBeFocused();
  await args.fill("0.3");
  await expect(insert).toBeDisabled();
  await args.fill("0.3,0.1");
  await expect(pane.locator("code")).toHaveText("=FLOOR.PRECISE(0.3,0.1)");
  const path="verification/ribbon-snapshots/"+info.project.name+"/xlsx-rounding";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(el=>[el,...el.querySelectorAll("button")].every(b=>b.scrollWidth<=b.clientWidth)
    &&el.querySelector("footer").getBoundingClientRect().bottom<=innerHeight)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("D2 = 0.30");
  await button("닫기").click();
  await page.setViewportSize({width:1440,height:900});
  await open("D3");
  await button("반올림·조합").click();
  await button("FACT").click();
  await args.fill("170");
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("D3 =");
  await button("닫기").click();
  const bytes=await download();
  const xml=inspectOoxmlPackage(bytes,"xlsx").readPartText("xl/worksheets/sheet1.xml");
  expect(xml).toMatch(/<f>FACT\(170\)<\/f><v>7\.\d+e\+306<\/v>/);
  const book=new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  expect(book.getWorksheet("계산").getCell("D2").result).toBeCloseTo(0.3,12);
  await load(bytes);
  await open("D3");
  await expect(pane).toContainText("기존 내용 바꾸기 · =FACT(170)");
  await expect(insert).toBeDisabled();
  expect(errors).toEqual([]);
});

test("XLSX-421~430 삼각·로그 함수 선택, 좌표 순서, 오류와 재열기",async({page},info)=>{
  const {errors,button,pane,args,insert,open,load,download}=await setup(page);
  await load();
  await open("D2");
  await button("삼각·로그").press("Enter");
  await expect(button("LOG10")).toHaveAttribute("aria-pressed","true");
  await button("LOG10").press("ArrowDown");
  await button("ASIN").press("ArrowDown");
  await expect(button("ATAN2")).toBeFocused();
  await expect(pane).toContainText("x 좌표, y 좌표 순서");
  await args.fill("A2");
  await expect(insert).toBeDisabled();
  await args.fill("A2,A3");
  await expect(pane.locator("code")).toHaveText("=ATAN2(A2,A3)");
  const path="verification/ribbon-snapshots/"+info.project.name+"/xlsx-trig";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(el=>[el,...el.querySelectorAll("button")].every(b=>b.scrollWidth<=b.clientWidth)
    &&el.querySelector("footer").getBoundingClientRect().bottom<=innerHeight)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("D2 = 0.93");
  await button("닫기").click();
  await page.setViewportSize({width:1440,height:900});
  await open("D3");
  await button("삼각·로그").click();
  await button("COT").click();
  await expect(pane).toContainText("근삿값");
  await args.fill("0");
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("#DIV/0!");
  await button("닫기").click();
  const bytes=await download();
  const book=new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  const sheet=book.getWorksheet("계산");
  expect(sheet.getCell("D2").formula).toBe("ATAN2(A2,A3)");
  expect(sheet.getCell("D2").result).toBeCloseTo(Math.atan2(4,3),12);
  expect(sheet.getCell("D3").result).toEqual({error:"#DIV/0!"});
  await load(bytes);
  await open("D2");
  await expect(pane).toContainText("기존 내용 바꾸기 · =ATAN2(A2,A3)");
  await expect(insert).toBeDisabled();
  expect(errors).toEqual([]);
});

test("XLSX-431~440 홀수 행 이동, ATANH 경계와 작은 수 저장",async({page},info)=>{
  const {errors,button,pane,args,insert,open,load,download}=await setup(page);
  await load();
  await open("D2");
  await button("쌍곡선").press("Enter");
  await expect(button("SINH")).toHaveAttribute("aria-pressed","true");
  await button("SINH").press("ArrowUp");
  await expect(button("CSCH")).toBeFocused();
  await button("COSH").press("ArrowUp");
  await expect(button("SECH")).toBeFocused();
  await button("SECH").press("ArrowUp");
  await expect(button("ATANH")).toBeFocused();
  const boundary=pane.locator('[data-command="xlsx.440"]');
  await expect(boundary).toContainText("양 끝값");
  await args.fill("-1");
  await expect(boundary).toContainText("#NUM!");
  await args.fill("0.5");
  await expect(pane.locator("code")).toHaveText("=ATANH(0.5)");
  const path="verification/ribbon-snapshots/"+info.project.name+"/xlsx-hyperbolic";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  await args.fill("1");
  await expect(boundary).toContainText("#NUM!");
  expect(await pane.evaluate(el=>[el,...el.querySelectorAll("button")].every(b=>b.scrollWidth<=b.clientWidth)
    &&el.querySelector("footer").getBoundingClientRect().bottom<=innerHeight)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("#NUM!");
  await button("닫기").click();
  await page.setViewportSize({width:1440,height:900});
  await open("D3");
  await button("쌍곡선").click();
  await button("CSCH").click();
  await expect(boundary).toHaveCount(0);
  await args.fill("-709");
  await insert.click();
  await expect(pane.getByRole("status")).toContainText("D3 =");
  await button("닫기").click();
  const bytes=await download();
  const xml=inspectOoxmlPackage(bytes,"xlsx").readPartText("xl/worksheets/sheet1.xml");
  expect(xml).toMatch(/<f>_xlfn\.CSCH\(-709\)<\/f><v>-2\.\d+e-308<\/v>/);
  const book=new ExcelJS.Workbook();
  await book.xlsx.load(bytes);
  const sheet=book.getWorksheet("계산");
  expect(sheet.getCell("D2").result).toEqual({error:"#NUM!"});
  expect(sheet.getCell("D3").result).toBeLessThan(0);
  await load(bytes);
  await open("D3");
  await expect(pane).toContainText("기존 내용 바꾸기 · =CSCH(-709)");
  await expect(insert).toBeDisabled();
  expect(errors).toEqual([]);
});
