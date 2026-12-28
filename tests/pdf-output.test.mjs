import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import ts from "typescript";
import {PDFDocument,PDFName} from "pdf-lib";

const src=await readFile(new URL("../src/adapters/office/pdfOutput.ts",import.meta.url),"utf8");
const code=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
  .outputText.replace(/import\("([^"]+)"\)/g,(_,pkg)=>'import("'+import.meta.resolve(pkg)+'")');
const {buildSlidePdf,outputOrder,placement,embeddingPolicy}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const options={title:"예배",author:"테스트",subject:"주제",perPage:1,range:"3-1,2,5",paper:"auto",scale:100,quality:2,reverse:false};
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64");

test("CORE-252~253 임베딩 플래그 진단과 잘린 글꼴",()=>{
  const bytes=new Uint8Array(40);
  const view=new DataView(bytes.buffer);
  view.setUint16(4,1);
  view.setUint32(12,0x4f532f32);
  view.setUint32(20,28);
  view.setUint32(24,12);
  for(const [flags,label] of [[2,"임베딩 제한"],[4,"미리보기·인쇄"],[8,"편집 가능"],[0x200,"비트맵만 허용"]]){
    view.setUint16(36,flags);
    assert.equal(embeddingPolicy(bytes),label);
  }
  assert.equal(embeddingPolicy(bytes.slice(0,39)),"확인 불가");
  assert.equal(embeddingPolicy(null),"확인 불가");
});

test("CORE-251·254~256·260 PDF 출력 순서, 배치, 메타데이터와 진행률",async()=>{
  assert.deepEqual(outputOrder(options.range,5,true),[4,0,1,2]);
  for(const range of ["0","2-8","1,,3","-1","1,abc"]) assert.throws(()=>outputOrder(range,5));
  for(const scale of [0,101,NaN]) assert.throws(()=>placement({...options,scale},720,405,0));
  for(const perPage of [1,2,4,6]){
    const indices=[],progress=[];
    const result=await buildSlidePdf({...options,perPage},{width:720,height:405,count:5,
      render:async(index,quality)=>{indices.push(index);assert.equal(quality,2);return png;}},
      new AbortController().signal,(done,total)=>{assert.equal(total,4);progress.push(done);});
    assert.deepEqual(indices,[2,1,0,4]);
    assert.deepEqual(progress,[0,1,2,3,4]);
    const pdf=await PDFDocument.load(result.bytes);
    assert.equal(pdf.getPageCount(),Math.ceil(4/perPage));
    assert.equal(pdf.getTitle(),options.title);
    const page=pdf.getPage(0);
    assert.equal(page.node.Resources().lookup(PDFName.of("Font")).keys().length,0);
    for(let i=0;i<perPage;i++){
      const {box,pageW,pageH}=placement({...options,perPage,scale:75},720,405,i);
      assert.ok(box.x>=0 && box.y>=0 && box.x+box.width<=pageW && box.y+box.height<=pageH);
      assert.ok(Math.abs(box.width/box.height-720/405)<0.0001);
    }
  }
});

test("CORE-257~259 중단과 렌더링 오류 때 부분 PDF를 반환하지 않음",async()=>{
  const ctrl=new AbortController();
  const source={width:720,height:405,count:5,render:async()=>png};
  await assert.rejects(buildSlidePdf(options,source,ctrl.signal,n=>{if(n===1) ctrl.abort();}),{name:"AbortError"});
  await assert.rejects(buildSlidePdf(options,{...source,render:async()=>{throw Error("출력 실패");}},new AbortController().signal,()=>{}),/출력 실패/);
});
