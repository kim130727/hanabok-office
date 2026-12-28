import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {numberPattern,previewLevel,validateLevel,checkPng,levelKey}=await importTsModule("src/adapters/office/docxListLevels.ts");
const level={id:"3",depth:2,format:"decimal",pattern:"제%1-%3조"};

test("DOCX-331~333 시작 번호와 상위 수준의 경계 검사",()=>{
  for (const start of ["1","0","999999999"]) assert.equal(validateLevel(level,{start}),"");
  for (const start of ["","-1","3.5","1000000000"]) assert.ok(validateLevel(level,{start}));
  for (const restart of ["0","1","2"]) assert.equal(validateLevel(level,{restart}),"");
  assert.ok(validateLevel(level,{restart:"3"}));
  assert.ok(validateLevel({...level,depth:0},{restart:"0"}));
  assert.notEqual(levelKey(level),levelKey({...level,id:"4"}));
});

test("DOCX-334,337~338 법률 번호와 접사 편집에서 수준 참조 유지",()=>{
  assert.equal(numberPattern(level,{mode:"legal"}).pattern,"%1.%2.%3.");
  assert.equal(numberPattern(level,{suffix:")"}).pattern,"제%1-%3)");
  assert.equal(numberPattern(level,{prefix:""}).pattern,"%1-%3조");
  assert.equal(previewLevel(level,{mode:"legal",suffix:"항"},["3","4","5"]),"3.4.5항");
  assert.ok(validateLevel(level,{prefix:"%4"}));
});

test("DOCX-335~336 그림 형식과 크기 제한, 글머리 문자 검증",()=>{
  assert.throws(()=>checkPng(new Uint8Array(80)));
  const png=Buffer.from("89504e470d0a1a0a0000000d494844520000001000000010000000000000000000","hex");
  checkPng(png);
  png.writeUInt32BE(1025,16);
  assert.throws(()=>checkPng(png));
  assert.ok(validateLevel(level,{mode:"picture"}));
  for (const symbol of ["","  ","%1","\x00"]) assert.ok(validateLevel(level,{mode:"symbol",symbol}));
  assert.equal(validateLevel(level,{mode:"symbol",symbol:"◆"}),"");
});

test("DOCX-339~340 정렬과 탭 위치 검사",()=>{
  assert.equal(validateLevel(level,{align:"center",tab:"18.05"}),"");
  for (const tab of ["-1","2.001","1585",""]) assert.ok(validateLevel(level,{tab}));
  assert.ok(validateLevel(level,{align:"unknown"}));
});
