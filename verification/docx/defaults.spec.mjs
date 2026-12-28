import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";

test("DOCX-321~330 기본값 상속·잠재 스타일·갤러리·서식 제한",async ({page},info)=>{
  test.setTimeout(200000);
  page.setDefaultTimeout(20000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const styles="word/styles.xml",body="word/document.xml",settings="word/settings.xml";
  const latent='<w:latentStyles w:defLockedState="0"><w:lsdException w:name="New Caption" w:semiHidden="1" w:uiPriority="55"/></w:latentStyles>';
  const explicit='<w:style w:type="paragraph" w:styleId="Fixed"><w:name w:val="고정 서식"/><w:rPr><w:sz w:val="42"/></w:rPr></w:style>';
  parts[styles]=strToU8(strFromU8(parts[styles]).replace("</w:docDefaults>","</w:docDefaults>"+latent)
    .replace("</w:styles>",explicit+"</w:styles>"));
  const sample='<w:p><w:r><w:t>기본값 확인</w:t></w:r></w:p>'+
    '<w:p><w:pPr><w:pStyle w:val="MissingPara"/></w:pPr><w:r><w:rPr><w:rStyle w:val="MissingChar"/><w:sz w:val="37"/></w:rPr><w:t>직접 지정</w:t></w:r></w:p>'+
    '<w:p><w:pPr><w:pStyle w:val="Fixed"/></w:pPr><w:r><w:t>고정 크기</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+sample));
  parts[settings]=strToU8(strFromU8(parts[settings]).replace('<w:defaultTabStop w:val="720"/>','<w:trackRevisions w:val="0"/><w:doNotHyphenateInCaps/>'));
  const pane=page.getByRole("dialog",{name:"스타일 관리"});
  const button=name=>page.getByRole("button",{name,exact:true});
  const field=name=>pane.getByLabel(name,{exact:true});
  async function open(){
    await button("스타일 목록").click();
    await button("스타일 관리").click();
    await expect(pane).toBeVisible();
  }
  async function load(buffer){
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:75000});
    await page.locator("input[type=file]").first().setInputFiles({name:"defaults.docx",mimeType:"application/octet-stream",buffer});
    await expect(page.locator(".layout-run-text").filter({hasText:"기본값 확인"}).first()).toBeVisible({timeout:75000});
    await open();
    await button("문서 기본값").click();
  }
  async function save(){
    const event=page.waitForEvent("download");
    await button("스타일 적용 사본 저장").click();
    const bytes=await readFile(await (await event).path());
    return {bytes,xml:unzipSync(bytes)};
  }
  await load(Buffer.from(zipSync(parts)));
  await field("글자 크기").fill("20");
  await page.keyboard.press("Escape");
  await expect(pane).not.toBeVisible();
  await open();
  await button("문서 기본값").click();
  await expect(field("글자 크기")).toHaveValue("");
  await field("기본 글꼴").fill("Arial");
  await field("글자 크기").fill("13.5");
  await field("문단 앞 간격").fill("0");
  await field("문단 뒤 간격").fill("6");
  await field("줄 높이").fill("1.5");
  await field("없는 스타일 참조 2곳에 기본값 적용").check();
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-defaults";
  await pane.screenshot({path:prefix+".png"});
  await button("갤러리").click();
  await field("잠재 스타일").selectOption("New Caption");
  await button("활성화").click();
  await expect(field("스타일 이름")).toHaveValue("New Caption");
  await field("스타일 잠금").check();
  await button("갤러리").click();
  await button("New Caption 위로").click();
  await button("Title 갤러리에서 제거").click();
  await page.setViewportSize({width:480,height:740});
  expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  const first=await save();
  const styleXml=strFromU8(first.xml[styles]);
  const defaults=styleXml.match(/<w:docDefaults>[^]*?<\/w:docDefaults>/)[0];
  for (const attr of ['w:ascii="Arial"','w:eastAsia="Arial"','<w:sz w:val="27"','w:before="0"',
    'w:after="120"','w:line="360"','w:lineRule="auto"']) expect(defaults).toContain(attr);
  const original=strFromU8(first.xml[body]);
  expect(original).not.toMatch(/MissingPara|MissingChar/);
  expect(original).toContain('w:val="Fixed"');
  expect(original).toContain('<w:sz w:val="37"');
  expect(styleXml).toContain('<w:sz w:val="42"');
  expect(styleXml).toContain('w:styleId="NewCaption"');
  expect(styleXml).toContain('<w:locked w:val="1"');
  expect(strFromU8(first.xml[settings])).not.toContain("documentProtection");
  await expect(page.getByText("v1",{exact:true}).first()).toBeVisible();
  await page.setViewportSize({width:1440,height:900});
  await load(first.bytes);
  await expect(field("글자 크기")).toHaveAttribute("placeholder","13.5");
  await expect(field("줄 높이")).toHaveAttribute("placeholder","1.5");
  await expect(field("기본 글꼴")).toHaveAttribute("placeholder","Arial");
  await button("갤러리").click();
  await expect(button("Title 갤러리에서 제거")).toHaveCount(0);
  await expect(pane.getByRole("list",{name:"스타일 갤러리"}).getByRole("listitem").first()).toContainText("New Caption");
  await button("New Caption").click();
  await expect(field("스타일 잠금")).toBeChecked();
  await button("문서 기본값").click();
  await field("사본에 서식 제한 적용").check();
  const restricted=await save();
  const protection=strFromU8(restricted.xml[settings]);
  expect(protection).toContain('<w:documentProtection');
  expect(protection.indexOf("<w:trackRevisions")).toBeLessThan(protection.indexOf("<w:documentProtection"));
  expect(protection.indexOf("<w:documentProtection")).toBeLessThan(protection.indexOf("<w:doNotHyphenateInCaps"));
  expect(protection).toContain('w:formatting="1"');
  expect(protection).toContain('w:enforcement="1"');
  expect(errors).toEqual([]);
});
