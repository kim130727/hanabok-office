import {useRef,useState} from "react";
import {Calculator,X} from "lucide-react";
import {useModalFocus} from "./useOfficeFocus";
import {argumentHelp,integerFunctions,roundingFunctions,trigFunctions,hyperbolicFunctions,matrixFunctions,atanhBoundary,type Entry,mathPlan,type Destination} from "../adapters/office/xlsxIntegerFunctions";

const groups=[{title:"정수·제곱",items:integerFunctions},{title:"반올림·조합",items:roundingFunctions},
  {title:"삼각·로그",items:trigFunctions},{title:"쌍곡선",items:hyperbolicFunctions},
  {title:"난수·행렬",items:matrixFunctions}];
const btn="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50";
export function XlsxFunctionGallery({dest,close,apply}:{
  dest:Destination;close:()=>void;apply:(entry:Entry,args:string,replace:boolean)=>Promise<string>;
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  useModalFocus(dialog);
  const [entry,pick]=useState<Entry>(integerFunctions[0]);
  const [args,change]=useState<string>(entry.example);
  const [replace,confirm]=useState(false);
  const [error,fail]=useState("");
  const [busy,wait]=useState(false);
  const [result,finish]=useState("");
  const group=groups.find(g=>g.items.some(item=>item===entry))!;
  const address=dest.target.range.a1;
  let formula="",invalid="",range=address,first="";
  try {
    const plan=mathPlan(entry,args,address);
    formula=plan.formula;range=plan.range;first=plan.formulas[0][0];
  } catch(e) {invalid=(e as Error).message;}
  function select(item:Entry) {
    pick(item);change(item.example);confirm(false);fail("");
  }
  async function submit() {
    if (busy||result||invalid||dest.occupied&&!replace) return;
    wait(true);fail("");
    try {finish(await apply(entry,args,replace));}
    catch(e) {fail((e as Error).message);}
    finally {wait(false);}
  }
  return <dialog ref={dialog} aria-label="수학 함수" onCancel={e=>{e.preventDefault();if (!busy) close();}}
    onKeyDown={e=>e.stopPropagation()} className="m-auto max-h-[94dvh] w-[31rem] max-w-[96vw] rounded-xl bg-white text-sm text-slate-800 shadow-xl backdrop:bg-slate-950/20">
    <form className="flex max-h-[94dvh] flex-col" onSubmit={e=>{e.preventDefault();void submit();}}>
      <header className="flex items-center gap-2 border-b border-slate-200 p-4 text-emerald-900">
        <Calculator size={20}/><h2 className="flex-1 text-base font-semibold">수학 함수</h2>
        <button type="button" aria-label="창 닫기" disabled={busy} onClick={close}><X size={18}/></button>
      </header>
      <div className="min-h-0 space-y-4 overflow-y-auto p-4">
        <p className="break-all">결과 셀 <strong className="ml-1 text-emerald-900">{dest.name} · {address}</strong></p>
        <div role="group" aria-label="함수 종류" className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 sm:grid-cols-5">
          {groups.map(g=><button type="button" key={g.title} aria-pressed={group===g} disabled={busy||!!result}
            className={"flex-1 rounded-md py-1.5 text-xs font-semibold sm:text-sm "+(group===g?"bg-white text-emerald-900 shadow-sm":"text-slate-600")}
            onClick={()=>{if (group!==g) select(g.items[0]);}}>{g.title}</button>)}
        </div>
        <div role="group" aria-label={group.title+" 함수"} className="grid grid-cols-2 gap-1.5">
          {group.items.map((item,i)=><button key={item.id} type="button" data-command={item.id} data-initial-focus={i===0||undefined}
            className={"rounded-md border px-1 py-2 text-left text-xs sm:px-2 sm:text-sm font-semibold "+(entry===item?
              "border-emerald-700 bg-emerald-50 text-emerald-900":"border-slate-200 hover:bg-slate-50")}
            aria-pressed={entry===item} disabled={busy||!!result} onClick={()=>select(item)}
            onKeyDown={e=>{
              const step=({ArrowRight:1,ArrowLeft:-1,ArrowUp:-2,ArrowDown:2} as Record<string,number>)[e.key];
              if (!step) return;
              e.preventDefault();
              const count=group.items.length;
              // Wrap vertical navigation within the current column even with an odd last row.
              const columnSize=Math.ceil((count-i%2)/2)*2;
              const span=Math.abs(step)===2?columnSize:count;
              const next=(i+step+span)%span;
              e.currentTarget.parentElement!.querySelectorAll("button")[next].focus();
              select(group.items[next]);
            }}>{item.name}</button>)}
        </div>
        <div className="space-y-1.5">
          <p className="font-semibold">{entry.description}</p>
          {entry.name==="ATANH"&&<p data-command="xlsx.440" aria-live="polite" className="text-xs text-amber-800">{atanhBoundary(args)}</p>}
          {entry.arity==="radians"&&<p className="text-xs text-amber-800">각도가 매우 크거나 분모가 0에 가까우면 Excel과 근삿값이 다를 수 있습니다.</p>}
          {entry.arity!=="none"&&<><label className="block text-xs text-slate-600">인수 · {argumentHelp[entry.arity]}
            <input aria-label="함수 인수" autoComplete="off" spellCheck={false} disabled={busy||!!result}
              className="mt-1 block w-full rounded-md border border-slate-300 p-2 font-mono text-sm text-slate-900"
              value={args} onChange={e=>{change(e.target.value);fail("");}}/>
          </label>
          <p className="text-xs leading-5 text-slate-500">예시를 수정하세요. 같은 시트의 셀 주소나 숫자를 쉼표로 구분합니다.</p></>}
        </div>
        {!!formula&&!formula.startsWith(entry.name+"(")&&<p className="text-xs text-emerald-800">Excel과 같은 결과를 위해 아래 수식으로 입력합니다.</p>}
        {!!formula&&<code className="block break-all rounded-md bg-slate-100 p-3 text-sm">={formula}</code>}
        {range!==address&&<div className="space-y-1 text-xs text-emerald-900">
          <p>결과 범위 <strong>{range}</strong> · 셀마다 수식을 넣습니다.</p>
          <p className="break-all">첫 셀 수식 <code>={first}</code></p>
          <p>첫 셀 외에 기존 내용이 있으면 입력을 중단합니다.</p>
        </div>}
        {dest.occupied&&!result&&<label className="flex items-start gap-2 rounded-md bg-amber-50 p-3 text-amber-950">
          <input type="checkbox" checked={replace} disabled={busy} onChange={e=>confirm(e.target.checked)}/>
          <span className="min-w-0 break-all">기존 내용 바꾸기 · {(dest.cell.formula?"="+dest.cell.formula:dest.cell.displayText).slice(0,100)}</span>
        </label>}
        {(invalid||error)&&<p role="alert" className="text-red-700">{invalid||error}</p>}
        {result&&<p role="status" className="break-all font-semibold text-emerald-800">{result}</p>}
      </div>
      <footer className="flex justify-end gap-2 border-t border-slate-200 p-4">
        <button type="button" className={btn} disabled={busy} onClick={close}>{result?"닫기":"취소"}</button>
        {!result&&<button className="rounded-md bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
          type="submit" disabled={busy||!!invalid||dest.occupied&&!replace}>{busy?"입력 중…":"수식 넣기"}</button>}
      </footer>
    </form>
  </dialog>;
}
