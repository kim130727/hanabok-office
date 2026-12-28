import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

test("DOCX-341~350 문단 간격 범위와 상속, 줄 높이 예외, 들여쓰기",async({page},info)=>{
  test.setTimeout(240000);
  page.setDefaultTimeout(22000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml";
  const style='<w:pStyle w:val="Normal"/>';
  const run='<w:r><w:rPr><w:b/></w:rPr><w:t>운영위원회 회의록</w:t></w:r>';
  const first='<w:p><w:pPr>'+style+'<w:spacing w:before="120" w:after="50" w:line="310" w:lineRule="exact"/>'+
    '<w:ind w:leftChars="200" w:hanging="120"/></w:pPr>'+run+'</w:p>';
  const second='<w:p><w:pPr>'+style+'</w:pPr><w:r><w:t>주요 안건과 의결 내용</w:t></w:r></w:p>';
  const third='<w:p><w:r><w:t>변경하지 않는 문단</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+first+second+third));
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"문단 간격 세부 설정"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("간격 적용 사본 저장");
  const open=async()=>{
    const menu=button("줄간격");
    await menu.focus();
    await menu.press("ArrowDown");
    const more=button("문단 간격 세부 설정");
    await more.press("Enter");
    await expect(pane).toBeVisible();
    await field("시작 문단").selectOption("0");
  };
  async function load(bytes){
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:75000});
    await page.locator("input[type=file]").first().setInputFiles({name:"spacing.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    await expect(page.locator(".layout-run-text").filter({hasText:"운영위원회"}).first()).toBeVisible({timeout:75000});
    await open();
  }
  async function copy(){
    const download=page.waitForEvent("download",{timeout:30000});
    await save.click();
    const bytes=await readFile(await (await download).path());
    const xml=strFromU8(unzipSync(bytes)[body]);
    const paras=xml.match(/<w:p(?: [^>]*)?>[^]*?<\/w:p>/g);
    return {bytes,paras};
  }
  await load(zipSync(parts));
  await expect(pane).toContainText("고정 15.5pt");
  await field("줄 높이 방식").selectOption("exact");
  await field("줄 높이").fill("0");
  await expect(save).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(pane).not.toBeVisible();
  await open();
  await expect(save).toBeDisabled();
  await field("끝 문단").selectOption("1");
  await field("줄 높이 방식").selectOption("auto");
  await field("줄 높이").fill("1.25");
  await field("직접 지정한 줄 높이 유지").check();
  await expect(pane.getByRole("status")).toContainText("1개 문단");
  await field("같은 스타일 간격 억제").selectOption("1");
  await field("자동 문단 앞 간격").selectOption("1");
  await field("자동 문단 뒤 간격").selectOption("0");
  await field("문단 격자 맞춤").selectOption("1");
  await field("왼쪽 들여쓰기 (pt)").fill("-12.5");
  await field("오른쪽 들여쓰기 (pt)").fill("6");
  await field("여백 내 정렬").selectOption("center");
  await expect(pane.getByRole("status")).toContainText("2개 문단");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-spacing";
  await pane.screenshot({path:prefix+".png"});
  const result=await copy();
  for (const p of result.paras.slice(0,2)) {
    for (const token of ['<w:contextualSpacing w:val="1"','w:beforeAutospacing="1"','w:afterAutospacing="0"',
      '<w:snapToGrid w:val="1"','w:left="-250"','w:right="120"','<w:jc w:val="center"']) expect(p).toContain(token);
    expect(p.indexOf("w:snapToGrid")).toBeLessThan(p.indexOf("w:spacing"));
    expect(p.indexOf("w:ind")).toBeLessThan(p.indexOf("w:contextualSpacing"));
  }
  expect(result.paras[0]).toContain('w:line="310"');
  expect(result.paras[0]).toContain('w:lineRule="exact"');
  expect(result.paras[0]).toContain('w:hanging="120"');
  expect(result.paras[0]).not.toContain("leftChars");
  expect(result.paras[0]).toContain('w:before="120"');
  expect(result.paras[0]).toContain(run);
  expect(result.paras[1]).toContain('w:line="300"');
  expect(result.paras[1]).toContain('w:lineRule="auto"');
  expect(result.paras[2]).toEqual(third);
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  await load(result.bytes);
  await expect(pane).toContainText("왼쪽 -12.5pt");
  await expect(pane).toContainText("고정 15.5pt");
  await field("시작 문단").selectOption("1");
  await expect(pane).toContainText("배수 1.25배");
  await field("문단 격자 맞춤").selectOption("inherit");
  await field("자동 문단 앞 간격").selectOption("inherit");
  await field("줄 높이 방식").selectOption("atLeast");
  await field("줄 높이").fill("18");
  await page.setViewportSize({width:480,height:740});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const minimum=await copy();
  expect(minimum.paras[1]).not.toMatch(/snapToGrid|beforeAutospacing/);
  expect(minimum.paras[1]).toContain('w:line="360"');
  expect(minimum.paras[1]).toContain('w:lineRule="atLeast"');
  await page.setViewportSize({width:1440,height:900});
  await open();
  await field("시작 문단").selectOption("2");
  await field("줄 높이 방식").selectOption("exact");
  await field("줄 높이").fill("13.5");
  const fixed=await copy();
  expect(fixed.paras[2]).toContain('<w:pPr><w:spacing w:line="270" w:lineRule="exact"');
  expect(errors).toEqual([]);
});
