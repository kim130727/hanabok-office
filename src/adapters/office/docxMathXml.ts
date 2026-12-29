import type {Properties} from "./documentProperties";
import {fieldDocument} from "./docxFieldXml";
import {child,children,part,text} from "./docxTableXml";
import {parse} from "./docxSettingsXml";
import {readZipEntries} from "./ooxmlPackage.js";
import {build,read,templates,type Formula,type Part} from "./docxMath";

const M="http://schemas.openxmlformats.org/officeDocument/2006/math";
const XML="http://www.w3.org/XML/1998/namespace";
const mathNodes=(root:Element)=>Array.from(root.getElementsByTagNameNS(M,"oMath"));
const unsupported="이 수식은 원래 구조와 서식을 보존하기 위해 보기만 지원합니다.";

function encode(doc:Document,p:Part) {
  const e=doc.createElementNS(M,"m:"+p.name);
  if (p.value!==undefined) e.setAttributeNS(M,"m:val",p.value);
  if (p.txt!==undefined) {
    if (p.txt.trim()!==p.txt) e.setAttributeNS(XML,"xml:space","preserve");
    e.textContent=p.txt;
  }
  for (const item of p.items) e.append(encode(doc,item));
  return e;
}
function decode(e:Element,depth=0):Part {
  if (depth>16||e.namespaceURI!==M||e.children.length>32) throw Error(unsupported);
  const p:Part={name:e.localName,items:[]};
  for (const a of Array.from(e.attributes)) {
    if (a.namespaceURI==="http://www.w3.org/2000/xmlns/") continue;
    if (a.namespaceURI===M&&a.localName==="val") p.value=a.value;
    else if (!(p.name==="t"&&a.namespaceURI===XML&&a.localName==="space"&&a.value==="preserve")) throw Error(unsupported);
  }
  if (p.name==="t") p.txt=e.textContent??"";
  for (const c of Array.from(e.childNodes)) {
    if (c.nodeType===1&&p.name!=="t") p.items.push(decode(c as Element,depth+1));
    else if (c.nodeType!==3||p.name!=="t"&&c.textContent?.trim()) throw Error(unsupported);
  }
  return p;
}
export function mathSource(bytes:Uint8Array,model:Properties,paraId:string|null,original?:Uint8Array) {
  const {body,paras,copy,blocked}=fieldDocument(bytes,model,()=>undefined);
  const nodes=mathNodes(body);
  if (original) {
    const prior=parse(readZipEntries(original).readEntryBytes(part)!,"document");
    const old=mathNodes(prior.documentElement);
    if (old.length!==nodes.length||old.some((e,i)=>!e.isEqualNode(nodes[i])))
      throw Error("편집 중 기존 수식의 구조가 달라졌습니다. 원본에서 수식을 먼저 편집하세요.");
  }
  const current=paras.findIndex(p=>paraId&&p.getAttributeNS("http://schemas.microsoft.com/office/word/2010/wordml","paraId")===paraId);
  const paragraphs=paras.map((p,i)=>({
    label:(i+1)+"문단 · "+(text(p).slice(0,30)||"빈 문단"),
    disabled:blocked.has(i)||!!child(child(p,"pPr"),"sectPr")||!!p.getElementsByTagNameNS(M,"oMathPara").length,
  }));
  const initial=current>=0&&!paragraphs[current].disabled?current:paragraphs.findIndex(p=>!p.disabled);
  const entries=nodes.map((node,i)=>{
    const parent=node.parentElement!;
    const block=parent.namespaceURI===M&&parent.localName==="oMathPara";
    const at=paras.indexOf(block?parent.parentElement!:parent);
    let formula:Formula|undefined;
    if (at>=0&&!blocked.has(at)) {
      try {formula=read(decode(node));} catch { /* Preserve foreign markup unchanged. */ }
    }
    const label=(i+1)+". "+(formula?templates[formula.kind][0]:"보존 전용")+" · "+(node.textContent??"").trim().slice(0,30);
    return {formula,label};
  });
  function save(target:number,at:number,formula:Formula) {
    if (target===-1) {
      if (!paragraphs[at]||paragraphs[at].disabled) throw Error("삽입할 일반 문단을 선택하세요.");
    } else if (!entries[target]?.formula) throw Error(unsupported);
    const tree=build(formula);
    return copy(root=>{
      const math=encode(root.ownerDocument,tree);
      if (target===-1) children(root,"p")[at].append(math);
      else mathNodes(root)[target].replaceWith(math);
    });
  }
  return {initial,paragraphs,entries,save};
}
export type MathSource=ReturnType<typeof mathSource>;
