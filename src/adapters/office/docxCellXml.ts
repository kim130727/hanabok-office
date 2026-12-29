import {zipSync} from "fflate";
import {readZipEntries} from "./ooxmlPackage.js";
import {parse} from "./docxSettingsXml";
import {sectionNodes} from "./docxPageXml";
import {gridPosition,sizePlan,encodeSize,type SizeTable,type SizeDraft,type Measure,type Cell} from "./docxCellSize";

const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main",part="word/document.xml";
const children=(p:Element|undefined,k:string)=>Array.from(p?.children??[]).filter(c=>c.namespaceURI===W&&c.localName===k);
const child=(p:Element|undefined,k:string)=>children(p,k)[0];
const attr=(p:Element|undefined,k:string)=>p?.getAttributeNS(W,k)??"";
const set=(e:Element,k:string,v:string|number)=>e.setAttributeNS(W,"w:"+k,String(v));
const val=(p:Element|undefined,k:string)=>attr(child(p,k),"val");
const on=(e?:Element)=>!!e&&!["0","off","false"].includes(attr(e,"val"));
const count=(p:Element|undefined,k:string,n:number)=>Number(attr(p,k)||n);
const text=(p:Element)=>Array.from(p.getElementsByTagNameNS(W,"t"),n=>n.textContent).join("");
const orders:Record<string,string[]>={
  tbl:"tblPr tblGrid tr".split(" "),
  tblPr:"tblStyle tblpPr tblOverlap bidiVisual tblStyleRowBandSize tblStyleColBandSize tblW jc tblCellSpacing tblInd tblBorders shd tblLayout tblCellMar tblLook tblCaption tblDescription tblPrChange".split(" "),
  tr:["tblPrEx","trPr","tc"],
  trPr:"cnfStyle divId gridBefore gridAfter wBefore wAfter cantSplit trHeight tblHeader tblCellSpacing jc hidden ins del trPrChange".split(" "),
  tc:["tcPr","p","tbl"],
  tcPr:"cnfStyle tcW gridSpan hMerge vMerge tcBorders shd noWrap tcMar textDirection tcFitText vAlign hideMark headers cellIns cellDel cellMerge tcPrChange".split(" ")
};
function ensure(parent:Element,key:string) {
  const old=child(parent,key);
  if (old) return old;
  const order=orders[parent.localName];
  const after=Array.from(parent.children).find(e=>{
    const rank=order.indexOf(e.localName);
    return rank<0||rank>order.indexOf(key);
  });
  return parent.insertBefore(parent.ownerDocument.createElementNS(W,"w:"+key),after??null);
}
function widthOf(e?:Element):Measure {
  if (!e) return {type:"",value:""};
  const type=attr(e,"type")||"dxa",raw=attr(e,"w")||"0";
  if (type==="pct") return {type,value:raw.endsWith("%")?raw.slice(0,-1):String(Number(raw)/50)};
  if (type==="dxa") return {type,value:String(Number(raw)/20)};
  return {type,value:""};
}
function fixed(e:Element,key:string,value:number) {
  const item=ensure(e,key);
  set(item,"type","dxa");set(item,"w",value);
}
type Selection={paraId:string|null;paragraphText:string};
type Location={table:number;row:number;cell:number};

function readTable(tbl:Element,s:Element|undefined,topBind:boolean,index:number,selection:Selection|null,
  matches:Location[],ids:Location[]):SizeTable {
  const props=child(tbl,"tblPr"),m=child(s,"pgMar"),cols=child(s,"cols");
  const body=count(child(s,"pgSz"),"w",11906)-count(m,"left",1440)-count(m,"right",1440)-(topBind?0:count(m,"gutter",0));
  const n=count(cols,"num",1);
  const custom=children(cols,"col").map(e=>count(e,"w",0)).filter(w=>w>0);
  const page=custom.length?Math.min(...custom):Math.floor((body-(n-1)*count(cols,"space",720))/n);
  const width=widthOf(child(props,"tblW"));
  const preferred=width.type==="pct"?Math.round(page*Number(width.value)/100):
    width.type==="dxa"&&Number(width.value)>0?Math.round(Number(width.value)*20):page;
  const grid=children(child(tbl,"tblGrid"),"gridCol").map(col=>count(col,"w",0));
  if (!grid.length||grid.some(w=>!Number.isInteger(w)||w<0)||!(page>0&&preferred>0))
    throw Error("표 격자와 구역 너비를 확인하세요.");
  if (child(props,"tblpPr")||children(tbl,"tr").length!==tbl.getElementsByTagNameNS(W,"tr").length)
    throw Error("부동 표와 중첩 표는 크기 편집을 지원하지 않습니다.");
  const active=new Map<number,Cell>();
  const rows=children(tbl,"tr").map((tr,row)=>{
    const pr=child(tr,"trPr"),h=child(pr,"trHeight");
    const height={type:h?attr(h,"hRule")||"auto":"",value:String(count(h,"val",0)/20)};
    const before=Number(val(pr,"gridBefore")||0),after=Number(val(pr,"gridAfter")||0);
    const override=child(pr,"tblCellSpacing")??child(child(tr,"tblPrEx"),"tblCellSpacing");
    if (children(pr,"trHeight").length>1||children(tr,"tc").length!==tr.getElementsByTagNameNS(W,"tc").length)
      throw Error("행에 여러 높이 또는 복합 셀 구조가 있습니다.");
    let column=before;
    const continued=new Set<number>();
    const cells=children(tr,"tc").map((tc,cell)=>{
      const cp=child(tc,"tcPr");
      if (child(cp,"hMerge")) throw Error("이전 방식의 가로 병합 표는 편집할 수 없습니다.");
      const start=column,span=Number(val(cp,"gridSpan")||1);
      column=gridPosition(start,span,grid.length);
      const paragraphs=children(tc,"p");
      const item={column:start,span,key:row+"."+start,text:paragraphs.map(text).join(" ").trim().slice(0,48),
        width:widthOf(child(cp,"tcW"))};
      const merge=child(cp,"vMerge");
      if (merge) {
        if (attr(merge,"val")==="restart") active.set(start,item);
        else {
          const anchor=active.get(start);
          if (!anchor||anchor.span!==span) throw Error("세로 병합 셀의 시작 열과 너비를 확인하세요.");
          item.key=anchor.key;
          item.text=anchor.text;
          item.width=anchor.width;
        }
        continued.add(start);
      }
      if (selection) {
        const location={table:index,row,cell};
        if (selection.paraId&&paragraphs.some(p=>p.getAttributeNS("http://schemas.microsoft.com/office/word/2010/wordml","paraId")===selection.paraId))
          ids.push(location);
        if (selection.paragraphText&&paragraphs.some(p=>text(p)===selection.paragraphText)) matches.push(location);
      }
      return item;
    });
    for (const key of active.keys()) if (!continued.has(key)) active.delete(key);
    if (!cells.length||column+after!==grid.length||after<0) throw Error("표 격자와 행의 열 수가 일치하지 않습니다.");
    const reserved=grid.slice(0,before).concat(grid.slice(column)).reduce((a,b)=>a+b,0);
    return {cells,height,reserved,gap:override?count(override,"w",0):undefined};
  });
  if (!rows.length) throw Error("표에 행이 없습니다.");
  return {rows,grid,page,preferred,gap:count(child(props,"tblCellSpacing"),"w",0),
    indent:count(child(props,"tblInd"),"w",0),layout:attr(child(props,"tblLayout"),"type"),
    title:rows[0].cells.map(c=>c.text).join(" ").trim().slice(0,32)||"빈 표",problem:""};
}

export function cellSizeSource(bytes:Uint8Array,selection:Selection|null) {
  const zip=readZipEntries(bytes),doc=parse(zip.readEntryBytes(part)!,"document");
  const body=child(doc.documentElement,"body"),data=zip.readEntryBytes("word/settings.xml");
  const settings=data?parse(data,"settings"):undefined;
  if (!body||settings?.getElementsByTagNameNS(W,"documentProtection").length||
      ["permStart","sectPrChange","tblPrChange","tblGridChange","trPrChange","tcPrChange","cellIns","cellDel","cellMerge"]
        .some(k=>doc.getElementsByTagNameNS(W,k).length))
    throw Error("보호 문서 또는 표·구역 변경 이력이 있는 문서에서는 크기를 변경할 수 없습니다.");
  const sections=sectionNodes(body);
  const tables:SizeTable[]=[],matches:Location[]=[],ids:Location[]=[];
  let section=0;
  for (const e of Array.from(body.children)) {
    if (e.namespaceURI!==W) continue;
    if (e.localName==="p"&&child(child(e,"pPr"),"sectPr")) section++;
    if (e.localName!=="tbl") continue;
    try {
      tables.push(readTable(e,sections[section],on(child(settings?.documentElement,"gutterAtTop")),tables.length,selection,matches,ids));
    } catch(err) {
      tables.push({rows:[],grid:[],page:0,preferred:0,gap:0,indent:0,layout:"",title:"편집 제한",problem:(err as Error).message});
    }
  }
  if (!tables.length) throw Error("본문 표 안에 커서를 놓으세요.");
  // A duplicate inside a skipped or nested table must not redirect the edit
  // to the only matching cell in an editable table.
  let selected=ids.length===1?ids[0]:undefined;
  if (!selected&&matches.length===1&&!tables.some(t=>t.problem)) selected=matches[0];
  if (!selected&&matches.length===1) {
    const paragraphs=Array.from(body.getElementsByTagNameNS(W,"tbl"))
      .filter(tbl=>tbl.parentElement===body)
      .flatMap(tbl=>Array.from(tbl.getElementsByTagNameNS(W,"p")));
    if (paragraphs.filter(p=>text(p)===selection?.paragraphText).length===1) selected=matches[0];
  }
  return {tables,selected,
    createCopy(index:number,d:SizeDraft) {
      const info=tables[index];
      if (!info) throw Error("표를 선택하세요.");
      const plan=sizePlan(info,d);
      const copy=doc.cloneNode(true) as XMLDocument;
      const tbl=children(child(copy.documentElement,"body"),"tbl")[index];
      if (d.policy||d.gap!==""||d.indent!=="") {
        const props=ensure(tbl,"tblPr");
        if (d.policy) set(ensure(props,"tblLayout"),"type",d.policy);
        if (d.gap!=="") fixed(props,"tblCellSpacing",plan.gap);
        if (d.indent!=="") fixed(props,"tblInd",plan.indent);
      }
      children(tbl,"tr").forEach((tr,i)=>{
        const height=d.rows[i];
        if (height) {
          const h=ensure(ensure(tr,"trPr"),"trHeight");
          set(h,"hRule",height.type);
          set(h,"val",encodeSize(height,true));
        }
        children(tr,"tc").forEach((tc,j)=>{
          const width=d.cells[info.rows[i].cells[j].key];
          if (!width) return;
          const w=ensure(ensure(tc,"tcPr"),"tcW");
          set(w,"type",width.type);
          set(w,"w",encodeSize(width));
        });
      });
      const files:Record<string,Uint8Array>=Object.create(null);
      for (const key of zip.entries.keys()) files[key]=key===part?
        new TextEncoder().encode(new XMLSerializer().serializeToString(copy)):zip.readEntryBytes(key)!;
      return zipSync(files,{level:6});
    }};
}
export type CellSizeSource=ReturnType<typeof cellSizeSource>;
