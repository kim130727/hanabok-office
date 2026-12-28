import { randomSequence } from "./evidence.mjs";
import { test, expect } from "@playwright/test";
import ExcelJS from "exceljs/dist/exceljs.min.js";

const cycles = Number(process.env.OFFICE_PERF_CYCLES ?? 1);
const local = route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort();

for (const [format,file] of Object.entries({docx:"korean-official-doc.docx",xlsx:"budget-summary.xlsx",pptx:"worship-slides.pptx"})) {
  test(({docx:"CORE-281",xlsx:"CORE-282",pptx:"CORE-283"})[format] + " " + format, async ({page,context},info) => {
    const engines = new Set();
    context.on("request", request => {
      const match = /\/(docx|xlsx|pptx)[^/]*\.wasm/.exec(request.url());
      if (match) engines.add(match[1]);
    });
    await context.route(/^https?:/,local);
    await page.goto("/");
    expect([...engines]).toEqual([]);
    const start = Date.now();
    await page.locator("input[type=file]").first().setInputFiles("fixtures/"+format+"/"+file);
    await expect(page.locator(".hanabok-office-canvas canvas").first()).toBeAttached();
    await expect.poll(()=>[...engines]).toEqual([format]);
    console.log("ENGINE",info.project.name,format,Date.now()-start,"ms");
  });
}

test("CORE-286~290 스크롤, 자동 저장 및 반복 열기",async ({page,context,browser},info)=>{
  if (!Number.isSafeInteger(cycles) || cycles < 1) throw new Error("Invalid OFFICE_PERF_CYCLES");
  test.setTimeout(cycles*90000);
  await context.route(/^https?:/,local);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("성능");
  for (let row=0;row<2000;row++) sheet.addRow(Array.from({length:48},(_,i)=>row*48+i));
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  const errors = [];
  page.on("pageerror",e=>errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  await page.goto("/");
  const button = name => page.getByRole("button",{name,exact:true});
  for (let cycle=1;cycle<=cycles;cycle++) {
    await page.locator("input[type=file]").first().setInputFiles({
      name:"scroll-"+cycle+".xlsx", mimeType:"application/octet-stream", buffer,
    });
    const grid = page.getByTestId("xlsx-scroll");
    await grid.locator("canvas[data-painted-sheet]").waitFor();
    await page.evaluate(()=>performance.clearMeasures("hanabok.autosave.XLSX"));
    const random = randomSequence();
    const steps = Array.from({length:61},()=>60+Math.floor(random()*41));
    const frames = await grid.evaluate(async (el, steps)=>{
      let last;
      const gaps = [];
      for (let i=0;i<=60;i++) {
        const t = await new Promise(requestAnimationFrame);
        if (last !== undefined) gaps.push(t-last);
        last = t;
        el.scrollTop += steps[i];
      }
      return {scroll:el.scrollTop,ms:Math.round(gaps.reduce((a,b)=>a+b,0)),max:Math.round(Math.max(...gaps))};
    }, steps);
    expect(frames.scroll).toBeGreaterThan(0);
    await page.evaluate(()=>{
      window.tasks = [];
      window.observer = new PerformanceObserver(list=>window.tasks.push(...list.getEntries()));
      window.observer.observe({type:"longtask"});
    });
    await button("파일").click();
    await button("정보").click();
    await page.locator('[data-command-id="core.121"]').fill("측정 "+cycle);
    await button("적용").click();
    const confirmation = page.waitForEvent("dialog", {timeout:5000}).then(async dialog=>{
      const question = dialog.message();
      await dialog.dismiss();
      return question;
    });
    await button("문서 닫기").click({timeout:5000});
    expect(await confirmation).toContain("저장하지 않은 변경");
    await expect(page.getByText("v2",{exact:true}).first()).toBeVisible({timeout:35000});
    const auto = await page.evaluate(()=>{
      const entry = performance.getEntriesByName("hanabok.autosave.XLSX").at(-1);
      window.tasks.push(...window.observer.takeRecords());
      window.observer.disconnect();
      const tasks = window.tasks.filter(t=>t.startTime < entry.startTime+entry.duration && t.startTime+t.duration > entry.startTime);
      window.tasks = [];
      return {ms:Math.round(entry.duration),longTasks:tasks.length,max:Math.round(Math.max(0,...tasks.map(t=>t.duration)))};
    });
    const close = button("문서 닫기");
    await expect(close).toBeVisible();
    if (cycle === 1) {
      const prefix = "verification/ribbon-snapshots/"+info.project.name+"/engine-close";
      await close.focus();
      await close.locator("..").screenshot({path:prefix+".png"});
      await page.setViewportSize({width:480,height:720});
      await expect(close).toBeInViewport();
      await close.locator("..").screenshot({path:prefix+"-narrow.png"});
      await page.setViewportSize({width:1440,height:900});
    }
    await close.press("Enter");
    await expect(page.locator(".hanabok-office-canvas")).toHaveCount(0);
    await expect.poll(()=>page.workers().length).toBe(0);
    await cdp.send("HeapProfiler.collectGarbage");
    const heap = await cdp.send("Runtime.getHeapUsage");
    console.log("METRICS",info.project.name,browser.version(),JSON.stringify({cycle,frames,auto,heap:heap.usedSize}));
    expect(errors).toEqual([]);
  }
});
