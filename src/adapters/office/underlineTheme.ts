import {underlineSlices,type UnderlineStyle} from "./docxUnderline";
import {zipSync} from "fflate";
import {directionDocument} from "./docxDirection";
import type {UnderlineRange} from "./docxUnderline";

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const textTag = (run:Element) => run.getElementsByTagNameNS(W,"t")[0];

export function selectedUnderlines(bytes:Uint8Array, range:UnderlineRange) {
  const {paragraphs,xml,zip} = directionDocument(bytes);
  const matches = paragraphs.filter(p=>p.text.join("")===range.text);
  const para = matches.length===1 ? matches[0] : matches.find(p=>
    p.p.getAttributeNS("http://schemas.microsoft.com/office/word/2010/wordml","paraId")===range.paraId);
  if (!para || range.story!=="body") throw Error("고유한 본문 문단의 글자를 선택하세요.");
  const spans=underlineSlices(para.text,range.start,range.end).flatMap(({index,start,end,text})=>{
    const run=para.runs[index];
    if (run.getElementsByTagNameNS(W,"t").length!==1) throw Error("단순 글자 구간만 지원합니다.");
    const u=run.getElementsByTagNameNS(W,"u")[0];
    const style=u ? u.getAttributeNS(W,"val") ?? "single" : "none";
    const color=u?.getAttributeNS(W,"themeColor") ?? u?.getAttributeNS(W,"color") ?? "";
    return [{run,start,end,text,style,color}];
  });
  if (!spans.length) throw Error("글자를 다시 선택하세요.");
  const mixed=spans.some(s=>s.style!==spans[0].style || s.color!==spans[0].color);
  return {mixed,style:spans[0].style,color:spans[0].color,createCopy(format?:UnderlineStyle,theme?:string) {
    for (const {run,start,end,text,style} of spans) {
      for (const [from,to] of [[0,start],[start,end],[end,text.length]]) {
        if (from===to) continue;
        const copy=run.cloneNode(true) as Element;
        const t=textTag(copy);
        t.textContent=text.slice(from,to);
        t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");
        if (from===start) {
          let props=copy.getElementsByTagNameNS(W,"rPr")[0];
          if (!props) {
            props=xml.createElementNS(W,"w:rPr");
            copy.insertBefore(props,t);
          }
          let u=props.getElementsByTagNameNS(W,"u")[0];
          if (!u) {
            u=xml.createElementNS(W,"w:u");
            const later="effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath rPrChange".split(" ");
            props.insertBefore(u,Array.from(props.children).find(e=>later.includes(e.localName))??null);
          }
          u.setAttributeNS(W,"w:val",format ?? (style==="none"?"single":style));
          if (theme) {
            for (const key of ["color","themeTint","themeShade"]) u.removeAttributeNS(W,key);
            u.setAttributeNS(W,"w:themeColor",theme);
          }
        }
        run.parentNode!.insertBefore(copy,run);
      }
      run.remove();
    }
    const files:Record<string,Uint8Array>=Object.create(null);
    for(const key of zip.entries.keys()) files[key]=key==="word/document.xml"?
      new TextEncoder().encode(new XMLSerializer().serializeToString(xml)):zip.readEntryBytes(key)!;
    return zipSync(files,{level:6});
  }};
}
