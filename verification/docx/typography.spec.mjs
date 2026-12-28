import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

test("DOCX-301~310 미리보기 좌표, 선택 조판, 재열기와 서식 지우기",async ({page},info)=>{
  test.setTimeout(220000);
  page.setDefaultTimeout(25000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const part="word/document.xml";
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const props='<w:rPr><w:rFonts w:ascii="Arial"/><w:b/><w:sz w:val="24"/><w:u w:val="single"/></w:rPr>';
  const sample='<w:p><w:r>'+props+'<w:t>AV 12가나다</w:t></w:r></w:p>';
  parts[part]=strToU8(strFromU8(parts[part]).replace("<w:body>","<w:body>"+sample));
  const button=name=>page.getByRole("button",{name,exact:true});
  const dialog=page.getByRole("dialog",{name:"고급 문자 조판"});
  const input=name=>dialog.getByLabel(name,{exact:true});
  const preview=dialog.locator('[data-preview="typography"]');
  async function open(){
    await button("글꼴 목록").click();
    await button("고급 문자 조판").click();
    await expect(dialog).toBeVisible();
  }
  async function load(buffer,text){
    await page.goto("/");
    await page.locator("input[type=file]").first().setInputFiles({name:"type.docx",mimeType:"application/octet-stream",buffer});
    const line=page.locator(".layout-run-text").filter({hasText:text}).first();
    await expect(line).toBeVisible({timeout:75000});
    await expect.poll(async()=>{
      const box=await line.boundingBox();
      if (!box) return false;
      await page.mouse.click(box.x+2,box.y+box.height/2);
      return page.evaluate(()=>document.activeElement?.tagName==="TEXTAREA");
    }).toBe(true);
    await page.keyboard.press("Home");
  }
  async function save(){
    const event=page.waitForEvent("download");
    await button("조판 적용 사본 저장").click();
    const buffer=await readFile(await (await event).path());
    const xml=strFromU8(unzipSync(buffer)[part]);
    return {buffer,runs:xml.match(/<w:r\b[^>]*>[^]*?<\/w:r>/g)};
  }
  await load(Buffer.from(zipSync(parts)),"AV 12");
  await open();
  await input("자간").fill("1");
  await page.keyboard.press("Escape");
  await expect.poll(()=>page.evaluate(()=>document.activeElement?.tagName)).toBe("TEXTAREA");
  for(let i=0;i<5;i++) await page.keyboard.press("Shift+ArrowRight");
  await open();
  await expect(preview).toHaveText("AV 12");
  await expect(input("자간")).toHaveValue("");
  await input("자간").fill("-0.75");
  await input("커닝 시작 크기").fill("11.5");
  await input("장평").fill("80");
  const top=async()=> (await preview.boundingBox()).y;
  await input("문자 폭 변환").selectOption("full");
  const atBaseline=await top();
  await input("기준선 이동").fill("3");
  expect(atBaseline-await top()).toBeCloseTo(4,1);
  await input("기본 언어").fill("en-us");
  await input("동아시아 언어").fill("ko-KR");
  await input("양방향 언어").fill("ar-SA");
  await expect(preview).toHaveText("ＡＶ　１２");
  await expect(preview).toHaveCSS("letter-spacing","-1px");
  await expect(preview).toHaveCSS("font-kerning","normal");
  await expect(preview).toHaveCSS("transform","matrix(0.8, 0, 0, 1, 0, -4)");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-typography";
  await dialog.screenshot({path:prefix+".png"});
  await page.setViewportSize({width:480,height:740});
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await dialog.screenshot({path:prefix+"-narrow.png"});
  const first=await save();
  for (const prop of ['<w:spacing w:val="-15"','<w:kern w:val="23"','<w:w w:val="80"','<w:position w:val="6"',
    'w:val="en-US"','w:eastAsia="ko-KR"','w:bidi="ar-SA"',">ＡＶ　１２</w:t>"]) expect(first.runs[0]).toContain(prop);
  expect(first.runs[1]).toContain("가나다");
  expect(first.runs[1]).not.toContain("w:spacing");
  await page.setViewportSize({width:1440,height:900});
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  await load(first.buffer,"ＡＶ");
  await open();
  await expect(input("기준선 이동")).toHaveAttribute("placeholder","3");
  await expect(input("기본 언어")).toHaveAttribute("placeholder","en-US");
  await input("자간").fill("1.5");
  await input("장평").fill("125");
  await input("기준선 이동").fill("0");
  const neutral=await top();
  await input("기준선 이동").fill("-1.5");
  expect(await top()-neutral).toBeCloseTo(2,1);
  await input("문자 폭 변환").selectOption("half");
  await expect(preview).toHaveCSS("transform","matrix(1.25, 0, 0, 1, 0, 2)");
  const second=await save();
  for(const prop of ['<w:spacing w:val="30"','<w:w w:val="125"','<w:position w:val="-3"','w:val="en-US"',">AV 12</w:t>"])
    expect(second.runs[0]).toContain(prop);
  await load(second.buffer,"AV 12");
  await open();
  await input("고급 문자 서식 지우기").check();
  const final=await save();
  expect(final.runs[0]).not.toMatch(/<w:(spacing|kern|position|w|lang)\b/);
  expect(final.runs[0]).toContain('w:ascii="Arial"');
  expect(final.runs[0]).toContain('w:val="single"');
  expect(final.runs[0]).toContain(">AV 12</w:t>");
  expect(errors).toEqual([]);
});
