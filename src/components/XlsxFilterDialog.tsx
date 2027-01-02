import {useRef,useState} from "react";
import {Filter} from "lucide-react";
import type {XlsxAsyncEditorApi} from "@betteroffice/xlsx-react";
import {filterPlan,filterModes,comparisons,type FilterRequest,type FilterMode,type FilterTest,type CompareOp} from "../adapters/office/xlsxAdvancedFilter.js";
import {rectangle} from "../adapters/office/xlsxRangeEdit.js";
import {columnName} from "../adapters/office/xlsxDimensions.js";
import {useModalFocus} from "./useOfficeFocus";

export type FilterDraft={api:XlsxAsyncEditorApi;version:string;name:string;range:string;mode:FilterMode;key:string};
export type FilterTools={modes:typeof filterModes;open:(mode:FilterMode)=>void};
const help:Record<FilterMode,string>={
  blank:"값이 없는 행만 표시합니다. 숫자 0은 빈 셀에 포함하지 않습니다.",
  nonblank:"숫자 0을 포함해 값이 있는 행만 표시합니다.",
  and:"같은 열에서 두 조건을 모두 만족하는 행만 표시합니다.",
  or:"같은 열에서 둘 중 하나 이상을 만족하는 행을 표시합니다.",
  top:"가장 큰 숫자부터 선택합니다. 경계에서 같은 값은 모두 표시합니다.",
  bottom:"가장 작은 숫자부터 선택합니다. 경계에서 같은 값은 모두 표시합니다.",
  percent:"숫자 개수에 비율을 곱하고 소수점을 버립니다. 최소 한 개와 경계의 동점을 포함합니다.",
  average:"기준 열의 숫자 평균보다 큰 값만 표시합니다.",
  color:"기준 셀과 같은 단색 채우기가 있는 행만 표시합니다.",
  icon:"기준 열 전체에 적용한 아이콘 집합에서 같은 아이콘을 찾습니다.",
  clear:"이 고급 필터가 숨긴 행만 다시 표시합니다. 필터 단추와 정렬 정보는 유지합니다."
};
const field="mt-1 block w-full min-w-0 rounded-md border border-slate-300 bg-white p-2 text-sm font-normal focus-visible:outline-2 focus-visible:outline-emerald-700";
const label="block min-w-0 text-xs font-semibold";
function firstKey(range:string) {
  try {return columnName(rectangle(range).left+1);}
  catch {return "";}
}
function TestFields({number,test,set}:{number:number;test:FilterTest;set:(value:FilterTest)=>void}) {
  return <div className="grid grid-cols-2 gap-3">
    <label className={label}>조건 {number}
      <select className={field} value={test.op} onChange={e=>set({...test,op:e.target.value as CompareOp})}>
        {comparisons.map(([op,text])=><option key={op} value={op}>{text}</option>)}
      </select>
    </label>
    <label className={label}>비교값 {number}
      <input className={field} required maxLength={255} value={test.value} onChange={e=>set({...test,value:e.target.value})}/>
    </label>
  </div>;
}
export function XlsxFilterDialog({draft,apply,close,busy}:{
  draft:FilterDraft;apply:(request:FilterRequest)=>Promise<void>;close:()=>void;busy:boolean;
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [mode,choose]=useState(draft.mode);
  const [range,setRange]=useState(draft.range);
  const [key,setKey]=useState(draft.key);
  const [first,setFirst]=useState<FilterTest>({op:"greaterThanOrEqual",value:""});
  const [second,setSecond]=useState<FilterTest>({op:"lessThan",value:""});
  const [sample,setSample]=useState(""),[amount,setAmount]=useState("10");
  const [working,setWorking]=useState(false);
  const [error,fail]=useState("");
  useModalFocus(dialog);
  const request={range,key,mode,sample,amount:Number(amount),first,second};
  const visual=mode==="color" || mode==="icon",pair=mode==="and" || mode==="or";
  let plan:ReturnType<typeof filterPlan>|undefined,issue="";
  if (range && (key || mode==="clear") && (!visual || sample) && (!pair || (first.value && second.value))) {
    try {plan=filterPlan(request);}
    catch(e) {issue=e instanceof Error?e.message:"범위를 확인하세요.";}
  }
  async function submit() {
    if (!plan || busy || working) return;
    setWorking(true);
    try {await apply(request);close();}
    catch(e) {fail(e instanceof Error?e.message:"필터 적용에 실패했습니다.");setWorking(false);}
  }
  return <dialog ref={dialog} aria-label="고급 필터" onCancel={e=>{e.preventDefault();if (!working) close();}}
    onKeyDown={e=>{e.stopPropagation();if ((e.ctrlKey||e.metaKey)&&e.key==="s") e.preventDefault();}}
    className="m-auto w-[min(492px,94vw)] rounded-xl bg-white p-0 text-slate-800 shadow-xl backdrop:bg-slate-950/40">
    <form className="flex max-h-[92vh] flex-col" onSubmit={e=>{e.preventDefault();void submit();}}>
      <header className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 font-bold">
        <Filter size={18} className="text-emerald-700"/>고급 필터
        <span className="ml-auto max-w-[60%] truncate rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-900">{draft.name}</span>
      </header>
      <fieldset disabled={working} onChange={()=>fail("")} className="min-h-0 min-w-0 space-y-3 overflow-auto px-4 py-3 text-sm">
        <div className="grid grid-cols-[3fr_2fr] gap-3">
          <label className={label}>필터 범위 (머리글 포함)
            <input className={field} placeholder="A1:C10" required value={range} onChange={e=>{
              if (!key || key===firstKey(range)) setKey(firstKey(e.target.value));
              setRange(e.target.value);
            }}/>
          </label>
          <label className={label}>기준 열
            <input className={field} disabled={mode==="clear"} placeholder="B" required value={key} onChange={e=>setKey(e.target.value)}/>
          </label>
        </div>
        <label className={label}>필터 방식
          <select className={field} value={mode} onChange={e=>choose(e.target.value as FilterMode)}>
            {filterModes.map(([id,text])=><option key={id} value={id}>{text}</option>)}
            <option value="clear">고급 필터 해제</option>
          </select>
        </label>
        {pair&&<>
          <TestFields number={1} test={first} set={setFirst}/>
          <TestFields number={2} test={second} set={setSecond}/>
        </>}
        {visual&&<label className={label}>기준 셀
          <input className={field} placeholder="B2" required value={sample} onChange={e=>setSample(e.target.value)}/>
        </label>}
        {["top","bottom","percent"].includes(mode)&&<label className={label}>{mode==="percent"?"상위 비율 (%)":"항목 수"}
          <input className={field} type="number" min={1} step={1} max={mode==="percent"?100:500}
            required value={amount} onChange={e=>setAmount(e.target.value)}/>
        </label>}
        <section className="space-y-1 rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-950" aria-live="polite">
          {plan&&<p className="break-all font-semibold">{mode==="clear"?plan.area.a1:plan.keyRange} · 데이터 {plan.area.rows-1}행</p>}
          <p>{help[mode]}</p>
        </section>
        <p className="text-xs leading-5 text-slate-600">한 번에 한 열을 필터링합니다. 적용하면 이전 고급 필터를 교체하고 실행 취소 기록을 초기화합니다.</p>
        {(issue||error)&&<p role="alert" className="text-sm text-red-700">{issue||error}</p>}
      </fieldset>
      <footer className="flex justify-end gap-2 border-t border-slate-200 px-4 py-3 text-sm font-semibold">
        <button type="button" className="rounded-md px-4 py-2 hover:bg-slate-100" disabled={working} onClick={close}>취소</button>
        <button disabled={!plan||working||busy} className="rounded-md bg-emerald-800 px-4 py-2 text-white disabled:opacity-40">{working?"적용 중…":mode==="clear"?"해제":"적용"}</button>
      </footer>
    </form>
  </dialog>;
}
