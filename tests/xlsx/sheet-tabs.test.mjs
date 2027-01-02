import test from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {unzipSync,strFromU8,zipSync,strToU8} from "fflate";
import {sourceBytes} from "../../verification/office-oracle/xlsx-sheet-tab-cases.mjs";
import {tabBook} from "../../verification/office-oracle/write-xlsx-sheet-tabs.mjs";
import {saveGroup,assertHiddenSheets,copyName,editTab,groupSteps,selectTabs,sheetNameError,workbookTabs} from "../../src/adapters/office/xlsxSheetTabs.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,grouped,renamed,first,second}=await tabBook();
const info=workbookTabs(source);
const visible=info.visible.map(s=>s.name);
const xml=(data,i)=>strFromU8(unzipSync(data)["xl/worksheets/sheet"+i+".xml"]);
const change=(action,name,value)=>editTab(source,{action,name,value});
function patchBook(fn) {
  const parts=unzipSync(source);
  const path="xl/workbook.xml";
  parts[path]=strToU8(fn(strFromU8(parts[path])));
  return zipSync(parts);
}

test("XLSX-851 가시 시트 선택 범위, 추가와 해제 및 활성 탭 유지",()=>{
  assert.deepEqual(visible,["North","South","West","North (2)"]);
  const set=selectTabs(visible,"West",[],"North",true);
  assert.deepEqual(set,["North","South","West"]);
  assert.deepEqual(selectTabs(visible,"West",set,"South",false),["North","West"]);
  assert.deepEqual(selectTabs(visible,"West",[],"West",false),["West"]);
  assert.throws(()=>selectTabs(visible,"West",[],"Vault",false),/보이는/);
});

test("XLSX-852~853 일괄 편집 후 단일 셀 수정과 시트 간 수식 재계산",()=>{
  assert.equal(workbookTabs(grouped).active,0);
  for (const [data,total] of [[first,16],[second,22]]) {
    assert.equal(checkOfficeSave(source,data,"xlsx"),null);
    assert.match(xml(data,3),/<c r="B2"><v>8<\/v>/);
    assert.ok(xml(data,5).includes("<f>North!B2+East!B2</f><v>"+total+"</v>"));
    assert.ok(xml(data,7).includes("<f>A1+B2</f><v>18</v>"));
    const tabs=workbookTabs(data);
    assert.equal(tabs.sheets[tabs.active].name,"North (3)");
  }
});

test("XLSX-852 그룹 전체를 검증하고 보호·숨김·과다 입력 거부",()=>{
  const book=openWorkbook(source);
  try {
    const sheets=book.readCells({ranges:[]}).sheets;
    const steps=groupSteps(sheets,["North","South"],"C4:D5","13");
    assert.equal(steps.length,2);
    assert.ok(book.applyEdits({expectVersion:book.version(),steps}).ok);
    for(const i of [1,3]) assert.match(xml(book.save(),i),/<c r="D5"><v>13<\/v>/);
    for(const name of ["Vault","Archive","missing","North"])
      assert.throws(()=>groupSteps(sheets,["North",name],"A1","1"));
    assert.throws(()=>groupSteps(sheets.map(s=>({...s,editable:false})),["North","South"],"A1","1"),/보호/);
    assert.throws(()=>groupSteps(sheets,["North","South"],"A1:A2049","1"),/4,096/);
  } finally {book.dispose();}
});

test("XLSX-854 매우 숨김과 일반 숨김 구분, 보존 실패와 구조 보호 시 중단",async()=>{
  for(const bytes of [grouped,renamed,first,second]) {
    assert.equal(assertHiddenSheets(info,bytes),bytes);
    assert.match(xml(bytes,2),/<c r="B2"><v>1<\/v>/);
  }
  assert.throws(()=>assertHiddenSheets(info,patchBook(s=>s.replace("veryHidden","hidden"))),/숨김/);
  const locked=patchBook(s=>s.replace("<bookViews>",'<workbookProtection lockStructure="1"/><bookViews>'));
  await assert.rejects(editTab(locked,{action:"delete",name:"North"}),/보호/);
  await assert.rejects(change("rename","Vault","New"),/표시/);
});

test("XLSX-855 삽입과 이동, 삭제 시 다른 활성 시트 보존",async()=>{
  const inserted=await change("insert","West","신규");
  const tabs=workbookTabs(inserted);
  assert.equal(tabs.sheets[tabs.active].name,"신규");
  const moved=workbookTabs(await change("left","South"));
  assert.equal(moved.visible[0].name,"South");
  assert.equal(moved.sheets[moved.active].name,"North");
  const removed=workbookTabs(await change("delete","North (2)"));
  assert.equal(removed.sheets[removed.active].name,"North");
  assert.equal(removed.visible.length,3);
});

test("XLSX-856~858 31자, 금지 문자, 예약 이름, 숨김 포함 대소문자 중복 검사",async()=>{
  assert.equal(sheetNameError("가".repeat(31),[]),"");
  assert.equal(sheetNameError("O'Brien",[]),"");
  assert.equal(sheetNameError("NORTH",visible,"North"),"");
  for (const name of ["가".repeat(32)," ","'North","West'","HISTORY","sOuth",...[..."/\\?*:[]"].map(c=>"a"+c)])
    assert.ok(sheetNameError(name,visible),name);
  await assert.rejects(change("rename","North","vault"),/이미/);
  const changed=await change("rename","North","서울 본사");
  assert.ok(xml(changed,5).includes("서울 본사"));
});

test("XLSX-859 복제 이름 뒤 번호 중복과 긴 유니코드 이름 처리",()=>{
  assert.equal(copyName("North",visible),"North (3)");
  assert.equal(copyName("North (2)",visible),"North (3)");
  const name=copyName("a".repeat(26)+"😀x",[]);
  assert.equal(sheetNameError(name,[]),"");
  assert.match(name,/ \(2\)$/);
  assert.deepEqual(workbookTabs(first).sheets.map(s=>s.name),["North","Vault","East","Archive","West","North (2)","North (3)"]);
});

test("XLSX-860 숨김 시트가 남아도 마지막 가시 시트는 삭제하지 않음",async()=>{
  const data=await sourceBytes(true);
  await assert.rejects(editTab(data,{action:"delete",name:"North"}),/마지막/);
  const removed=workbookTabs(await change("delete","North"));
  assert.equal(removed.sheets[removed.active].name,"South");
});

test("XLSX-851~853 저장한 그룹과 활성 시트는 독립적이며 그룹 해제 후 재열기",()=>{
  const saved=saveGroup(grouped,["North","South"]);
  const tabs=workbookTabs(saved,true);
  assert.deepEqual(tabs.group,["North","South"]);
  assert.equal(tabs.active,0);
  assert.equal(xml(saved,2),xml(source,2));
  assert.deepEqual(workbookTabs(saveGroup(saved,[]),true).group,[]);
  assert.throws(()=>saveGroup(grouped,["North","Vault"]),/다시/);
});
