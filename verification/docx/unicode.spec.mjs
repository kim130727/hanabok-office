import {test, expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {unzipSync, strFromU8} from "fflate";

test("DOCX-251~260 본문 입력과 글자 삭제", async ({page}, info) => {
  test.setTimeout(100000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/, r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles("fixtures/docx/korean-official-doc.docx");
  const body = page.locator(".layout-run-text").filter({hasText:"본 문서는"}).first();
  await expect.poll(async()=>{
    const box=await body.boundingBox();
    if(!box) return false;
    await page.mouse.click(box.x+2,box.y+box.height/2);
    return page.evaluate(()=>document.activeElement?.tagName==="TEXTAREA");
  }).toBe(true);
  await page.keyboard.press("Home");
  const clusters = ["한","한","👩‍💻","👍🏽","𠀋","é"];
  await page.keyboard.insertText("시작!"+clusters.join(""));
  for (const _ of clusters) await page.keyboard.press("Backspace");
  await expect(body).toContainText("시작!본 문서는");
  await page.keyboard.insertText("👩‍💻");
  await page.keyboard.press("Home");
  for(let i=0;i<3;i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Delete");
  await expect(body).toContainText("시작!본 문서는");
  await page.keyboard.insertText("한한👩‍💻👍🏽𠀋é한A  B\tC   ");
  await expect(page.locator(".layout-run-text").filter({hasText:"👩‍💻👍🏽"}).first()).toBeVisible();
  const prefix = "verification/ribbon-snapshots/"+info.project.name+"/docx-unicode";
  await expect(page.locator(".canvas-page canvas[data-hb-oblique]").first()).toBeVisible();
  await page.screenshot({path:prefix+".png"});
  const button=name=>page.getByRole("button",{name,exact:true});
  await button("파일").click();
  async function download() {
    const pending=page.waitForEvent("download");
    await button("편집본 저장").click();
    const bytes=await readFile(await (await pending).path());
    const xml=strFromU8(unzipSync(bytes)["word/document.xml"]);
    expect(xml).toContain("시작!한한👩‍💻👍🏽𠀋é한A  B");
    expect(xml).toMatch(/<w:tab\s*\/><w:t xml:space="preserve">C   본 문서는/);
    return bytes;
  }
  const bytes = await download();
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles({
    name:"unicode.docx", mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer:bytes,
  });
  await expect(page.locator(".layout-run-text").filter({hasText:"👩‍💻👍🏽"}).first()).toBeVisible();
  await page.setViewportSize({width:480,height:740});
  await expect(page.locator(".canvas-page canvas[data-hb-oblique]").first()).toBeVisible();
  await page.screenshot({path:prefix+"-narrow.png"});
  await page.setViewportSize({width:1440,height:900});
  await button("파일").click();
  await download();
  expect(errors).toEqual([]);
});
