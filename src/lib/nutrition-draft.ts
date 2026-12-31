import { type Basis, type Food, type MeasuredNutrition, readLabelNumber, roundMeasured } from './foods';
import type { LogEntry, MealSlot } from '../data/types';

export interface DraftQuality {
  identity: 'exact' | 'likely' | 'unknown';
  portion: 'weighed' | 'official' | 'converted' | 'estimated' | 'unknown';
  nutrients: 'label' | 'composition' | 'recipe' | 'ai' | 'unknown';
}
export interface DraftItem extends MeasuredNutrition {
  name: string; unit: Basis; amount: number; confidence: DraftQuality;
  range?: { min: number; max: number };
  assumptions?: string[]; clarification?: string;
}
export interface DraftInput {
  name: string; unit: Basis; reference: string; consumed: string;
  kcal: string; p: string; c: string; f: string;
}
const asText = (v: number | null) => v === null ? '' : String(v);
export function itemToInput(i: DraftItem): DraftInput {
  return {name:i.name, unit:i.unit, reference:String(i.amount), consumed:String(i.amount),
    kcal:asText(i.kcal), p:asText(i.p), c:asText(i.c), f:asText(i.f)};
}
export function emptyDraft(unit: Basis = 'porsi'): DraftInput {
  return {name:'',unit,reference:unit === 'porsi' ? '1' : '',consumed:unit === 'porsi' ? '1' : '',kcal:'',p:'',c:'',f:''};
}
export function catalogItem(f: Food): DraftItem | null {
  if (f.kcal === null || !Number.isFinite(f.kcal) || f.kcal < 0) return null;
  return {name:f.n,unit:f.b,amount:f.b === 'porsi' ? 1 : 100,kcal:f.kcal,p:f.p,c:f.c,f:f.f,
    confidence:{identity:'likely',portion:'unknown',nutrients:f.conf === 'B'?'recipe': f.conf === 'AI'?'ai':f.conf === 'A'?'composition':'unknown'},
    assumptions:['Katalog lokal: pastikan varian dan jumlah yang dimakan.']};
}
const finiteBound = (n: number | null, max: number): n is number => n !== null && Number.isFinite(n) && n >= 0 && n <= max;
export function calculateDraft(d: DraftInput): MeasuredNutrition | null {
  if (!d.name.trim() || d.name.trim().length > 120 || !['g','ml','porsi'].includes(d.unit)) return null;
  const ref=readLabelNumber(d.reference), amount=readLabelNumber(d.consumed);
  const kcal=readLabelNumber(d.kcal);
  if (!finiteBound(ref,10000) || ref === 0 || !finiteBound(amount,10000) || amount === 0 || !finiteBound(kcal,20000)) return null;
  const macros=[d.p,d.c,d.f].map(x=>x.trim() ? readLabelNumber(x) : null);
  if (macros.some((n,i)=>[d.p,d.c,d.f][i]!.trim() && !finiteBound(n,100000))) return null;
  const k=amount/ref;
  const raw=[kcal,...macros].map(x=>x===null?null:x*k);
  if (!finiteBound(raw[0]??null,20000) || raw.slice(1).some(x=>x!==null&&!finiteBound(x,100000))) return null;
  return roundMeasured({kcal:raw[0]!,p:raw[1]!,c:raw[2]!,f:raw[3]!});
}
export function makeDraftEntry(d: DraftInput, opts: {id:string;createdAt:string;date:string;slot:MealSlot;confirmed:boolean;label:boolean;foodId?:string}): LogEntry {
  const n=calculateDraft(d);
  if (!opts.confirmed || !n) throw new Error('Periksa dan konfirmasi draft terlebih dahulu.');
  return {...n,id:opts.id,date:opts.date,slot:opts.slot,createdAt:opts.createdAt,foodId:opts.foodId??'draft:'+opts.id,
    name:d.name.trim(),merchant:null,amount:readLabelNumber(d.consumed)!,basis:d.unit,
    portionLabel:`${d.consumed} ${d.unit} · ${opts.label?'label diperiksa':'draft diperiksa'} · buffer 0%`,extras:{},conf:'U',isDrink:d.unit==='ml'};
}
