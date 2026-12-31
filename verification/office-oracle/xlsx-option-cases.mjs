import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");

export const sampleRows=[
  ["alpha",10,2,1,10,101],["beta",20,2,3,20,102],["alpha",30,1,2,20,103],
  ["delta",40,1,4,40,104],["gamma",50,1,4,70,105],[],
  [10,20,20,40,70],[101,102,103,104,105],[],
  ...["abc","a*","a?","a~","*","?","~","가나","A","aa",">3","c"].map((v,i)=>[v,i+1]),
  [],[70],[40],[20],[20],[10],[],[1,"1",true],[2,"2",false],[1,"1",true]
];

export async function sourceBytes() {
  const wb=new ExcelJS.Workbook(),sheet=wb.addWorksheet("계산");
  sheet.addRows(sampleRows);
  sheet.getCell("Q1").numFmt="0.00";
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

export const examples=[
  "UNIQUE(A1:A5,FALSE,TRUE)",
  "FILTER(B1:B5,C1:C5>9,\"없음\")",
  "SORTBY(A1:B5,C1:C5,1,D1:D5,-1)",
  "XLOOKUP(\"alpha\",A1:A5,B1:B5,\"없음\",0,-1)",
  "XMATCH(\"a*?\",A1:A5,2)",
  "MATCH(25,E1:E5,1)",
  "VLOOKUP(25,E1:F5,2,TRUE)",
  "HLOOKUP(25,A7:E8,2,TRUE)",
  "INDEX((A1:B2,A3:B5),2,2,2)",
  "OFFSET(B3,-1,-1)"
];
const thresholds=[-1,0,9.999999,10,10.000001,19.95,20,20.000001,25,39.5,40,69.99,70,71];
const additional=[
  "UNIQUE(A7:E7,TRUE,TRUE)","UNIQUE(A1:B5,FALSE,TRUE)","UNIQUE(A29:C31,FALSE,TRUE)",
  "UNIQUE(A1:A5,FALSE,FALSE)","UNIQUE(A1:A5,,TRUE)",
  'FILTER(A1:B5,C1:C5=1,"없음")','FILTER(A1:B5,B1:B5<0,0)',
  'FILTER(A1:B5,B1:B5>99,FALSE)','FILTER(A1:B5,B1:B5>=30,"없음")',
  'FILTER(A1:B5,B1:B5<1,"a,b")',
  "SORTBY(B1:B5,C1:C5,-1,D1:D5,1)","SORTBY(A1:B5,D1:D5,-1,C1:C5,-1)",
  "SORTBY(A1:B5,C1:C5,1,D1:D5,1,B1:B5,-1)",
  'XLOOKUP("ALPHA",A1:A5,B1:B5,,0,-1)','XLOOKUP("missing",A1:A5,B1:B5,"a,b",0,-1)',
  'XLOOKUP("missing",A1:A5,B1:B5,,0,-1)','XLOOKUP(A1,$A$1:$A$5,$B$1:$B$5,0,,-1)',
  'XLOOKUP(20,A7:E7,A8:E8,0,0,-1)','XLOOKUP(25,E1:E5,F1:F5,0,-1,-1)',
  'XLOOKUP(25,E1:E5,F1:F5,0,1,-1)','XLOOKUP("a*",A1:A5,B1:B5,0,2,-1)',
  ...["~*","~?","A~*","*a*","?","a?","a~?","a~~","*","가?","A*","?나","ABC","~",">3","b*"]
    .flatMap(p=>[1,-1].map(order=>'XMATCH("'+p+'",A10:A21,2,'+order+')')),
  "XMATCH(A11,A10:A21,2,-1)",
  ...thresholds.flatMap(v=>["MATCH("+v+",E1:E5,1)","MATCH("+v+",A23:A27,-1)",
    "VLOOKUP("+v+",E1:F5,2,TRUE)","HLOOKUP("+v+",A7:E8,2,TRUE)"]),
  "MATCH(25,E1:E5)","VLOOKUP(25,E1:F5,2)","HLOOKUP(25,A7:E8,2)",
  "INDEX((A1:B2,A3:B5),2,2,1)","INDEX((A1:B2,A3:B5),2,1)",
  "INDEX((A1:B2,A3:B5),1,2,C1)","INDEX((A1:B2,A3:B5),2,2,3)",
  "INDEX((A1:B2,A3:B5),4,1,2)","INDEX((A1:B2,A3:B5,E1:F5),5,2,3)",
  "OFFSET(A1,-1,0)","OFFSET(B1,0,-2)","OFFSET(C5,-4,-2)","OFFSET(C3,-1,-1,1,1)",
  "SUM(OFFSET(C3,-1,-1,2,1))","INDEX(OFFSET(C3,-1,-1,2,1),2,1)"
];

const columns=["H","K","N","Q","T","W","Z","AC","AF","AI"];
export const cases=[...examples,...additional].map((formula,i)=>{
  const col=i%columns.length;
  const row=1+12*Math.floor(i/columns.length);
  return {formula,address:columns[col]+row,row:row-1,col:7+col*3};
});
