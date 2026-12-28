import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

test("DOCX-331~340 수준별 번호, 기호, 그림과 공유 목록 보존",async({page},info)=>{
  test.setTimeout(210000);
  page.setDefaultTimeout(18000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const part="word/numbering.xml",body="word/document.xml";
  const second='<w:num w:numId="8"><w:abstractNumId w:val="1"/></w:num>';
  parts[part]=strToU8(strFromU8(parts[part]).replace("</w:numbering>",second+"</w:numbering>"));
  function paragraph(id,depth,text) {
    return '<w:p><w:pPr><w:numPr><w:ilvl w:val="'+depth+'"/><w:numId w:val="'+id+'"/></w:numPr></w:pPr>'+
      '<w:r><w:t>'+text+'</w:t></w:r></w:p>';
  }
  parts[body]=strToU8(strFromU8(parts[body]).replace("</w:tbl>","</w:tbl>"+
    paragraph(1,1,"회의 참석 및 의결")+paragraph(1,2,"안건 검토")+paragraph(1,3,"세부 사항")+paragraph(8,0,"공유 목록")));
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"고급 목록 번호"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const depth=n=>field("목록 수준").selectOption(String(n));
  const mode=m=>field("번호 형식").selectOption(m);
  const open=async()=>{
    const menu=button("번호 매기기 옵션");
    await menu.focus();
    await menu.press("ArrowDown");
    await expect(button("고급 목록 번호")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(pane).toBeVisible();
  };
  async function load(bytes){
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:75000});
    await page.locator("input[type=file]").first().setInputFiles({name:"list.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    await expect(page.locator(".layout-run-text").filter({hasText:"항목 1"}).first()).toBeVisible({timeout:75000});
    await open();
  }
  await load(zipSync(parts));
  await mode("decimal");
  await field("시작 번호").fill("4");
  await page.keyboard.press("Escape");
  await expect(pane).not.toBeVisible();
  await open();
  await expect(field("번호 형식")).toHaveValue("");
  await expect(field("대상 목록")).toHaveValue("1");
  await mode("decimal");
  await field("시작 번호").fill("7");
  await button("1부터 시작").click();
  await expect(field("시작 번호")).toHaveValue("1");
  await depth(1);
  await mode("legal");
  await field("시작 번호").fill("3");
  await field("다시 시작할 기준").selectOption("1");
  await field("번호 접두사").fill("제");
  await field("번호 접미사").fill("조");
  await field("번호 정렬").selectOption("right");
  await field("텍스트 탭").fill("48");
  await expect(pane.getByText("제1.3조",{exact:true})).toBeVisible();
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-lists";
  await pane.screenshot({path:prefix+".png"});
  await depth(2);
  await mode("symbol");
  await field("글머리 기호").fill("※");
  await depth(3);
  await mode("picture");
  const save=button("목록 적용 사본 저장");
  await expect(save).toBeDisabled();
  const png=Buffer.from(await page.evaluate(()=>{
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=24;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#1364c9";
    ctx.beginPath();
    ctx.arc(12,12,10,0,Math.PI*2);
    ctx.fill();
    return canvas.toDataURL().split(",")[1];
  }),"base64");
  await field("그림 선택").setInputFiles({name:"bullet.png",mimeType:"image/png",buffer:png});
  await expect(pane.getByRole("img",{name:"선택한 그림 글머리"})).toBeVisible();
  await page.setViewportSize({width:480,height:740});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const download=page.waitForEvent("download",{timeout:25000});
  await save.click();
  const bytes=await readFile(await (await download).path());
  const result=unzipSync(bytes);
  const xml=strFromU8(result[part]);
  expect(xml).toContain(second);
  expect(xml.match(/<w:abstractNum [^]*?<\/w:abstractNum>/)[0]).toEqual(strFromU8(parts[part]).match(/<w:abstractNum [^]*?<\/w:abstractNum>/)[0]);
  for (const token of ['<w:startOverride w:val="3"','<w:lvlRestart w:val="1"','<w:isLgl w:val="1"',
    'w:val="제%1.%2조"','w:val="※"','<w:lvlJc w:val="right"','w:pos="960"','<w:lvlPicBulletId','<v:imagedata'])
    expect(xml).toContain(token);
  expect(strFromU8(result[body])).toContain("공유 목록");
  expect(strFromU8(result["word/_rels/numbering.xml.rels"])).toContain('Target="media/bullet1.png"');
  expect(strFromU8(result["[Content_Types].xml"])).toContain('PartName="/word/media/bullet1.png"');
  expect(Buffer.from(result["word/media/bullet1.png"]).equals(png)).toBe(true);
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  await page.setViewportSize({width:1440,height:900});
  await load(bytes);
  await depth(1);
  await expect(field("시작 번호")).toHaveValue("3");
  await expect(field("번호 접두사")).toHaveValue("제");
  await expect(field("텍스트 탭")).toHaveValue("48");
  await expect(field("번호 정렬")).toHaveValue("right");
  await depth(2);
  await expect(pane.getByText("※",{exact:true})).toBeVisible();
  await depth(3);
  await expect(field("번호 형식")).toContainText("현재 형식 유지 · 그림");
  await field("대상 목록").selectOption("8");
  await expect(field("번호 형식")).toContainText("현재 형식 유지 · 기호");
  expect(errors).toEqual([]);
});
