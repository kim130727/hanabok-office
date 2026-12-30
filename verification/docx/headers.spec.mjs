import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("DOCX-391~400 구역별 머리글·바닥글과 관계 보존",async({page},info)=>{
  test.setTimeout(310000);
  page.setDefaultTimeout(30000);
  await page.route(/^https?:/,r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const body="word/document.xml",rels="word/_rels/document.xml.rels",ct="[Content_Types].xml";
  const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const R="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const references=["header","footer"].map(k=>'<w:'+k+'Reference w:type="default" r:id="id'+k+'"/>').join("");
  const first='<w:p><w:pPr><w:sectPr>'+references+'</w:sectPr></w:pPr><w:r><w:t>검토 표지</w:t></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+first));
  for(const kind of ["header","footer"]) {
    const tag=kind==="header"?"hdr":"ftr",name=kind+"1.xml";
    const num=kind==="header"?'<w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple>':
      '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>';
    parts["word/"+name]=strToU8('<w:'+tag+' xmlns:w="'+W+'" xmlns:r="'+R+'"><w:p><w:hyperlink r:id="site"><w:r><w:t>공식 안내</w:t></w:r></w:hyperlink><w:r><w:t>문서 123</w:t></w:r>'+num+'<w:fldSimple w:instr=" NUMPAGES "><w:r><w:t>2</w:t></w:r></w:fldSimple></w:p></w:'+tag+'>');
    parts["word/_rels/"+name+".rels"]=strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="site" Type="'+R+'/hyperlink" TargetMode="External" Target="https://example.org/old"/></Relationships>');
    parts[ct]=strToU8(strFromU8(parts[ct]).replace("</Types>",'<Override PartName="/word/'+name+'" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.'+kind+'+xml"/></Types>'));
    parts[rels]=strToU8(strFromU8(parts[rels]).replace("</Relationships>",'<Relationship Id="id'+kind+'" Type="'+R+'/'+kind+'" Target="'+name+'"/></Relationships>'));
  }
  const button=name=>page.getByRole("button",{name,exact:true});
  const pane=page.getByRole("dialog",{name:"머리글·바닥글 설정"});
  const field=name=>pane.getByLabel(name,{exact:true});
  const save=button("머리글·바닥글 사본 저장");
  async function open(kind="header",action="image",index=1) {
    await button("머리글·바닥글").press("Enter");
    await expect(pane).toBeVisible();
    await field("구역").selectOption(String(index));
    if(kind==="footer") await field("편집 영역").selectOption(kind);
    await field("작업").selectOption(action);
  }
  async function load(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded",timeout:75000});
    await page.locator("input[type=file]").first().setInputFiles({name:"headers.docx",mimeType:"application/octet-stream",buffer:Buffer.from(bytes)});
    await expect(page.locator(".layout-run-text").first()).toBeVisible({timeout:75000});
    await page.getByText("삽입",{exact:true}).first().click();
  }
  async function download() {
    const event=page.waitForEvent("download",{timeout:35000});
    await save.click();
    const bytes=await readFile(await (await event).path());
    await expect(pane).toHaveCount(0);
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    const files=unzipSync(bytes),xml=k=>strFromU8(files[k]);
    if (xml(body).includes("검토 표지")) for (const p of ["word/header1.xml","word/footer1.xml","word/footnotes.xml","word/_rels/header1.xml.rels"])
      expect(xml(p)).toEqual(strFromU8(parts[p]));
    function story(kind,type="default",index=1){
      const section=xml(body).match(/<w:sectPr>[^]*?<\/w:sectPr>/g)[index];
      const id=section.match(new RegExp('<w:'+kind+'Reference w:type="'+type+'" r:id="([^"]+)"'))[1];
      const name=xml(rels).match(new RegExp('<Relationship [^>]*Id="'+id+'"[^>]*Target="([^"]+)"'))[1];
      const local="word/_rels/"+name+".rels";
      return {data:xml("word/"+name),rels:files[local]?xml(local):""};
    }
    return {story,bytes,xml,files};
  }
  await load(zipSync(parts));
  await open();
  await field("너비").fill("144");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await expect(field("너비")).toHaveValue("96");
  await field("적용할 쪽").selectOption("odd");
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64");
  await field("머리글 이미지").setInputFiles({name:"logo.png",mimeType:"image/png",buffer:png});
  await field("대체 텍스트").fill("로고");
  await expect(save).toBeEnabled();
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-headers";
  await pane.screenshot({path:prefix+".png"});
  const image=await download(),header=image.story("header");
  expect(header.data).toContain("1219200");
  expect(header.data).toContain('descr="로고"');
  expect(header.rels).toContain("https://example.org/old");
  const media=header.rels.match(/Target="(media\/[^"]+\.png)"/)[1];
  expect(Buffer.from(image.files["word/"+media])).toEqual(png);
  expect(image.story("header","even").data).not.toContain("drawing");
  expect(image.xml("word/settings.xml")).toContain('w:evenAndOddHeaders w:val="1"');
  await open("header","field");
  await field("머리글 필드").selectOption("TITLE");
  expect((await download()).story("header").data).toContain('w:instr=" TITLE "');
  await open("header","hide");
  const hidden=await download();
  for (const kind of ["header","footer"]) {
    const data=hidden.story(kind,"first").data;
    expect(data).not.toContain(" PAGE ");
    expect(data).toContain(" NUMPAGES ");
    expect(data).toContain("문서 123");
  }
  expect(hidden.xml(body)).toContain('w:titlePg w:val="1"');
  for (const kind of ["header","footer"]) {
    await open(kind,"link");
    await field("대상 링크").selectOption("0");
    await field("웹 주소").fill("javascript:void(0)");
    await expect(save).toBeDisabled();
    await field("웹 주소").fill("https://example.org/"+kind);
    const link=(await download()).story(kind);
    expect(link.data).toContain('r:id="rIdStory1"');
    expect(link.rels).toContain('Target="https://example.org/'+kind+'"');
  }
  await open("footer","text");
  await field("적용할 쪽").selectOption("even");
  await field("표시 문구").fill("검토 & 배포");
  expect((await download()).story("footer","even").data).toContain("검토 &amp; 배포");
  for (const action of ["table","tabs"]) {
    await open("footer",action);
    for (const label of ["왼쪽","가운데","오른쪽"]) await field(label).fill(label+" 문구");
    if(action==="tabs") {
      await page.setViewportSize({width:480,height:740});
      expect(await pane.evaluate(p=>p.scrollWidth<=p.clientWidth)).toBe(true);
      await pane.screenshot({path:prefix+"-narrow.png"});
    }
    const data=(await download()).story("footer").data;
    if(action==="table") expect(data.match(/<w:tc>/g)).toHaveLength(3);
    else expect(data).toContain('<w:tab w:val="right" w:pos="9026"');
  }
  await page.setViewportSize({width:1440,height:900});
  await open("footer","previous");
  await field("이전 구역 내용 사용").uncheck();
  const independent=(await download()).story("footer");
  expect(independent.data).toContain("문서 123");
  expect(independent.rels).toContain("https://example.org/old");
  await open("header","remove",0);
  const removed=await download();
  for(const slot of ["default","first","even"]) expect(removed.story("header",slot,0).data).not.toContain("문서 123");
  expect(removed.story("header").data).toContain("문서 123");
  await load(image.bytes);
  await open("header","field");
  await expect(pane.getByText(/이미지 1 ·/)).toBeVisible();
  await field("작업").selectOption("previous");
  await field("이전 구역 내용 사용").check();
  const joined=await download();
  expect(joined.xml(body).split("</w:sectPr>")[1]).not.toContain('<w:headerReference w:type="default"');
  const blank=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  await load(zipSync(blank));
  await open("header","field",0);
  const created=await download();
  expect(created.story("header","default",0).data).toContain('w:instr=" PAGE "');
  await load(created.bytes);
  await open("header","hide",0);
  const cover=await download();
  expect(cover.story("header","first",0).data).not.toContain(" PAGE ");
  expect(cover.story("header","default",0).data).toContain(" PAGE ");
  expect(errors).toEqual([]);
});
