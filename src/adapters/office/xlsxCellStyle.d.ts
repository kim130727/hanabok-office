export type StylePatch={
  scheme?:"major"|"minor";auto?:boolean;script?:"baseline"|"superscript"|"subscript";
  underline?:"none"|"singleAccounting"|"doubleAccounting";fill?:number;tint?:number;merge?:boolean;
};
export type StyleInfo={
  theme:{major:string;minor:string;colors:string[]};address:string;scheme:string;font:string;
  auto:boolean;script:string;underline:string;outline:boolean;shadow:boolean;colorIndex:number;tint:number;duplicates:number;
};
export function shade(rgb:string,tint:number):string;
export function inspectStyle(bytes:Uint8Array,name:string,range:string):StyleInfo;
export function editStyle(bytes:Uint8Array,name:string,range:string,options:StylePatch):Uint8Array;
