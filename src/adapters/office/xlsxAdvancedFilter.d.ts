export type FilterMode="blank"|"nonblank"|"and"|"or"|"top"|"bottom"|"percent"|"average"|"color"|"icon"|"clear";
export type CompareOp="equal"|"notEqual"|"greaterThan"|"greaterThanOrEqual"|"lessThan"|"lessThanOrEqual";
export type FilterTest={op:CompareOp;value:string};
export type FilterRequest={range:string;key:string;mode:FilterMode;first?:FilterTest;second?:FilterTest;amount?:number;sample?:string};
export const filterModes:readonly (readonly [FilterMode,string])[];
export const comparisons:readonly (readonly [CompareOp,string])[];
export function existingFilterRange(bytes:Uint8Array,name:string):string|undefined;
export function filterPlan(request:FilterRequest):{area:{a1:string;rows:number};keyRange:string;col:number};
export function applyFilter(bytes:Uint8Array,name:string,request:FilterRequest):Promise<Uint8Array>;
