import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";

test("DOCX-281~290 선택 범위 밑줄과 테마색",async ({page},info)=>{
  test.setTimeout(220000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const button=name=>page.getByRole("button",{name,exact:true});
  const line=page.locator(".layout-run-text").filter({hasText:"본 문서는"}).first();
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles("fixtures/docx/korean-official-doc.docx");
  await expect(line).toBeVisible({timeout:75000});
  const box=await line.boundingBox();
  await expect.poll(async()=>{await page.mouse.click(box.x+2,box.y+box.height/2);return page.evaluate(()=>document.activeElement?.tagName);}).toBe("TEXTAREA");
  await page.keyboard.press("Home");
  for(let i=0;i<5;i++) await page.keyboard.press("Shift+ArrowRight");
  await button("밑줄 옵션").click();
  for(const label of ["단일 밑줄","단어만 밑줄","이중 밑줄","굵은 밑줄","점선 밑줄","긴 파선 밑줄","물결 밑줄","이중 물결 밑줄"])
    await expect(button(label)).toBeVisible();
  const menu=page.getByRole("group",{name:"밑줄 옵션",exact:true});
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-underline";
  for (const [label,value] of [["단일 밑줄","single"],["단어만 밑줄","words"],["굵은 밑줄","thick"],
    ["점선 밑줄","dotted"],["긴 파선 밑줄","dashLong"],["물결 밑줄","wave"],["이중 물결 밑줄","wavyDouble"]]) {
    await button(label).click();
    const download=page.waitForEvent("download");
    await button("밑줄 적용 사본 저장").click();
    const out=unzipSync(await readFile(await (await download).path()));
    const run=strFromU8(out["word/document.xml"]).match(/<w:r\b[^>]*>[^]*?<\/w:r>/g).find(r=>r.includes(">본 문서는</w:t>"));
    expect(run).toContain('<w:u w:val="'+value+'"');
    await button("밑줄 옵션").click();
  }
  await button("이중 밑줄").click();
  await button("강조 2 밑줄").click();
  await menu.screenshot({path:prefix+".png"});
  const event=page.waitForEvent("download",{timeout:40000});
  await button("밑줄 적용 사본 저장").click();
  const bytes=await readFile(await (await event).path());
  const xml=strFromU8(unzipSync(bytes)["word/document.xml"]);
  const runs=xml.match(/<w:r\b[^>]*>[^]*?<\/w:r>/g);
  const formatted=runs.filter(r=>r.includes('w:themeColor="accent2"'));
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  expect(formatted.length).toBe(1);
  expect(formatted[0]).toMatch(/<w:u\b[^>]*w:val="double"/);
  expect(formatted[0]).toContain(">본 문서는</w:t>");
  expect(formatted[0]).not.toContain("<w:color ");
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles({name:"underline.docx",mimeType:"application/octet-stream",buffer:bytes});
  await expect(page.locator(".layout-run-text").filter({hasText:"본 문서는"}).first()).toBeVisible({timeout:75000});
  await page.mouse.click(box.x+2,box.y+box.height/2);
  await page.keyboard.press("Home");
  for(let i=0;i<7;i++) await page.keyboard.press("Shift+ArrowRight");
  await button("밑줄 옵션").click();
  await expect(menu.getByText("혼합 밑줄")).toBeVisible();
  await page.setViewportSize({width:480,height:740});
  await button("밑줄 옵션").focus();
  await page.keyboard.press("ArrowDown");
  await expect(button("단일 밑줄")).toBeFocused();
  await menu.screenshot({path:prefix+"-narrow.png"});
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  expect(errors).toEqual([]);
});
