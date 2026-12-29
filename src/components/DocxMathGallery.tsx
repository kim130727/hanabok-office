import {createElement as el,useEffect,useRef,useState,type ReactNode} from "react";
import {LayoutGrid,X} from "lucide-react";
import {accents,functions,kinds,marks,pairs,sample,splitRow,templates,validate,type Formula} from "../adapters/office/docxMath";
import type {MathSource} from "../adapters/office/docxMathXml";

const field="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm";
const token=(value:string)=>el("mtext",null,value);
const operator=(value:string)=>el("mo",null,value);
function Preview({f}:{f:Formula}) {
  const {kind,body,lower,upper,symbol}=f;
  const content=token(body);
  let result:ReactNode;
  if (kind==="array"||kind==="system") {
    const rows=f.rows.map((row,i)=>{
      const parts=splitRow(row,f.align);
      return el("mtr",{key:i},parts.map((v,j)=>el("mtd",{key:j,style:{textAlign:f.align?j?"left":"right":"center"}},token(v))));
    });
    result=el("mrow",null,kind==="system"?operator("{"):null,el("mtable",null,rows));
  } else if (kind==="integral"||kind==="sum"||kind==="product") {
    result=el("mrow",null,el(kind==="integral"?"msubsup":"munderover",null,
      operator(templates[kind][1]),token(lower),token(upper)),content);
  } else if (kind==="delimiter") result=el("mrow",null,operator(symbol[0]),content,operator(symbol[1]));
  else if (kind==="accent") result=el("mover",{accent:"true"},content,operator(marks[accents.indexOf(symbol)]));
  else {
    const name=el("mi",null,kind==="trig"?symbol:templates[kind][1]);
    result=el("mrow",null,kind==="limit"?el("munder",null,name,token(lower)):
      kind==="log"&&lower?el("msub",null,name,token(lower)):name,el("mspace",{width:"0.35em"}),content);
  }
  return el("math",{display:"block"},result);
}

export function DocxMathGallery({source,close,save}:{
  source:MathSource;close:()=>void;save:(bytes:Uint8Array)=>void;
}) {
  const ref=useRef<HTMLDialogElement>(null);
  const [at,place]=useState(source.initial);
  const [target,choose]=useState(-1);
  const [f,update]=useState(()=>sample("integral"));
  const [error,fail]=useState("");
  const old=source.entries[target];
  const {kind,symbol}=f;
  const nary=kind==="integral"||kind==="sum"||kind==="product";
  const multi=kind==="system"||kind==="array";
  const choices=kind==="trig"?functions:kind==="delimiter"?pairs:kind==="accent"?accents:null;
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    dialog.querySelector("select")?.focus();
    return ()=>dialog.close();
  },[]);
  function change(patch:Partial<Formula>) {update({...f,...patch});fail("");}
  function write() {
    try {save(source.save(target,at,f));}
    catch(e) {fail((e as Error).message);}
  }
  let problem="";
  try {validate(f);} catch(e) {problem=(e as Error).message;}
  const locked=!!old&&!old.formula;
  const missing=!old&&(at<0||source.paragraphs[at]?.disabled);
  return <dialog ref={ref} aria-label="수식 갤러리" onCancel={close} onKeyDown={e=>e.stopPropagation()}
    className="m-auto w-[32rem] max-w-[96vw] max-h-[94dvh] rounded-xl bg-white text-slate-800 shadow-xl backdrop:bg-slate-950/15">
    <div className="flex max-h-[94dvh] flex-col text-sm">
      <header className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-blue-950">
        <LayoutGrid size={18}/><h2 className="flex-1 text-base font-semibold">수식 갤러리</h2>
        <button aria-label="수식 갤러리 닫기" onClick={close}><X size={18}/></button>
      </header>
      <section className="min-h-0 space-y-4 overflow-y-auto p-4">
        <div className="flex flex-wrap gap-3">
          <label className="min-w-0 flex-1 basis-40">편집 대상
            <select className={field} aria-label="편집 대상" value={target} onChange={e=>{
              const index=Number(e.target.value);
              choose(index);fail("");update(source.entries[index]?.formula??sample("integral"));
            }}>
              <option value="-1">새 수식</option>
              {source.entries.map((entry,i)=><option key={i} value={i}>{entry.label}</option>)}
            </select>
          </label>
          {!old&&<label className="min-w-0 flex-1 basis-40">문단 끝에 삽입
            <select aria-label="삽입 문단" className={field} value={at} onChange={e=>{place(Number(e.target.value));fail("");}}>
              {source.paragraphs.map((p,i)=><option key={i} value={i} disabled={p.disabled}>{p.label}</option>)}
            </select>
          </label>}
        </div>
        {locked?<p className="rounded-md bg-amber-50 p-3 text-amber-950">기존 구조와 서식을 보존하기 위해 이 수식은 보기만 지원합니다.</p>:<>
          <div role="group" aria-label="수식 종류" className="grid grid-cols-5 gap-1 sm:gap-2">
            {kinds.map(k=>{
              const [label,icon,id]=templates[k];
              return <button aria-label={label} data-command={id} key={k} aria-pressed={kind===k}
                className={"flex flex-col items-center min-w-0 rounded-lg border px-0.5 py-1.5 text-xs "+(k===kind?
                  "border-blue-600 bg-blue-50 font-semibold text-blue-800":"border-slate-200 bg-white hover:bg-slate-50")}
                onClick={()=>{if (k!==kind) {
                  const keepRows=multi&&(k==="array"||k==="system");
                  const keepLimits=(kind==="sum"||kind==="product")&&(k==="sum"||k==="product");
                  change(keepRows||keepLimits?{kind:k}:sample(k));
                }}}>
                <span aria-hidden="true" className="font-serif text-xl leading-7">{icon}</span>{label}
              </button>;
            })}
          </div>
          {multi?<div className="space-y-2">
            <label className="block">수식 목록
              <textarea rows={3} className={field+" font-mono"} aria-label="수식 목록" value={f.rows.join("\n")}
                onChange={e=>change({rows:e.target.value.split("\n")})}/>
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2"><input type="checkbox" checked={f.align}
                onChange={e=>change({align:e.target.checked})}/>관계 기호에 맞춤</label>
              <span className="text-xs text-slate-600">한 줄에 식 하나씩 · 2~12줄</span>
            </div>
          </div>:<>
            {choices&&<label className="block">{kind==="trig"?"함수":kind==="delimiter"?"괄호 쌍":"악센트 기호"}
              <select className={field} aria-label="수식 기호" value={symbol} onChange={e=>change({symbol:e.target.value})}>
                {choices.map(s=><option value={s} key={s}>{kind==="accent"?"x"+s:s}</option>)}
              </select>
            </label>}
            {(nary||kind==="limit"||kind==="log")&&<div className="flex gap-3">
              <label className="min-w-0 flex-1">{kind==="limit"?"극한 조건":kind==="log"?"로그의 밑":"하한"}
                <input className={field} maxLength={500} value={f.lower} onChange={e=>change({lower:e.target.value})}/>
              </label>
              {nary&&<label className="min-w-0 flex-1">상한
                <input className={field} maxLength={500} value={f.upper} onChange={e=>change({upper:e.target.value})}/>
              </label>}
            </div>}
            <label className="block">수식 내용
              <input className={field} maxLength={500} value={f.body} onChange={e=>change({body:e.target.value})}/>
            </label>
          </>}
          <div className="rounded-lg bg-slate-50 p-3" aria-live="polite">
            <p className="mb-2 text-xs font-semibold text-slate-600">미리보기</p>
            {problem?<p className="text-red-700" role="alert">{problem}</p>:
              <div className="overflow-x-auto py-1 text-xl text-blue-950"><Preview f={f}/></div>}
          </div>
        </>}
        {(error||missing)&&<p role="alert" className="text-red-700">{error||"삽입할 일반 문단이 없습니다."}</p>}
      </section>
      <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 p-3">
        <button className="rounded-md border border-slate-300 px-3 py-2" onClick={close}>닫기</button>
        <button className="rounded-md bg-blue-700 px-3 py-2 text-white disabled:opacity-40" disabled={locked||missing||!!problem} onClick={write}>수식 사본 저장</button>
      </footer>
    </div>
  </dialog>;
}
