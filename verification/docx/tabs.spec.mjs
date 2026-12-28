import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

test("DOCX-351~360 탭 정지점 편집·상속·채움선과 문서 기본값",async({page},info)=>{
  test.setTimeout(240000);
  page.setDefaultTimeout(22000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml",styles="word/styles.xml",settings="word/settings.xml";
  const base='<w:style w:type="paragraph" w:styleId="BaseTabs"><w:name w:val="기준 탭"/>'+
    '<w:pPr><w:tabs><w:tab w:val="left" w:pos="360"/></w:tabs></w:pPr></w:style>';
  const child='<w:style w:type="paragraph" w:styleId="Invoice"><w:name w:val="명세"/><w:basedOn w:val="BaseTabs"/></w:style>';
  parts[styles]=strToU8(strFromU8(parts[styles]).replace("</w:styles>",base+child+"</w:styles>"));
  const row='<w:p><w:pPr><w:pStyle w:val="Invoice"/><w:spacing w:after="100"/></w:pPr>'+
    '<w:r><w:t>회의 자료비</w:t><w:tab/><w:t>123.45</w:t></w:r></w:p>';
  const sibling=row.replace("회의 자료비","교통비");
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+row+sibling));
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"탭 정지점"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("탭 적용 사본 저장");
  async function open(){
    await button("줄간격").press("ArrowDown");
    await button("탭 정지점").press("Enter");
    await expect(pane).toBeVisible();
    await field("대상 문단").selectOption("0");
    await expect(field("대상 문단").locator("option:checked")).toContainText("회의 자료비");
  }
  async function load(bytes){
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:75000});
    await page.locator("input[type=file]").first().setInputFiles({name:"tabs.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    await expect(page.locator(".layout-run-text").filter({hasText:"회의 자료비"}).first()).toBeVisible({timeout:75000});
    await open();
  }
  async function add(pos,align,leader){
    await field("탭 위치").fill(pos);
    await field("탭 정렬").selectOption(align);
    if (leader) await field("채움선").selectOption(leader);
    await button("탭 추가").click();
  }
  async function copy(){
    const file=page.waitForEvent("download",{timeout:30000});
    await save.click();
    const bytes=await readFile(await (await file).path());
    return {bytes,files:unzipSync(bytes)};
  }
  await load(zipSync(parts));
  await add("36","right","dot");
  await page.keyboard.press("Escape");
  await expect(pane).not.toBeVisible();
  await open();
  await expect(save).toBeDisabled();
  await expect(button("36pt 수정")).toHaveCount(0);
  await button("18pt 상속 지우기").click();
  await add("36","right","dot");
  await add("48","bar");
  await add("72","center","hyphen");
  await add("120","decimal","underscore");
  await button("36pt 수정").click();
  await field("탭 위치").fill("48");
  await button("수정 적용").click();
  await expect(pane.getByRole("alert")).toContainText("이미 탭");
  await field("탭 위치").fill("42");
  await button("수정 적용").click();
  await field("기본 탭 간격").fill("24.5");
  await field("소수점 기준").selectOption("de-DE");
  await expect(pane).toContainText("123,45");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-tabs";
  await pane.screenshot({path:prefix+".png"});
  const result=await copy();
  const xml=strFromU8(result.files[body]),prefs=strFromU8(result.files[settings]);
  const tabs=xml.match(/<w:tabs>(.*?)<\/w:tabs>/)[1];
  const stops=tabs.match(/<w:tab .*?\/>/g);
  expect(stops).toHaveLength(5);
  for (const [i,[pos,align,leader]] of [[360,"clear"],[840,"right","dot"],[960,"bar"],[1440,"center","hyphen"],[2400,"decimal","underscore"]].entries()) {
    expect(stops[i]).toContain('w:pos="'+pos+'"');
    expect(stops[i]).toContain('w:val="'+align+'"');
    if (leader) expect(stops[i]).toContain('w:leader="'+leader+'"');
    else expect(stops[i]).not.toContain("w:leader");
  }
  expect(xml).toContain(sibling);
  expect(xml).toContain("<w:tab/><w:t>123.45</w:t>");
  expect(xml.indexOf("<w:tabs>")).toBeLessThan(xml.indexOf("<w:spacing"));
  expect(strFromU8(result.files[styles])).toContain(base+child);
  expect(prefs).toContain('<w:defaultTabStop w:val="490"');
  expect(prefs).toContain('<w:decimalSymbol w:val=","');
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  await load(result.bytes);
  await expect(field("기본 탭 간격")).toHaveAttribute("placeholder","24.5");
  await expect(pane).toContainText("123,45");
  await expect(button("42pt 수정")).toBeVisible();
  await field("대상 문단").selectOption("1");
  await expect(button("18pt 상속 지우기")).toBeVisible();
  await field("대상 문단").selectOption("0");
  await button("18pt 상속 복원").click();
  await button("72pt 삭제").click();
  await page.setViewportSize({width:480,height:740});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await button("120pt 수정").click();
  await pane.screenshot({path:prefix+"-narrow.png"});
  await button("입력 취소").click();
  const again=await copy();
  const updated=strFromU8(again.files[body]).match(/<w:tabs>(.*?)<\/w:tabs>/)[1];
  expect(updated).not.toMatch(/w:pos="(360|1440)"/);
  expect(updated).toContain('w:pos="840"');
  // A document without settings needs both a new relationship and content type.
  await page.setViewportSize({width:1440,height:900});
  const rels="word/_rels/document.xml.rels",types="[Content_Types].xml";
  delete parts[settings];
  parts[rels]=strToU8(strFromU8(parts[rels]).replace(/<Relationship\b[^>]*Target="settings.xml"[^>]*\/>/g,""));
  parts[types]=strToU8(strFromU8(parts[types]).replace(/<Override\b[^>]*PartName="\/word\/settings.xml"[^>]*\/>/g,""));
  await load(zipSync(parts));
  await field("기본 탭 간격").fill("30");
  const fresh=await copy();
  expect(strFromU8(fresh.files[settings])).toContain('w:val="600"');
  expect(strFromU8(fresh.files[rels])).toContain('Target="settings.xml"');
  expect(strFromU8(fresh.files[types])).toContain('PartName="/word/settings.xml"');
  expect(strFromU8(fresh.files[body])).toContain(row+sibling);
  expect(errors).toEqual([]);
});
