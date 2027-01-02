import {strToU8} from "fflate";
import {openSheet,walk} from "./xlsxRangeParts.js";
import {rectangle} from "./xlsxRangeEdit.js";
import {tag,replace,intersects} from "./xlsxPasteParts.js";
import {resolveRelTarget} from "./ooxmlPackage.js";
import {attributes} from "./xlsxDimensions.js";
import {scan,recalculate,saveChanges} from "./xlsxCellTransfer.js";
import {columnContext} from "./xlsxSortKeys.js";
import {condition,filterPlan} from "./xlsxFilterCriteria.js";
export {filterModes,comparisons,filterPlan} from "./xlsxFilterCriteria.js";

// Remember which rows this filter hid. A worksheet's hidden attribute alone
// cannot distinguish filtered rows from manually hidden rows on reopen.
const uri="urn:hanabok-office:xlsx:filter-rows:1";
const active=n=>["1","true"].includes(n?.attrs.hidden);

function context(sheet,area) {
  const rows=new Map(),previous=new Set();
  let root,props,data,after,filter,sort,columns=0,owned=false,foreign=false;
  const {rules,read}=columnContext(sheet,(n,p)=>{
    if (!p) root=n;
    if (p?.name==="worksheet") {
      if (n.name==="sheetPr") props=n;
      if (n.name==="sheetData") data=n;
      if (["sheetData","sheetCalcPr","sheetProtection","protectedRanges","scenarios"].includes(n.name)) after=n;
      if (n.name==="autoFilter") filter=n;
    }
    if (p?.name==="autoFilter") {
      if (n.name==="filterColumn") columns++;
      else if (n.name==="sortState") sort=n;
      else if (n.name!=="extLst") foreign=true;
    }
    if (p?.name==="ext" && n.uri===uri && n.name==="filtered" && p.attrs.uri===uri) {
      p.managed=true;
      p.rows=n.attrs.rows;
    }
    if (p?.name==="extLst" && n.name==="ext") {
      if (n.managed) p.rows=n.rows;
      else p.foreign=true;
    }
    if (n.name==="extLst" && p?.name==="autoFilter") {
      if (n.foreign) foreign=true;
      if (n.rows!==undefined) {
        owned=true;
        for (const id of n.rows.split(" ")) if (id) previous.add(Number(id));
      }
    }
    if (n.name==="row" && p?.name==="sheetData") rows.set(Number(n.attrs.r)-1,n);
    if (n.name==="mergeCell" && intersects(rectangle(n.attrs.ref),area)) throw Error("병합 셀을 제외하고 선택하세요.");
  });
  if (!data || data.end===data.tagEnd || !rows.has(area.top)) throw Error("머리글이 있는 범위를 선택하세요.");
  if (filter) {
    const ref=rectangle(filter.attrs.ref);
    const headerOnly=ref.rows===1 && ref.top===area.top && ref.left===area.left && ref.right===area.right && !columns;
    if (!headerOnly && ref.a1!==area.a1) throw Error("기존 자동 필터 범위 "+ref.a1+"을 선택하세요.");
    if (foreign || columns>1 || (columns && !owned))
      throw Error("다른 필터 조건을 보호하기 위해 적용을 중단했습니다. 기존 조건을 먼저 해제하세요.");
  }
  if (sheet.zip.entries.has(sheet.rels)) walk(sheet.read(sheet.rels),n=>{
    if (n.name!=="Relationship" || n.attrs.TargetMode==="External" || !/\/(table|pivotTable)$/.test(n.attrs.Type)) return;
    walk(sheet.read(resolveRelTarget(sheet.rels,n.attrs.Target)),t=>{
      if (["table","location"].includes(t.name) && t.attrs.ref && intersects(rectangle(t.attrs.ref),area))
        throw Error("표 또는 피벗 영역은 지원하지 않습니다.");
    });
  });
  return {rows,previous,root,props,data,after,filter,sort,rules,read,owned};
}

function rewrite(xml,info,plan,entries,rule,clear) {
  const {area,col}=plan;
  const {rows,previous,root,props,data,after,filter,sort}=info;
  const p=root.prefix,edits=[],filtered=[];
  const present=[...rows.keys()].sort((a,b)=>a-b);
  let next=0;
  const missing=new Map();
  for (const e of entries) {
    const row=rows.get(e.row);
    if (active(row) && !previous.has(e.row+1)) continue;
    const hide=!rule.match(e);
    if (hide) filtered.push(e.row+1);
    if (row) {
      if (active(row)!==hide) edits.push([row.start,row.tagEnd,attributes(tag(xml,row),{hidden:hide?1:null})]);
    } else if (hide) {
      while (next<present.length && present[next]<e.row) next++;
      const at=rows.get(present[next])?.start??xml.lastIndexOf("</",data.end-1);
      missing.set(at,(missing.get(at)??"")+"<"+p+'row r="'+(e.row+1)+'" hidden="1"/>');
    }
  }
  for (const [at,body] of missing) edits.push([at,at,body]);
  if (props) edits.push([props.start,props.tagEnd,attributes(tag(xml,props),{filterMode:clear?null:1})]);
  else if (!clear) edits.push([root.tagEnd,root.tagEnd,"<"+p+'sheetPr filterMode="1"/>']);
  const start=filter?.start??after.end;
  const open=filter?attributes(tag(xml,filter),{ref:area.a1}).replace(/\/>$/,">"):"<"+p+'autoFilter ref="'+area.a1+'">';
  const column=clear?"":"<"+p+'filterColumn colId="'+(col-area.left)+'">'+rule.xml+"</"+p+"filterColumn>";
  const ext=clear?"":"<"+p+"extLst><"+p+'ext uri="'+uri+'"><hb:filtered xmlns:hb="'+uri+
    '" rows="'+filtered.join(" ")+'"/></'+p+"ext></"+p+"extLst>";
  const state=sort?xml.slice(sort.start,sort.end):"";
  edits.push([start,filter?.end??start,open+column+state+ext+"</"+p+"autoFilter>"]);
  return replace(xml,edits);
}

export function existingFilterRange(bytes,name) {
  let ref;
  walk(openSheet(bytes,name).xml,(n,p)=>{
    if (n.name==="autoFilter" && p?.name==="worksheet" && n.attrs.ref) ref=rectangle(n.attrs.ref).a1;
  });
  return ref;
}

export async function applyFilter(bytes,name,request) {
  const plan=filterPlan(request),{area,col}=plan;
  const key=rectangle(plan.keyRange),region={source:key,target:key};
  let sheet=openSheet(bytes,name),cells=scan(sheet.xml,region);
  const clear=request.mode==="clear";
  if (!clear) for(let row=key.top;row<=key.bottom;row++) {
    if (!cells({row,col}).f) continue;
    const engine=await import("@betteroffice/xlsx");
    await engine.initWasm();
    sheet=openSheet(recalculate(engine,bytes),name);
    cells=scan(sheet.xml,region);
    break;
  }
  const info=context(sheet,area);
  if (clear && !info.owned) throw Error("해제할 고급 필터가 없습니다.");
  const entries=[];
  for(let row=key.top;row<=key.bottom;row++) {
    const cell=cells({row,col});
    entries.push({row,style:cell.style,...info.read(cell)});
  }
  const changes=new Map(),put=(path,xml)=>changes.set(path,strToU8(xml));
  const rule=condition(sheet,plan,request,entries,info.rules,put,info.root.prefix);
  put(sheet.path,rewrite(sheet.xml,info,plan,entries,rule,clear));
  return saveChanges(sheet,changes);
}
