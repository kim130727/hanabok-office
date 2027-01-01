export interface CalculationPolicy {
  mode:"auto"|"autoNoTable"|"manual";
  iterate:boolean;
  count:number;
  delta:number;
}
export type CalculationRequest=CalculationPolicy & {scope:"all"|"sheet"|"rebuild"};
export function calculationPolicy(bytes:Uint8Array):CalculationPolicy;
export function policyError(options:CalculationPolicy):string;
export function calculateWorkbook(bytes:Uint8Array,active:string,request:CalculationRequest):Promise<Uint8Array>;
