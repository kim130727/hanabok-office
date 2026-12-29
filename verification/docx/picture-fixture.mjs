import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

export async function pictureFixture(page,title,saveLabel) {
  test.setTimeout(280000);
  page.setDefaultTimeout(30000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml";
  const original=strFromU8(parts[body]);
  const media="word/media/wrap.png",rel="word/_rels/document.xml.rels",types="[Content_Types].xml";
  parts[media]=new Uint8Array(await page.evaluate(()=>{
    const c=document.createElement("canvas");c.width=180;c.height=120;
    const ctx=c.getContext("2d");
    ctx.fillStyle="#bfdbfe";ctx.fillRect(0,0,180,120);
    ctx.fillStyle="#f59e0b";ctx.beginPath();ctx.arc(122,35,18,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#0f766e";ctx.beginPath();ctx.moveTo(0,120);ctx.lineTo(60,30);
    ctx.lineTo(106,95);ctx.lineTo(140,65);ctx.lineTo(180,120);ctx.fill();
    return Array.from(atob(c.toDataURL().split(",")[1]),ch=>ch.charCodeAt(0));
  }));
  if (!strFromU8(parts[types]).includes('Extension="png"'))
    parts[types]=strToU8(strFromU8(parts[types]).replace("</Types>",'<Default Extension="png" ContentType="image/png"/></Types>'));
  parts[rel]=strToU8(strFromU8(parts[rel]).replace("</Relationships>",
    '<Relationship Id="rIdWrap" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/wrap.png"/></Relationships>'));
  function picture(id,name) {
    const size='cx="1714500" cy="1143000"';
    return '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="114300" distR="114300"><wp:extent '+size+'/>'+
      '<wp:docPr id="'+id+'" name="'+name+'" descr="'+name+'"/><wp:cNvGraphicFramePr/>'+
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'+
      '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
      '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
      '<pic:nvPicPr><pic:cNvPr id="'+id+'" name="wrap.png"/><pic:cNvPicPr/></pic:nvPicPr>'+
      '<pic:blipFill><a:blip r:embed="rIdWrap"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext '+size+'/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'+
      '</pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }
  const first=picture(51,"첫 풍경"),second=picture(52,"두 번째 풍경");
  parts[body]=strToU8(original.replace("<w:body>","<w:body>"+first+second));
  const button=name=>page.getByRole("button",{name,exact:true});
  async function load(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:85000});
    await page.locator("input[type=file]").first().setInputFiles({name:"wrap.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    await expect(page.locator(".layout-run-text").first()).toBeAttached({timeout:85000});
  }
  const pane=page.getByRole("dialog",{name:title});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button(saveLabel);
  const selectPicture=async()=>{
    const image=page.locator('.layout-run-image[aria-label="두 번째 풍경"]').first();
    await expect(image).toBeAttached({timeout:8000});
    await image.scrollIntoViewIfNeeded();
    const box=await image.boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    const hits=await page.locator(".layout-run-image").evaluateAll((images,{x,y})=>images.filter(image=>{
      const r=image.getBoundingClientRect();
      return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
    }).length,{x,y});
    await page.mouse.click(x,y);
    await button("그림").click();
    return hits;
  };
  async function download() {
    const event=page.waitForEvent("download",{timeout:40000});
    await save.click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const result=unzipSync(bytes);
    for (const key of [media,rel,types,"word/footnotes.xml","word/styles.xml","word/settings.xml"])
      expect(Buffer.from(result[key]).equals(Buffer.from(parts[key]))).toBe(true);
    const xml=strFromU8(result[body]);
    expect(xml).toContain(first);
    expect(xml).toContain(second.slice(second.indexOf("<wp:docPr"),second.indexOf("</wp:inline>")));
    return {bytes,xml};
  }
  return {button,field,pane,save,selectPicture,download,load,parts,body,errors};
}
