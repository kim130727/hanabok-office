import {zipSync} from "fflate";
import {readZipEntries} from "./ooxmlPackage.js";
import type {Properties} from "./documentProperties";
import {parse} from "./docxSettingsXml";
import {W,part,children,child,attr,set,text,on} from "./docxTableXml";
import {pageCounts,parseCode,resolveField,type InfoCode,type Values} from "./docxInfoFields";

const cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties";
const make=(p:Element,key:string)=>p.ownerDocument.createElementNS(W,"w:"+key);
const all=(p:Element,key:string)=>Array.from(p.getElementsByTagNameNS(W,key));
const locked=(e:Element)=>["true","1","on"].includes(attr(e,"fldLock"));
const preserve=(e:Element)=>e.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");

function readValues(model:Properties,filename:string):Values {
  const {values,extras,coreXml}=model;
  const [title,subject,author,by,created,modified,comments,keywords]=values;
  const core=new DOMParser().parseFromString(coreXml,"application/xml");
  const printed=core.getElementsByTagNameNS(cp,"lastPrinted")[0]?.textContent??"";
  const properties=[
    {name:"Title",label:"제목",value:title},{name:"Subject",label:"주제",value:subject},
    {name:"Author",label:"작성자",value:author},{name:"LastSavedBy",label:"마지막 저장자",value:by},
    {name:"Comments",label:"설명",value:comments},{name:"Keywords",label:"키워드",value:keywords},
    ...extras.filter(p=>/^(lpwstr|lpstr|bstr|i4|int|r8|bool)$/.test(p.type))
      .map(({name,value})=>({name,label:"사용자 지정 · "+name,value})),
  ];
  return {filename,title,subject,author,properties,CREATEDATE:created,SAVEDATE:modified,PRINTDATE:printed};
}

function sections(paras:Element[],canvas:HTMLElement,total:number) {
  let count=1;
  const indices=paras.map(p=>{
    const section=count;
    if (child(child(p,"pPr"),"sectPr")) count++;
    return section;
  });
  const pages=Array.from(canvas.querySelectorAll<HTMLElement>(".canvas-page .layout-page-mirror"),mirror=>{
    const page=Number(mirror.dataset.pageIndex);
    const sections:number[]=[];
    for (const block of mirror.querySelectorAll<HTMLElement>(".layout-page-content > [data-block-id]")) {
      const id=/^body:p(\d+)$/.exec(block.dataset.blockId??"");
      if (id) sections.push(indices[Number(id[1])]);
    }
    if (!sections.length) sections.push(Number(mirror.dataset.sectionIndex)+1);
    return {page,sections};
  });
  const counts=count===1?[total]:pageCounts(count,total,pages);
  return indices.map(section=>({section,pages:counts[section-1]}));
}

type Existing={at:number;code:InfoCode;instruction:string;previous:string;node:Element;results:Element[]};
function scan(paras:Element[]) {
  const found:Existing[]=[];
  const blocked=new Set<number>();
  let depth=0;
  function add(at:number,node:Element,instruction:string,results:Element[]) {
    const code=parseCode(instruction);
    if (code&&!locked(node)&&results.length)
      found.push({at,node,code,instruction:instruction.trim(),previous:results.map(e=>e.textContent).join(""),results});
  }
  paras.forEach((p,at)=>{
    if (depth||["del","ins","sdt","moveFrom","moveTo"].some(k=>all(p,k).length)) blocked.add(at);
    let field:{node:Element;instruction:string;separated:boolean;results:Element[]}|undefined;
    for (const e of Array.from(p.children)) {
      if (!depth&&e.namespaceURI===W&&e.localName==="fldSimple") {
        const safe=all(e,"*").every(c=>["r","rPr","t"].includes(c.localName)||c.parentElement?.localName==="rPr");
        if (safe&&!blocked.has(at)) add(at,e,attr(e,"instr"),all(e,"t"));
        continue;
      }
      if (e.namespaceURI!==W||e.localName!=="r") {
        if (depth||all(e,"fldChar").length) {field=undefined;blocked.add(at);}
        continue;
      }
      for (const c of Array.from(e.children)) {
        if (c.namespaceURI!==W) {field=undefined;continue;}
        if (c.localName==="fldChar") {
          const type=attr(c,"fldCharType");
          if (type==="begin") {
            field=depth===0?{node:c,instruction:"",separated:false,results:[]}:undefined;
            depth++;
          } else if (type==="separate"&&field&&!field.separated) field.separated=true;
          else if (type==="end"&&depth) {
            depth--;
            if (!depth&&field?.separated&&!blocked.has(at)) add(at,field.node,field.instruction,field.results);
            field=undefined;
          } else {field=undefined;blocked.add(at);}
        } else if (field&&c.localName!=="rPr") {
          if (c.localName==="instrText"&&!field.separated) field.instruction+=c.textContent??"";
          else if (c.localName==="t"&&field.separated) field.results.push(c);
          else field=undefined;
        }
      }
    }
    if (depth) blocked.add(at);
  });
  return {found:found.filter(f=>!blocked.has(f.at)),blocked};
}

export type Draft={at:number;code:InfoCode;existing:number};

export function infoFieldSource(bytes:Uint8Array,model:Properties,filename:string,paraId:string|null,canvas:HTMLElement,total:number) {
  const zip=readZipEntries(bytes),doc=parse(zip.readEntryBytes(part)!,"document");
  const body=child(doc.documentElement,"body"),settings=zip.readEntryBytes("word/settings.xml");
  const rules=settings?parse(settings,"settings").documentElement:undefined;
  if (!body||child(rules,"documentProtection")||on(child(rules,"trackRevisions"))||all(body,"permStart").length)
    throw Error("보호 또는 변경 추적 중인 문서는 정보 필드를 편집할 수 없습니다.");
  const values=readValues(model,filename);
  const paras=children(body,"p"),layout=sections(paras,canvas,total);
  const {found,blocked}=scan(paras);
  const paragraphs=paras.map((p,i)=>(i+1)+". "+(text(p).trim().slice(0,40)||"본문 문단")+" · "+layout[i].section+"구역");
  const selected=paras.findIndex(p=>paraId&&p.getAttributeNS("http://schemas.microsoft.com/office/word/2010/wordml","paraId")===paraId);
  function preview(d:Draft) {
    const current=found[d.existing];
    if (d.existing!==-1&&!current) throw Error("갱신할 필드를 선택하세요.");
    const at=current?.at??d.at;
    if (!paras[at]||blocked.has(at)) throw Error("변경 기록이나 복잡한 필드가 없는 본문 문단을 선택하세요.");
    const result=resolveField(current?.code??d.code,values,layout[at]);
    if (current&&!result.value) throw Error("속성 값이 없어 기존 결과를 유지합니다.");
    return {...result,instruction:current?.instruction??result.instruction};
  }
  function save(d:Draft) {
    const {instruction,value}=preview(d);
    const copy=doc.cloneNode(true) as XMLDocument;
    const rows=children(child(copy.documentElement,"body"),"p");
    if (d.existing!==-1) {
      const {node,results}=scan(rows).found[d.existing];
      set(node,"dirty","true");
      results.forEach((e,i)=>{e.textContent=i?"":value;if (!i) preserve(e);});
    } else {
      const p=rows[d.at];
      const field=p.appendChild(make(p,"fldSimple"));
      set(field,"instr"," "+instruction+" ");
      set(field,"dirty","true");
      const t=field.appendChild(make(p,"r")).appendChild(make(p,"t"));
      preserve(t);t.textContent=value;
    }
    const files:Record<string,Uint8Array>=Object.create(null);
    for (const key of zip.entries.keys()) files[key]=key===part?
      new TextEncoder().encode(new XMLSerializer().serializeToString(copy)):zip.readEntryBytes(key)!;
    // The worker stamps dcterms:modified on every snapshot. Keep the saved properties
    // until the normal write path applies any pending user edits.
    if (files["docProps/core.xml"]) files["docProps/core.xml"]=new TextEncoder().encode(model.coreXml);
    return zipSync(files,{level:6});
  }
  return {paragraphs,selected:Math.max(0,selected),properties:values.properties.map(({name,label})=>({name,label})),
    existing:found.map(({at,code,instruction,previous})=>({at,code,instruction,previous})),preview,save};
}
export type InfoFieldSource=ReturnType<typeof infoFieldSource>;
