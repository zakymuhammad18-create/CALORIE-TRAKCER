import {roundMeasured} from './foods';
import type {VisionItem} from './vision';

export type ReviewRow=VisionItem & {amount:string;enabled:boolean;count?:string;size?:string;measure?:string};
export const macroKeys=['p','c','f'] as const;
export const household=['butir','potong','iris','tusuk','sdm','sdt','mangkuk','gelas','porsi','sajian','kemasan'];
export function rowQuantity(row:ReviewRow){
  return row.measure ? Number(row.count)*Number(row.size) : Number(row.amount);
}
export function component(row:ReviewRow,factor:number){
  const amount=rowQuantity(row)*factor;
  const ratio=amount/row.grams;
  const scale=(n:number|null)=>n===null?null:n*ratio;
  return {amount,kcal:row.kcal*ratio,p:scale(row.p),c:scale(row.c),f:scale(row.f)};
}
export function computePlate(rows:ReviewRow[],factor:number){
  const selected=rows.filter(row=>row.enabled);
  const valid=selected.length>0 && Number.isFinite(factor) && factor>=.01 && factor<=10 &&
    selected.every(row=>{
      const m=component(row,factor);
      return row.name.trim() && Number.isFinite(row.kcal) && Number.isFinite(row.grams) && row.grams>0 &&
        (!row.measure || (Number(row.count)>0 && Number(row.size)>0)) &&
        m.amount>0 && m.amount<=10000 && Number.isFinite(m.kcal) &&
        [row.kcal,row.p,row.c,row.f,m.kcal,m.p,m.c,m.f].every(n=>n===null||
          (Number.isFinite(n)&&n>=0&&n<=20000));
    });
  if(!valid)return null;
  const lines=selected.map(row=>component(row,factor));
  const totals={kcal:0,p:0,c:0,f:0};
  const missing={p:0,c:0,f:0};
  for(const line of lines){
    totals.kcal+=line.kcal;
    for(const k of macroKeys){
      const value=line[k];
      if(value===null)missing[k]++;
      else totals[k]+=value;
    }
  }
  if(Object.values(totals).some(n=>n>20000))return null;
  const total=roundMeasured(totals);
  for(const k of macroKeys)if(missing[k])total[k]=null;
  return {total,missing,known:totals};
}
