import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {templates,kinds,sample,validate,build,read,splitRow,functions,pairs,accents}=await importTsModule("src/adapters/office/docxMath.ts");
const part=(p,name)=>p.items.find(n=>n.name===name);
const first=f=>build(f).items[0];
function roundtrip(f) {
  const tree=build(f);
  const next=read(tree);
  assert.ok(next);
  assert.equal(next.kind,f.kind);
  assert.deepEqual(build(next),tree);
}
test("DOCX-631~650 갤러리 15종의 명령 ID와 수식 트리 왕복",()=>{
  assert.deepEqual(kinds.slice(0,10).map(k=>templates[k][2]),Array.from({length:10},(_,i)=>"docx."+(631+i)));
  assert.deepEqual(kinds.slice(10).map(k=>templates[k][2]),[641,642,645,646,647].map(i=>"docx."+i));
  kinds.forEach(k=>roundtrip(sample(k)));
});
test("DOCX-631~633 한계 위치와 빈 상하한 숨김",()=>{
  for (const k of ["integral","sum","product"]) {
    const f={...sample(k),lower:"",upper:""};
    const p=first(f);
    assert.equal(p.name,"nary");
    assert.deepEqual(p.items.map(e=>e.name),["naryPr","sub","sup","e"]);
    assert.deepEqual(p.items[0].items.map(e=>e.value),[templates[k][1],k==="integral"?"subSup":"undOvr","1","1"]);
    roundtrip(f);
  }
});
test("DOCX-634~636 극한 조건과 로그의 밑, 삼각함수 이름",()=>{
  const name=f=>part(first(f),"fName").items[0].name;
  assert.equal(name(sample("limit")),"limLow");
  assert.equal(name(sample("log")),"sSub");
  roundtrip({...sample("log"),lower:""});
  for (const symbol of functions) roundtrip({...sample("trig"),symbol});
  assert.throws(()=>validate({...sample("limit"),lower:" "}));
});
test("DOCX-637~638 괄호 쌍과 결합 악센트",()=>{
  for (const symbol of pairs) roundtrip({...sample("delimiter"),symbol,body:" a < b & c "});
  for (const symbol of accents) roundtrip({...sample("accent"),symbol});
  assert.throws(()=>build({...sample("accent"),symbol:"?"}));
});
test("DOCX-639~640 중괄호와 행별 정렬 위치, 줄 수·관계 기호 검사",()=>{
  const system=first(sample("system"));
  assert.equal(part(part(system,"dPr"),"endChr").value,"");
  const array=part(part(system,"e"),"eqArr");
  for(const row of array.items) assert.equal(row.items[1].items[0].items[0].name,"aln");
  assert.deepEqual(splitRow("x ≥ 0",true),["x ","≥ 0"]);
  assert.deepEqual(splitRow("x + y",false),["x + y"]);
  for(const rows of [["x=1"],["x=1","x"],Array(13).fill("y=0")])
    assert.throws(()=>build({...sample("array"),rows}));
  roundtrip({...sample("array"),align:false,rows:["a","b","c"]});
});
test("DOCX-631~640 알 수 없는 속성과 중첩 요소, 잘못된 텍스트 차단",()=>{
  const tree=build(sample("log"));
  tree.items[0].items.push({name:"funcPr",items:[]});
  assert.equal(read(tree),undefined);
  for (const body of ["","  ","a\nb","a\0b","a".repeat(501)]) assert.throws(()=>build({...sample("sum"),body}));
});

test("DOCX-641~642 좌우 첨자 순서 및 누락 검사",()=>{
  for (const [kind,order] of [["scripts",["e","sub","sup"]],["prescripts",["sub","sup","e"]]]) {
    const f=sample(kind);
    assert.deepEqual(first(f).items.map(p=>p.name),order);
    for (const key of ["lower","upper"]) assert.throws(()=>build({...f,[key]:" "}));
  }
});
test("DOCX-643~645 자동 크기 괄호와 분수선 왕복",()=>{
  for (const fence of pairs) {
    roundtrip({...sample("delimiter"),symbol:fence,grow:true});
    for (const noBar of [true,false]) {
      const f={...sample("fraction"),noBar,fence};
      const d=first(f);
      assert.deepEqual(part(d,"dPr").items.map(n=>n.value),[...fence,"1","match"]);
      const frac=part(part(d,"e"),"f");
      assert.deepEqual(frac.items.map(p=>p.name),["fPr","num","den"]);
      assert.equal(part(part(frac,"fPr"),"type").value,noBar?"noBar":"bar");
      roundtrip(f);
    }
  }
  assert.throws(()=>build({...sample("fraction"),lower:" "}));
  assert.throws(()=>build({...sample("fraction"),fence:"<>"}));
});
test("DOCX-646 차수 숨김은 빈 deg로 저장하고 차수 표시에는 입력 필수",()=>{
  const f=sample("radical");
  assert.deepEqual(part(first(f),"deg").items,[]);
  roundtrip({...f,hideDegree:false,lower:"n"});
  assert.throws(()=>build({...f,hideDegree:false,lower:""}));
});
test("DOCX-647~648 일반 텍스트와 수학 스타일 구분",()=>{
  for (const style of ["normal","p","i"]) {
    const f={...sample("text"),style,body:" A < B & C "};
    const pr=part(first(f),"rPr").items[0];
    assert.equal(pr.name,style==="normal"?"nor":"sty");
    assert.equal(pr.value,style==="normal"?undefined:style);
    roundtrip(f);
  }
  assert.throws(()=>build({...sample("text"),style:"?"}));
});
test("DOCX-641~650 외부 수식 속성이나 숨겨진 차수를 잃는 재편집 차단",()=>{
  const tree=build(sample("radical"));
  part(tree.items[0],"deg").items.push(first(sample("text")));
  assert.equal(read(tree),undefined);
  const frac=build(sample("fraction"));
  part(part(frac.items[0],"fPr"),"type").value="skw";
  assert.equal(read(frac),undefined);
});
