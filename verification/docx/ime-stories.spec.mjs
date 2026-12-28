import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

async function storyFixture() {
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const patch=(key,from,to)=>{parts[key]=strToU8(strFromU8(parts[key]).replace(from,to));};
  const w="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  parts["word/header1.xml"]=strToU8('<w:hdr xmlns:w="'+w+'"><w:p><w:r><w:t>머리말자리</w:t></w:r></w:p></w:hdr>');
  patch("[Content_Types].xml","</Types>",'<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>');
  patch("word/_rels/document.xml.rels","</Relationships>",'<Relationship Id="rHeader" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>');
  patch("word/document.xml","<w:sectPr>",'<w:sectPr><w:headerReference w:type="default" r:id="rHeader"/>');
  const box = `<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
    <wp:extent cx="2200000" cy="540000"/><wp:docPr id="82" name="Box"/>
    <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
    <a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape">
    <wps:wsp xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape">
    <wps:cNvSpPr txBox="1"/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2200000" cy="540000"/></a:xfrm>
    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom></wps:spPr>
    <wps:txbx><w:txbxContent><w:p><w:r><w:t>상자자리</w:t></w:r></w:p></w:txbxContent></wps:txbx>
    <wps:bodyPr/></wps:wsp></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  patch("word/document.xml","<w:body>","<w:body>"+box);
  return Buffer.from(zipSync(parts));
}

test("DOCX-269~270 머리글과 텍스트 상자 조합", async ({page,context},info)=>{
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles({name:"story.docx",mimeType:"application/octet-stream",buffer:await storyFixture()});
  await expect(page.locator(".layout-run-text").filter({hasText:"본 문서는"}).first()).toBeVisible();
  const ime=await context.newCDPSession(page);
  await page.getByText("머리글·텍스트 상자 편집",{exact:true}).click();
  for (const text of ["머리말자리","상자자리"]) {
    const input=page.locator('input[value="'+text+'"]');
    await expect(input).toBeVisible();
    await input.focus();
    await input.press("Home");
    await input.press("Shift+ArrowRight");
    await ime.send("Input.imeSetComposition",{text:"ㅎ",selectionStart:1,selectionEnd:1});
    await ime.send("Input.imeSetComposition",{text:"하",selectionStart:1,selectionEnd:1});
    await ime.send("Input.insertText",{text:"한"});
    await expect(input).toHaveValue("한"+text.slice(1));
  }
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-ime";
  const panel=page.locator("details").filter({hasText:"머리글·텍스트 상자 편집"});
  await panel.screenshot({path:prefix+".png"});
  await page.setViewportSize({width:480,height:740});
  await panel.screenshot({path:prefix+"-narrow.png"});
  await page.setViewportSize({width:1440,height:900});
  await page.getByRole("button",{name:"파일",exact:true}).click();
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"편집본 저장",exact:true}).click();
  const saved=await readFile(await (await download).path());
  const parts=unzipSync(saved);
  expect(strFromU8(parts["word/header1.xml"])).toContain("한리말자리");
  const body=strFromU8(parts["word/document.xml"]);
  expect(body).toContain("한자자리");
  expect(body).not.toContain("한하나복");
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles({name:"saved.docx",mimeType:"application/octet-stream",buffer:saved});
  await page.getByText("머리글·텍스트 상자 편집",{exact:true}).click();
  await expect(page.locator('input[value="한리말자리"]')).toBeVisible();
  await expect(page.locator('input[value="한자자리"]')).toBeVisible();
});
