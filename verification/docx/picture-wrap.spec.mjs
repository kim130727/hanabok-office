import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("DOCX-461~470 그림 감싸기와 윤곽, 사본 재열기",async({page},info)=>{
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
  const pane=page.getByRole("dialog",{name:"그림 감싸기"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("감싸기 사본 저장");
  const selectPicture=async()=>{
    const image=page.locator('.layout-run-image[aria-label="두 번째 풍경"]').first();
    await expect(image).toBeAttached({timeout:8000});
    await image.scrollIntoViewIfNeeded();
    const box=await image.boundingBox();
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
    await button("그림").click();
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
  await load(zipSync(parts));
  await expect(button("그림")).toHaveCount(0);
  await selectPicture();
  await button("그림 감싸기").press("Enter");
  await expect(field("본문 그림")).toHaveValue("1");
  await field("위쪽 거리").fill("9");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await button("텍스트 배치").press("ArrowDown");
  await expect(button("그림 어울림")).toBeVisible();
  await button("통과 감싸기").click();
  await expect(field("감싸기 방식")).toHaveValue("wrapThrough");
  await expect(field("위쪽 거리")).toHaveValue("0");
  for(const label of ["왼쪽만","오른쪽만","넓은 쪽"]) {
    await button(label).click();
    await expect(button(label)).toHaveAttribute("aria-pressed","true");
  }
  await field("아래쪽 거리").fill("-1");
  await expect(save).toBeDisabled();
  for (const [k,v] of [["위쪽","3"],["아래쪽","6"],["왼쪽","2.25"],["오른쪽","12"]]) await field(k+" 거리").fill(v);
  await button("+ 점 추가").click();
  await field("윤곽 x").fill("100");
  await expect(save).toBeDisabled();
  await field("윤곽 x").fill("20");
  await button("점 삭제").click();
  await button("사각형 복원").click();
  await button("+ 점 추가").click();
  const point=await pane.locator("svg circle").nth(1).boundingBox();
  const px=point.x+point.width/2,py=point.y+point.height/2;
  await page.mouse.move(px,py);
  await page.mouse.down();
  await page.mouse.move(px+38,py+5,{steps:4});
  await page.mouse.up();
  expect(Number(await field("윤곽 x").inputValue())).toBeGreaterThan(10);
  await field("윤곽 x").fill("25");
  await field("윤곽 y").fill("50");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-picture-wrap";
  await pane.screenshot({path:prefix+".png"});
  const result=await download();
  expect(result.xml).toContain('<wp:wrapThrough wrapText="largest" distL="28575" distR="152400">');
  expect(result.xml).toContain('<wp:wrapPolygon edited="1"><wp:start x="0" y="0"/><wp:lineTo x="5400" y="10800"/>');
  expect(result.xml).toContain('<wp:lineTo x="0" y="0"/></wp:wrapPolygon>');
  expect(result.xml).toContain('<wp:anchor distT="38100" distB="76200" distL="28575" distR="152400"');
  await load(result.bytes);
  await selectPicture();
  await button("그림 감싸기").press("Enter");
  await expect(field("본문 그림")).toHaveValue("1");
  await expect(field("감싸기 방식")).toHaveValue("wrapThrough");
  await expect(field("윤곽점").locator("option")).toHaveCount(5);
  await expect(button("넓은 쪽")).toHaveAttribute("aria-pressed","true");
  await expect(field("왼쪽 거리")).toHaveValue("2.25");
  await expect(save).toBeDisabled();
  await field("감싸기 방식").selectOption("wrapTopAndBottom");
  await expect(button("왼쪽만")).toBeDisabled();
  await expect(field("왼쪽 거리")).toBeDisabled();
  await page.setViewportSize({width:480,height:750});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const top=await download();
  expect(top.xml).toContain('<wp:wrapTopAndBottom distT="38100" distB="76200"/>');
  expect(top.xml).not.toContain("wrapPolygon");
  expect(top.xml).toContain(result.xml.match(/<wp:positionH[^]*?<\/wp:positionV>/)[0]);
  await page.setViewportSize({width:1280,height:850});
  const anchored=unzipSync(result.bytes);
  const moved=result.xml.replace('relativeFrom="column"><wp:posOffset>0','relativeFrom="margin"><wp:posOffset>114300')
    .replace('relativeHeight="251658240"','relativeHeight="999"');
  anchored[body]=strToU8(moved);
  await load(zipSync(anchored));
  await selectPicture();
  await button("그림 감싸기").click();
  await button("왼쪽만").click();
  await field("오른쪽 거리").fill("4");
  const left=await download();
  expect(left.xml).toContain('<wp:positionH relativeFrom="margin"><wp:posOffset>114300</wp:posOffset>');
  expect(left.xml).toContain('relativeHeight="999"');
  expect(left.xml).toContain('wrapText="left" distL="28575" distR="50800"');
  expect(left.xml).toContain(moved.match(/<wp:wrapPolygon[^]*?<\/wp:wrapPolygon>/)[0]);
  anchored[body]=strToU8(moved.replace('locked="0"','locked="1"'));
  await load(zipSync(anchored));
  await selectPicture();
  await button("그림 감싸기").click();
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("잠긴");
  expect(errors).toEqual([]);
});
