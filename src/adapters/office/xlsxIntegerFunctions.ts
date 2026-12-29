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
export const roundingFunctions=[
  {id:"xlsx.411",name:"CEILING",description:"지정한 배수로 올림합니다. 두 인수가 모두 음수면 0에서 멀어집니다.",arity:"multiple",example:"4.3, 2"},
  {id:"xlsx.412",name:"FLOOR",description:"지정한 배수로 내림합니다. 두 인수가 모두 음수면 0에 가까워집니다.",arity:"multiple",example:"-4.3, 2"},
  {id:"xlsx.413",name:"CEILING.PRECISE",description:"배수의 부호와 관계없이 큰 쪽으로 올림합니다.",arity:"optional",example:"-4.3, -2"},
  {id:"xlsx.414",name:"FLOOR.PRECISE",description:"배수의 부호와 관계없이 작은 쪽으로 내림합니다.",arity:"optional",example:"-4.3"},
  {id:"xlsx.415",name:"ISO.CEILING",description:"배수의 절댓값을 기준으로 큰 쪽으로 올림합니다.",arity:"optional",example:"-4.3, 2"},
  {id:"xlsx.416",name:"MULTINOMIAL",description:"합의 계승을 각 수의 계승의 곱으로 나눕니다.",arity:"many",example:"2, 3, 4"},
  {id:"xlsx.417",name:"FACT",description:"소수 부분을 버린 뒤 계승을 구합니다.",arity:"one",example:"5"},
  {id:"xlsx.418",name:"FACTDOUBLE",description:"2씩 줄여 가며 곱한 이중 계승을 구합니다.",arity:"one",example:"7"},
  {id:"xlsx.419",name:"COMBIN",description:"중복 없이 고르는 조합의 수를 구합니다.",arity:"choice",example:"5, 2"},
  {id:"xlsx.420",name:"COMBINA",description:"중복을 허용해 고르는 조합의 수를 구합니다.",arity:"choice",example:"3, 4"},
] as const;
export const trigFunctions=[
  {id:"xlsx.421",name:"LOG10",description:"양수의 상용로그(밑 10)를 구합니다.",arity:"positive",example:"1000"},
  {id:"xlsx.422",name:"ACOS",description:"−1부터 1까지의 값에 대한 아크코사인을 라디안으로 구합니다.",arity:"unit",example:"0.5"},
  {id:"xlsx.423",name:"ASIN",description:"−1부터 1까지의 값에 대한 아크사인을 라디안으로 구합니다.",arity:"unit",example:"-0.5"},
  {id:"xlsx.424",name:"ATAN",description:"아크탄젠트를 라디안으로 구합니다.",arity:"one",example:"1"},
  {id:"xlsx.425",name:"ATAN2",description:"원점에서 점 (x, y)로 향하는 각도를 라디안으로 구합니다.",arity:"coordinates",example:"3, 4"},
  {id:"xlsx.426",name:"COT",description:"라디안으로 입력한 각도의 코탄젠트를 구합니다.",arity:"radians",example:"1"},
  {id:"xlsx.427",name:"ACOT",description:"아크코탄젠트를 라디안으로 구합니다.",arity:"one",example:"-1"},
  {id:"xlsx.428",name:"SEC",description:"라디안으로 입력한 각도의 시컨트를 구합니다.",arity:"radians",example:"1"},
  {id:"xlsx.429",name:"CSC",description:"라디안으로 입력한 각도의 코시컨트를 구합니다.",arity:"radians",example:"1"},
  {id:"xlsx.430",name:"COTH",description:"쌍곡코탄젠트를 구합니다.",arity:"one",example:"1"},
] as const;
export const hyperbolicFunctions=[
  {id:"xlsx.431",name:"SINH",description:"쌍곡사인을 구합니다.",arity:"one",example:"1"},
  {id:"xlsx.432",name:"COSH",description:"쌍곡코사인을 구합니다.",arity:"one",example:"1"},
  {id:"xlsx.433",name:"TANH",description:"쌍곡탄젠트를 구합니다.",arity:"one",example:"1"},
  {id:"xlsx.434",name:"ASINH",description:"역쌍곡사인을 구합니다.",arity:"one",example:"2"},
  {id:"xlsx.435",name:"ACOSH",description:"1 이상인 수의 역쌍곡코사인을 구합니다.",arity:"one",example:"2"},
  {id:"xlsx.436",name:"ATANH",description:"역쌍곡탄젠트를 구합니다.",arity:"one",example:"0.5"},
  {id:"xlsx.437",name:"ACOTH",description:"절댓값이 1보다 큰 수의 역쌍곡코탄젠트를 구합니다.",arity:"one",example:"2"},
  {id:"xlsx.438",name:"SECH",description:"쌍곡코사인의 역수를 구합니다.",arity:"one",example:"1"},
  {id:"xlsx.439",name:"CSCH",description:"쌍곡사인의 역수를 구합니다. 0이면 #DIV/0!을 반환합니다.",arity:"one",example:"1"},
] as const;
const functions=[...integerFunctions,...roundingFunctions,...trigFunctions,...hyperbolicFunctions];

// XLSX-440 shares the ATANH control. Cell references are evaluated by the workbook.
export function atanhBoundary(raw:string) {
  const x=Number(raw.trim());
  if (Number.isFinite(x)&&Math.abs(x)>=1)
    return "이 값은 계산 범위를 벗어나 #NUM!을 반환합니다.";
  return "−1보다 크고 1보다 작은 수를 입력하세요. 양 끝값은 제외합니다.";
}
export type Entry=typeof functions[number];
export const argumentHelp={
  positive:"양수 또는 셀 1개",unit:"−1 이상 1 이하의 수 또는 셀 1개",
  coordinates:"x 좌표, y 좌표 순서",radians:"라디안 또는 셀 1개 (절댓값 2²⁷ 미만)",
  multiple:"숫자와 배수",optional:"숫자와 선택 사항인 배수(기본값 1)",choice:"전체 개수와 고를 개수",many:"숫자 또는 범위 1~255개",pair:"크기가 같은 두 범위",two:"분자와 분모",one:"숫자 또는 셀 1개"};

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
  const single=arity==="one"||arity==="positive"||arity==="unit"||arity==="radians";
  if (!functions.includes(entry)||raw.length>8190||parts.some(s=>!s)||
      (arity==="many"?parts.length>255:arity==="optional"?parts.length>2:parts.length!==(single?1:2)))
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
    if (refs.length>2||(refs.length===2&&arity!=="many"&&arity!=="pair"))
      throw Error("이 함수에는 범위 대신 개별 셀을 입력하세요.");
    const a=point(refs[0]),b=point(refs[1]??refs[0]);
    if (dest.row>=Math.min(a.row,b.row)&&dest.row<=Math.max(a.row,b.row)&&
        dest.col>=Math.min(a.col,b.col)&&dest.col<=Math.max(a.col,b.col))
      throw Error("결과 셀이 인수에 포함되어 순환 참조가 발생합니다.");
    return token;
  });
  const formula=compatibleFormula(entry.name,args);
  if (formula.length>8191) throw Error("수식이 너무 깁니다.");
  return formula;
}

// Keep references live when working around differences measured in BetterOffice 0.6.1.
// Do not rewrite pre-existing formulas or expressions entered in the formula bar.
function compatibleFormula(name:Entry["name"],args:string[]) {
  const direct=name+"("+args.join(",")+")";
  const [n,k]=args;
  const x=Number(n),y=Number(k);
  // Keep the original call for ordinary literals. References must follow later edits.
  // Excel overflows exp(|x|) for SINH/COSH and x² for ASINH/ACOSH.
  const magnitude=Math.abs(x);
  if ((name==="SINH"||name==="COSH")&&!(magnitude<=709.782712893384))
    return `IF(ABS(${n})>709.782712893384,SQRT(-1),${direct})`;
  if ((name==="SECH"||name==="CSCH")&&!(magnitude<2**27))
    return `IF(ABS(${n})>=134217728,0,${direct})`;
  // Reproduce Excel's logarithmic forms near zero and one, where cancellation
  // changes the last digits. The normal branch still uses the native function.
  if (name==="ASINH"&&!(magnitude>=0.001&&magnitude<=1e154))
    return `IF(OR(ABS(${n})<0.001,ABS(${n})>1E+154),SIGN(${n})*LN(ABS(${n})+SQRT(${n}*${n}+1)),${direct})`;
  if (name==="ACOSH"&&!(x<1||(x>=1.001&&x<=1e154)))
    return `IF(AND(${n}+0>=1,OR(${n}+0<1.001,${n}+0>1E+154)),LN(${n}+SQRT(${n}*${n}-1)),${direct})`;
  // Use odd symmetry to avoid loss of precision near -1.
  if (name==="ATANH"&&!(x>=0))
    return `IF(${n}+0<0,-ATANH(ABS(${n})),${direct})`;
  // Excel 16.0.20729 returns ±1 where the engine rejects |x| >= 2^27.
  // At this magnitude coth(x) rounds to sign(x) in double precision.
  if (name==="COTH"&&!(Math.abs(x)<2**27))
    return `IF(ABS(${n})>=134217728,SIGN(${n}),${direct})`;
  if (name==="FLOOR") {
    if (Number.isInteger(x)&&Number.isInteger(y)&&y!==0) return direct;
    if (y>0) return `FLOOR.PRECISE(${n},${k})`;
    return `IF(${k}+0=0,IF(${n}+0=0,0,1/0),IF(${k}+0>0,FLOOR.PRECISE(${n},${k}),IF(${n}+0<0,CEILING.PRECISE(${n},${k}),${direct})))`;
  }
  if (name==="FACTDOUBLE"&&!(x>=0))
    return `IF(AND(${n}+0>=-1,${n}+0<0),1,${direct})`;
  if (name==="COMBINA"&&!(x>=y||x<1)) {
    const a=`TRUNC(${n})`,b=`TRUNC(${k})`;
    return `IF(AND(${a}>0,${b}>${a}),COMBIN(${a}+${b}-1,${b}),${direct})`;
  }
  return direct;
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
