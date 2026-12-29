import type {XlsxAsyncEditorApi,XlsxPluginSelection} from "@betteroffice/xlsx-react";

export const integerFunctions=[
  {id:"xlsx.401",name:"SUMSQ",description:"각 숫자를 제곱한 뒤 더합니다.",arity:"many",example:"3, 4"},
  {id:"xlsx.402",name:"SUMX2MY2",description:"두 범위에서 각 쌍의 제곱 차를 더합니다.",arity:"pair",example:"A2:A4, B2:B4"},
  {id:"xlsx.403",name:"SUMX2PY2",description:"두 범위에서 각 쌍의 제곱 합을 더합니다.",arity:"pair",example:"A2:A4, B2:B4"},
  {id:"xlsx.404",name:"SUMXMY2",description:"두 범위에서 각 쌍의 차를 제곱해 더합니다.",arity:"pair",example:"A2:A4, B2:B4"},
  {id:"xlsx.405",name:"GCD",description:"음이 아닌 숫자의 소수 부분을 버리고 최대공약수를 구합니다.",arity:"many",example:"12, 18"},
  {id:"xlsx.406",name:"LCM",description:"음이 아닌 숫자의 소수 부분을 버리고 최소공배수를 구합니다.",arity:"many",example:"4, 6"},
  {id:"xlsx.407",name:"QUOTIENT",description:"분자를 분모로 나누고 몫의 소수 부분을 버립니다.",arity:"two",example:"-7, 3"},
  {id:"xlsx.408",name:"SIGN",description:"양수는 1, 음수는 -1, 0은 0을 반환합니다.",arity:"one",example:"-2"},
  {id:"xlsx.409",name:"EVEN",description:"0에서 멀어지는 방향으로 짝수까지 올림합니다.",arity:"one",example:"-3"},
  {id:"xlsx.410",name:"ODD",description:"0에서 멀어지는 방향으로 홀수까지 올림합니다.",arity:"one",example:"2.1"},
] as const;
type Entry=typeof integerFunctions[number];
export const argumentHelp={many:"숫자 또는 범위 1~255개",pair:"크기가 같은 두 범위",two:"분자와 분모",one:"숫자 또는 셀 1개"};

function point(ref:string) {
  const match=/^\$?([A-Z]{1,3})\$?([1-9]\d{0,6})$/.exec(ref);
  if (!match) throw Error("같은 시트의 셀 주소 또는 숫자를 입력하세요.");
  const col=Array.from(match[1]).reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);
  const row=Number(match[2]);
  if (col>16384||row>1048576) throw Error("시트 범위를 벗어난 주소입니다.");
  return {col,row};
}

export function selectedCell(selection:XlsxPluginSelection) {
  if (!selection?.cells||selection.chartId) throw Error("수식을 넣을 셀을 먼저 선택하세요.");
  const {row,col}=selection.cells.anchor;
  let letters="";
  for (let n=col+1;n>0;n=Math.floor((n-1)/26)) letters=String.fromCharCode(65+(n-1)%26)+letters;
  return {sheetId:selection.sheetId,range:{kind:"a1" as const,a1:letters+(row+1)}};
}

// Restrict the gallery to local references and scalar literals. The native formula
// bar remains available for expressions, named ranges and cross-sheet references.
export function mathFormula(entry:Entry,raw:string,address:string) {
  const dest=point(address);
  const parts=raw.split(",").map(s=>s.trim());
  const arity=entry.arity;
  if (!integerFunctions.includes(entry)||raw.length>8190||parts.some(s=>!s)||
      (arity==="many"?parts.length>255:parts.length!==(arity==="one"?1:2)))
    throw Error(argumentHelp[arity]+"를 쉼표로 구분해 입력하세요.");
  const args=parts.map(part=>{
    if (/^"[^"\p{Cc}]{0,255}"$/u.test(part)) return part;
    const token=part.toUpperCase();
    if (/^(TRUE|FALSE)$/.test(token)) return token;
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?$/.test(token)) {
      if (!Number.isFinite(Number(token))||token.split("E")[0].replace(/\D/g,"").replace(/^0+/,"").length>15)
        throw Error("숫자는 Excel의 정밀도 범위 안에서 유효 숫자 15자리까지 입력하세요.");
      return token;
    }
    const refs=token.split(":");
    if (refs.length>2||(refs.length===2&&(arity==="one"||arity==="two")))
      throw Error("이 함수에는 범위 대신 개별 셀을 입력하세요.");
    const a=point(refs[0]),b=point(refs[1]??refs[0]);
    if (dest.row>=Math.min(a.row,b.row)&&dest.row<=Math.max(a.row,b.row)&&
        dest.col>=Math.min(a.col,b.col)&&dest.col<=Math.max(a.col,b.col))
      throw Error("결과 셀이 인수에 포함되어 순환 참조가 발생합니다.");
    return token;
  });
  const formula=entry.name+"("+args.join(",")+")";
  if (formula.length>8191) throw Error("수식이 너무 깁니다.");
  return formula;
}

type Api=Pick<XlsxAsyncEditorApi,"readCells"|"applyEdits">;
export async function readDestination(api:Api,selection:XlsxPluginSelection) {
  const target=selectedCell(selection);
  const read=await api.readCells({ranges:[target]});
  if (!read.ok) throw Error("셀을 읽을 수 없습니다. 시트와 선택 영역을 확인하세요.");
  const sheet=read.sheets.find(s=>s.sheetId===target.sheetId);
  if (!sheet||sheet.visibility==="hidden"||sheet.visibility==="veryHidden") throw Error("표시된 시트에서 셀을 선택하세요.");
  const cell=read.ranges[0].cells[0][0];
  return {target,name:sheet.name,version:read.version,cell,occupied:cell.formula!==null||cell.value.kind!=="empty"};
}
export type Destination=Awaited<ReturnType<typeof readDestination>>;

export async function insertMath(api:Api,dest:Destination,entry:Entry,raw:string,replace:boolean) {
  const {target,version,cell}=dest;
  if (dest.occupied&&!replace) throw Error("기존 셀 내용을 바꿀지 확인하세요.");
  const formula=mathFormula(entry,raw,target.range.a1);
  const result=await api.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas:[[formula]],
    expect:{cells:[[{value:cell.value,formula:cell.formula}]]}}]});
  if (!result.ok) {
    switch (result.failure.code) {
      case "stale-version": case "content-mismatch":throw Error("통합 문서가 변경되었습니다. 셀을 다시 선택하세요.");
      case "read-only":case "locked-target":throw Error("읽기 전용 또는 잠긴 셀에는 수식을 입력할 수 없습니다.");
      default:throw Error("수식을 넣을 수 없습니다. 대상 셀과 인수를 확인하세요.");
    }
  }
  if (result.calculation.cycleCells.length) return "입력 완료 · 순환 참조를 확인하세요.";
  if (result.calculation.limitedCells.length) return "입력 완료 · 일부 계산이 제한되었습니다.";
  return "수식 입력 완료";
}
