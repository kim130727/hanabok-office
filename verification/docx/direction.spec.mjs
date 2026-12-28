import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

test("DOCX-271~280 양방향 선택과 세로쓰기 사본",async ({page},info)=>{
  test.setTimeout(120000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const part="word/document.xml";
  const arabic="العربية (123)", hebrew="שלום ABC";
  const body='<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>'+
    '<w:r><w:t>'+arabic+'</w:t></w:r><w:r><w:t>'+hebrew+'</w:t></w:r></w:p>'+
    '<w:p><w:r><w:t>세로 ABC</w:t></w:r></w:p>';
  parts[part]=strToU8(strFromU8(parts[part]).replace("<w:body>","<w:body>"+body));
  const button=name=>page.getByRole("button",{name,exact:true});
  const dialog=page.getByRole("dialog",{name:"글자 방향과 세로쓰기"});
  const field=name=>dialog.getByRole("combobox",{name,exact:true});
  async function open(buffer){
    await page.goto("/");
    await page.locator("input[type=file]").first().setInputFiles({name:"flow.docx",mimeType:"application/octet-stream",buffer});
    await expect(page.locator(".layout-run-text").filter({hasText:"세로"}).first()).toBeVisible();
    await page.getByText("레이아웃",{exact:true}).first().click();
    await settings();
  }
  async function settings(){
    await button("문단 방향").click();
    await button("글자 방향과 세로쓰기").click();
    await expect(dialog).toBeVisible();
  }
  await open(Buffer.from(zipSync(parts)));
  await field("문단 방향").selectOption("rtl");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await settings();
  await expect(field("문단 방향")).toHaveValue("ltr");
  await field("문단 방향").selectOption("rtl");
  await field("구간 방향").selectOption("rtl");
  const preview=dialog.getByRole("textbox");
  await expect(preview).toHaveAttribute("dir","rtl");
  await expect(preview.locator('[data-command="docx.277"]')).toHaveCount(2);
  await preview.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowLeft");
  expect(await page.evaluate(()=>getSelection().toString().length)).toBeGreaterThan(0);
  await page.keyboard.press("Control+a");
  expect(await page.evaluate(()=>getSelection().toString())).toContain(arabic+hebrew);
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-direction";
  await dialog.screenshot({path:prefix+".png"});
  await field("본문 문단").selectOption("1");
  await expect(preview).toHaveText("세로 ABC");
  await field("조판 방식").selectOption("tbRlV");
  await expect(preview).toHaveCSS("text-orientation","upright");
  await field("조판 방식").selectOption("tbRl");
  await expect(preview).toHaveCSS("writing-mode","vertical-rl");
  await page.setViewportSize({width:480,height:740});
  await expect(button("방향 적용 사본 저장")).not.toHaveCSS("background-color","rgba(0, 0, 0, 0)");
  await expect(preview).toHaveCSS("height","144px");
  await dialog.screenshot({path:prefix+"-narrow.png"});
  const download=page.waitForEvent("download");
  await button("방향 적용 사본 저장").click();
  const bytes=await readFile(await (await download).path());
  const xml=strFromU8(unzipSync(bytes)[part]);
  expect(xml).toContain('<w:bidi w:val="1"');
  expect(xml).toContain('<w:rtl w:val="1"');
  expect(xml).toContain('<w:textDirection w:val="tbRl"');
  expect(xml).toContain("<w:numPr>");
  expect(xml).toContain(arabic);
  expect(xml).toContain(hebrew);
  await page.setViewportSize({width:1440,height:900});
  await open(bytes);
  await expect(field("문단 방향")).toHaveValue("rtl");
  await expect(field("구간 방향")).toHaveValue("rtl");
  await field("본문 문단").selectOption("1");
  await expect(field("조판 방식")).toHaveValue("tbRl");
});
