import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {identify,maxBytes,differs,reset,cropUnits}=await importTsModule("src/adapters/office/docxPictureFormat.ts");

test("DOCX-481~484 파일 확장자 대신 내용으로 표시 방식 선택",()=>{
  assert.equal(identify(Uint8Array.of(137,80,78,71,13,10,26,10)),"png");
  assert.equal(identify(Uint8Array.of(255,216,255,224)),"jpeg");
  for (const s of ["GIF87a","GIF89a"]) assert.equal(identify(Buffer.from(s)),"gif");
  assert.equal(identify(Buffer.from("  <svg/>")),"svg");
  for (const data of [Buffer.alloc(0),Buffer.from("abc.png"),Buffer.alloc(maxBytes+1)]) assert.throws(()=>identify(data));
});
test("DOCX-485 EMF 서명과 선언 길이 확인",()=>{
  const file=Buffer.alloc(108);
  file.writeUInt32LE(1);file.write(" EMF",40);
  assert.throws(()=>identify(file));
  file.writeUInt32LE(file.length,48);
  assert.equal(identify(file),"emf");
  assert.throws(()=>identify(file.subarray(0,87)));
});
test("DOCX-486~487 반전은 좌우와 상하를 독립적으로 적용",()=>{
  for (const key of ["flipH","flipV"]) assert.equal(differs(reset,{...reset,[key]:true}),true);
  assert.equal(differs(reset,reset),false);
});
test("DOCX-488~489 좌우 상하 비율의 천분의 일 퍼센트 변환과 경계",()=>{
  const crop={l:"12.345",r:"0.001",t:"99.999",b:"0"};
  assert.deepEqual(cropUnits(crop),{l:12345,r:1,t:99999,b:0});
  for (const v of ["","-1","0.0001","1e2","NaN","100","87.655"]) assert.throws(()=>cropUnits({...crop,r:v}));
  assert.throws(()=>cropUnits({...crop,b:"0.001"}));
});
test("DOCX-490 재설정과 동등한 비율은 변경으로 취급하지 않음",()=>{
  assert.equal(differs(reset,{...reset,crop:{...reset.crop,l:"0.00"}}),false);
  assert.equal(differs({...reset,crop:{...reset.crop,t:"1"}},reset),true);
});

import {vectorPixels,pairedOriginals} from "../../src/adapters/office/docxVector.js";
test("DOCX-484 SVG 크기, 외부 참조, 이벤트와 선언 제한",()=>{
  const svg=(content="",width=80)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="40">'+content+'</svg>');
  assert.equal(vectorPixels(svg('<rect width="5" height="5"/>'),"svg"),3200);
  for (const s of [svg("",8193),svg("<script/>"),svg('<path onload="x"/>'),svg('<path fill="url(foo)"/>'),
    svg("<image/>"),Buffer.from("<!DOCTYPE svg><svg/>")]) assert.equal(vectorPixels(s,"svg"),0);
});
test("DOCX-485 EMF 크기와 레코드 범위 확인",()=>{
  const bytes=Buffer.alloc(108);
  for (const [k,v] of [[0,1],[4,88],[16,20],[20,10],[48,108],[52,2],[88,14],[92,20]]) bytes.writeUInt32LE(v,k);
  bytes.write(" EMF",40);
  assert.equal(vectorPixels(bytes,"emf"),231);
  bytes.writeUInt32LE(0,92);
  assert.equal(vectorPixels(bytes,"emf"),0);
  bytes.writeUInt32LE(20,92);bytes.writeUInt32LE(99999,16);
  assert.equal(vectorPixels(bytes,"emf"),0);
});
test("DOCX-484~485 PNG 대체 표시 없는 벡터 원본과 직접 참조 거부",()=>{
  const targets=new Map([["r1","a.png"],["r2","b.svg"]]);
  const types=new Map([["a.png","image/png"],["b.svg","image/svg+xml"]]);
  const xml='<a:blip xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="r1">'+
    '<asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="r2"/></a:blip>';
  assert.deepEqual([...pairedOriginals(xml,targets,types)],["b.svg"]);
  assert.equal(pairedOriginals(xml.replace("r1","r2"),targets,types).size,0);
  assert.equal(pairedOriginals(xml.replace("r1","missing"),targets,types).size,0);
});
