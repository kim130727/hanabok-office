import {strToU8,zipSync} from "fflate";
import {walk,openSheet,assertWritable} from "./xlsxRangeParts.js";
import {position,rectangle} from "./xlsxRangeEdit.js";
import {attributes} from "./xlsxDimensions.js";
import {materializeRange,pasteStyles} from "./xlsxCellStyle.js";
import {address,contains,intersects,escapeText,tag,replace,pasteWidths,pasteValidation,pasteNotes} from "./xlsxPasteParts.js";

export const pasteModes=[
  ["add","더하기"],["subtract","빼기"],["multiply","곱하기"],["divide","나누기"],
  ["values","값과 숫자 형식"],["formulas","수식과 숫자 형식"],["widths","열 너비"],
  ["noBorders","테두리 제외"],["notes","메모만"],["validation","유효성 검사만"]
];
const operators={add:"+",subtract:"-",multiply:"*",divide:"/"};

export function pastePlan({source:input,destination,mode}) {
  if (!pasteModes.some(([key])=>mode===key)) throw Error("붙여넣을 항목을 선택하세요.");
  const source=rectangle(input),start=rectangle(destination);
  if (source.count>4096 || start.count>4096) throw Error("선택 붙여넣기는 최대 4,096셀까지 가능합니다.");
  const target=start.count===1?rectangle(start.a1+":"+address(start.top+source.rows-1,start.left+source.cols-1)):start;
  if (target.rows%source.rows || target.cols%source.cols)
    throw Error("대상은 시작 셀 하나 또는 원본 크기의 배수로 선택하세요.");
  const pairs=[];
  for (let row=0;row<target.rows;row++) for (let col=0;col<target.cols;col++) {
    pairs.push({from:{row:source.top+row%source.rows,col:source.left+col%source.cols},
      to:{row:target.top+row,col:target.left+col}});
  }
  return {source,target,pairs};
}

function scan(xml,{source,target},mode) {
  const cells=new Map(),columns=[],rows=new Map();
  const touches=r=>intersects(r,source)||intersects(r,target);
  walk(xml,(n,p)=>{
    assertWritable(n,p);
    if (mode==="widths") return;
    if (n.name==="mergeCell" && touches(rectangle(n.attrs.ref))) throw Error("병합 영역을 제외하고 선택하세요.");
    if (n.name==="col" && p?.name==="cols" && n.attrs.style) columns.push(n.attrs);
    if (n.name==="row" && n.attrs.s!==undefined) rows.set(Number(n.attrs.r)-1,n.attrs.s);
    if (p?.name==="c") {
      if (n.name==="f" && n.attrs.ref && touches(rectangle(n.attrs.ref)))
        throw Error("배열 또는 공유 수식 범위와 겹칩니다.");
      if (n.name==="v" || n.name==="is" || n.name==="f") p[n.name]=n;
      else p.extra=true;
    }
    if (n.name!=="c" || p?.name!=="row") return;
    const point=position(n.attrs.r);
    if (!contains(source,point) && !contains(target,point)) return;
    if (n.extra || n.attrs.cm || n.attrs.vm || (n.f && (!n.f.text || (n.f.attrs.t && n.f.attrs.t!=="normal"))))
      throw Error("특수 수식이나 확장 정보가 있는 셀은 지원하지 않습니다.");
    n.style=n.attrs.s??p.attrs.s??columns.find(c=>Number(c.min)<=point.col+1 && Number(c.max)>=point.col+1)?.style??0;
    cells.set(n.attrs.r,n);
  },new Set(["v"]));
  return point=>cells.get(address(point.row,point.col))??{
    attrs:{},style:rows.get(point.row)??columns.find(c=>Number(c.min)<=point.col+1 && Number(c.max)>=point.col+1)?.style??0
  };
}

function arithmetic(mode,dest,src,formula,p) {
  function operand(cell,expr) {
    if (expr) return "("+expr+")";
    if (cell.is || !["n",undefined].includes(cell.attrs.t)) throw Error("연산에는 숫자 셀을 선택하세요.");
    const value=Number(cell.v?.text??0);
    if (!Number.isFinite(value)) throw Error("계산할 숫자를 확인하세요.");
    return value;
  }
  const a=operand(dest,dest.f?.text),b=operand(src,formula);
  if (typeof a==="string" || typeof b==="string")
    return {body:"<"+p+"f>"+escapeText(a+operators[mode]+b)+"</"+p+"f>"};
  if (mode==="divide" && b===0) return {type:"e",body:"<"+p+"v>#DIV/0!</"+p+"v>"};
  const result=mode==="add"?a+b:mode==="subtract"?a-b:mode==="multiply"?a*b:a/b;
  if (!Number.isFinite(result)) throw Error("연산 결과가 숫자 범위를 벗어납니다.");
  return {body:"<"+p+"v>"+result+"</"+p+"v>"};
}

function pasteCells(sheet,plan,mode,translate,put) {
  // Materialize on a private XML snapshot so an overlap never reads back
  // a value already pasted earlier in the same request.
  const xml=materializeRange(sheet.xml,plan.target);
  const cells=scan(xml,plan,mode),edits=[];
  const math=Object.hasOwn(operators,mode);
  const styles=math?null:pasteStyles(sheet);
  let strings=0;
  for (const {from,to} of plan.pairs) {
    const src=cells(from),dest=cells(to);
    if (dest.start===undefined) throw Error("선택 영역의 셀을 찾을 수 없습니다.");
    const p=dest.prefix;
    const formula=src.f && mode!=="values"?translate(src.f.text,from,to):null;
    let type=src.attrs.t,body="";
    let s=dest.attrs.s;
    if (math) {
      ({type,body}=arithmetic(mode,dest,src,formula,p));
    } else {
      s=styles.combine(src.style,dest.style,mode==="noBorders");
      if (formula) {
        type=undefined;
        body="<"+p+"f>"+escapeText(formula)+"</"+p+"f>";
      } else if (src.is) body=xml.slice(src.is.start,src.is.end);
      else if (src.v) {
        if (type==="str") {
          type="inlineStr";
          body="<"+p+"is><"+p+'t xml:space="preserve">'+escapeText(src.v.text??"")+"</"+p+"t></"+p+"is>";
        } else body=xml.slice(src.v.start,src.v.end);
      } else if (src.f) throw Error("수식 계산 결과가 없습니다. 재계산 후 다시 시도하세요.");
    }
    strings+=Number(type==="s")-Number(dest.attrs.t==="s");
    const open=attributes(tag(xml,dest),{t:type??null,s:s??null}).replace(/\/>$/,">");
    edits.push([dest.start,dest.end,open+body+"</"+p+"c>"]);
  }
  styles?.finish(put);
  if (strings) {
    const path="xl/sharedStrings.xml",sst=sheet.read(path);
    walk(sst,n=>{
      if (n.name==="sst" && n.attrs.count!==undefined) {
        const count=Number(n.attrs.count)+strings;
        put(path,sst.slice(0,n.start)+attributes(tag(sst,n),{count})+sst.slice(n.tagEnd));
      }
    });
  }
  return replace(xml,edits);
}

export async function pasteSpecial(bytes,name,request) {
  const plan=pastePlan(request),{mode}=request;
  let sheet=openSheet(bytes,name);
  const changes=new Map();
  const put=(path,xml)=>changes.set(path,strToU8(xml));
  const cells=!["widths","notes","validation"].includes(mode);
  if (!cells) scan(sheet.xml,plan,mode);
  let engine,book;
  if (cells || mode==="validation") {
    engine=await import("@betteroffice/xlsx");
    await engine.initWasm();
  }
  function recalculate(input) {
    const next=engine.openWorkbook(input);
    try {
      const status=next.recalculate();
      if (status.budgetExhausted || status.limitedCells.length || status.unevaluatedCells?.length)
        throw Error("수식을 재계산할 수 없어 붙여넣지 않았습니다.");
      return next.save();
    } finally {next.dispose();}
  }
  if (mode==="values") {
    const lookup=scan(sheet.xml,plan,mode);
    if (plan.pairs.some(({from})=>lookup(from).f)) sheet=openSheet(recalculate(bytes),name);
  }
  function translate(formula,from,to) {
    book??=engine.openWorkbook(bytes);
    const [result]=engine.translateFormulasOn(book,[{formula,from,to}]);
    if (!result.ok) throw Error("참조를 변환할 수 없습니다. "+result.error);
    return result.formula;
  }
  try {
    if (mode==="widths") put(sheet.path,pasteWidths(sheet.xml,plan));
    else if (mode==="notes") pasteNotes(sheet,plan,put);
    else if (mode==="validation") put(sheet.path,pasteValidation(sheet.xml,plan,translate));
    else {
      let xml=pasteCells(sheet,plan,mode,translate,put);
      if (mode==="noBorders") {
        xml=pasteValidation(xml,plan,translate,true);
        pasteNotes(sheet,plan,put,true);
      }
      put(sheet.path,xml);
    }
  } finally {book?.dispose();}
  const parts=Object.create(null);
  for (const key of sheet.zip.entries.keys()) parts[key]=changes.get(key)??sheet.zip.readEntryBytes(key);
  const result=zipSync(parts,{level:6});
  return cells?recalculate(result):result;
}
