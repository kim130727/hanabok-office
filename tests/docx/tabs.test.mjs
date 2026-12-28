import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {tabUnits,effectiveTabs,updateTab,decimalSymbol}=await importTsModule("src/adapters/office/docxTabs.ts");
const stop=(pos,align="left",leader="none")=>({pos,align,leader});

test("DOCX-351~353 위치 순서, 이동, 중복 거부, 개별 삭제와 목록 탭 보호",()=>{
  const original=[{...stop(720),original:720},stop(1440,"num")];
  const added=updateTab(original,undefined,stop(360));
  assert.deepEqual(added.map(t=>t.pos),[360,720,1440]);
  assert.throws(()=>updateTab(added,720,stop(360)));
  assert.throws(()=>updateTab(added,1440));
  const moved=updateTab(added,720,stop(900));
  assert.equal(moved[1].original,720);
  assert.deepEqual(updateTab(moved,360).map(t=>t.pos),[900,1440]);
  assert.equal(original[0].pos,720);
});
test("DOCX-354 상속 탭을 위치별로 지우고 원본 정의 유지",()=>{
  const inherited=[stop(360),stop(720)];
  const child=[stop(720,"right"),stop(360,"clear")];
  const direct=[stop(720,"clear"),stop(900)];
  assert.deepEqual(effectiveTabs(inherited,child,direct),[stop(900)]);
  assert.deepEqual(effectiveTabs(inherited,child),[stop(720,"right")]);
  assert.equal(inherited.length,2);
});
test("DOCX-355 기본 간격과 정지점 위치의 부호·정밀도",()=>{
  assert.equal(tabUnits("24.05",true),481);
  assert.equal(tabUnits("-12"),-240);
  assert.equal(tabUnits("0"),0);
  for (const v of ["","0","-1","0.01","1585","Infinity"]) assert.throws(()=>tabUnits(v,true));
});
test("DOCX-356~359 막대는 채움선 없이 저장하고 일반 탭의 선은 보존",()=>{
  for (const leader of ["dot","hyphen","underscore"]) {
    assert.equal(updateTab([],undefined,stop(240,"bar",leader))[0].leader,"none");
    assert.equal(updateTab([],undefined,stop(240,"right",leader))[0].leader,leader);
  }
});
test("DOCX-360 로캘별 소수 구분자",()=>{
  assert.equal(decimalSymbol("ko-KR"),".");
  assert.equal(decimalSymbol("de-DE"),",");
  assert.equal(decimalSymbol("ar-EG"),"٫");
  assert.throws(()=>decimalSymbol("invalid"));
});
