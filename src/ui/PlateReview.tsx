import {useRef,useState} from 'react';
import {MEAL_SLOTS,slotForHour,type LogEntry,type MealSlot} from '../data/types';
import {uid} from '../lib/date';
import {fmt,roundMeasured} from '../lib/foods';
import {PLATES,componentNutrients} from '../lib/plates';
import type {LogApi} from './LogFood';
import type {readPhoto} from '../lib/vision';
type Result=Awaited<ReturnType<typeof readPhoto>>;
export function manualPlate(id:string):Result {
 const t=PLATES.find(t=>t.id===id)!;
 return {name:t.name,items:t.components.map(c=>({name:c.label,unit:'g' as const,grams:c.gDefault,...componentNutrients(c,c.gDefault)}))};
}
export function PlateReview({api,base,label,manual,done,lock}:{api:LogApi;base:Result;label:boolean;manual:boolean;done:()=>void;lock:(x:boolean)=>void}){
 const [rows,set]=useState(()=>base.items.map((a,i)=>({...a,amount:String(a.grams),enabled:!manual||!PLATES.find(t=>t.name===base.name)?.components[i]?.defaultOff})));
 const [factor,scale]=useState(1),[checked,check]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const [slot,setSlot]=useState<MealSlot>(api.slotHint??slotForHour(new Date().getHours()));
 const pending=useRef<LogEntry|null>(null),writing=useRef(false);
 const selected=rows.filter(r=>r.enabled);
 function sum(k:'kcal'|'p'|'c'|'f'){return selected.reduce((s,r)=>s+(r[k]??0)*Number(r.amount)/r.grams*factor,0)}
 const macro=(k:'p'|'c'|'f')=>selected.some(r=>r[k]===null)?null:sum(k);
 const total=roundMeasured({kcal:sum('kcal'),p:macro('p'),c:macro('c'),f:macro('f')});
 const incomplete=api.canShare&&[total.p,total.c,total.f].includes(null);
 const allowed=!incomplete&&selected.length>0&&selected.every(r=>Number(r.amount)>0&&Number(r.amount)*factor<=10000&&r.name.trim()&&[r.kcal,r.p,r.c,r.f].every(v=>v===null||(Number.isFinite(v)&&v>=0&&v<=20000)))&&total.kcal<=20000;
 const change=(i:number,patch:Partial<typeof rows[number]>)=>{set(old=>old.map((r,j)=>i===j?{...r,...patch}:r));check(false)};
 async function save(){
 if(!allowed||!checked||writing.current)return;
 writing.current=true;setBusy(true);lock(true);
 const detail=selected.map(r=>r.name.trim()+' '+fmt(Number(r.amount)*factor,1)+' '+r.unit+' · '+fmt(r.kcal*Number(r.amount)/r.grams*factor,1)+' kkal').join(' / ');
 const id=uid();
 pending.current??={...total,id,foodId:'plate:'+id,date:api.date,slot,name:base.name.slice(0,180),basis:'porsi',amount:factor,portionLabel:detail,createdAt:new Date().toISOString(),isDrink:selected.every(r=>r.unit==='ml'),extras:{},merchant:null,conf:manual||label?'U':'AI'};
 try{await api.saveLog(pending.current);lock(false);done()}catch{setError(true)}finally{writing.current=false;setBusy(false)}
 }
 return <section className="card ai-result"><h3>{base.name}</h3>
 <p className="small muted">{manual?'Komponen dari resep contoh. Sesuaikan dengan isi piringmu.':label?'Cocokkan setiap angka dengan label. Buffer 0%.':'Perkiraan dari foto. Periksa topping, minyak dan lauk yang benar-benar dimakan.'}</p>
 <fieldset disabled={busy||error} style={{padding:0,border:0,minWidth:0}}>
 <div className="row-between"><strong style={{fontSize:24}}>{allowed?fmt(total.kcal,1):'—'} kkal</strong>
 <div className="seg"><button aria-label="Kurangi porsi" disabled={factor<=.25} onClick={()=>{scale(factor-.25);check(false)}}>−</button><span style={{padding:10}}>{factor}×</span><button aria-label="Tambah porsi" disabled={factor>=10} onClick={()=>{scale(factor+.25);check(false)}}>+</button></div></div>
 <p>{(['p','c','f'] as const).map((k,i)=><span key={k} style={{marginRight:12}}>{['Protein','Karbo','Lemak'][i]} {total[k]===null?'—':fmt(total[k]!,1)+' g'}</span>)}</p>
 {rows.map((r,i)=><div key={i} style={{borderTop:'1px solid #80808040',padding:'12px 0'}}>
 <label className="check"><input type="checkbox" checked={r.enabled} onChange={e=>change(i,{enabled:e.target.checked})}/>{r.name}</label>
 {r.enabled&&<><div className="row-between"><label>Jumlah ({r.unit})<input style={{width:100}} type="number" min="0" step="any" value={r.amount} onChange={e=>change(i,{amount:e.target.value})}/></label><b>{fmt(r.kcal*Number(r.amount)/r.grams*factor,1)} kkal</b></div>
 {r.range&&<small>Perkiraan awal {r.range.min}–{r.range.max} {r.unit}. </small>}{'uncertainty' in r&&typeof r.uncertainty==='string'&&<small>{r.uncertainty}</small>}
 <details><summary>Periksa nilai acuan per {r.grams} {r.unit}</summary><div className="grid2">{(['kcal','p','c','f'] as const).map((k,j)=><label key={k}>{['Energi (kkal)','Protein (g)','Karbo (g)','Lemak (g)'][j]}<input type="number" min="0" step="any" value={r[k]??''} onChange={e=>change(i,{[k]:e.target.value===''?(k==='kcal'?NaN:null):Number(e.target.value)})}/></label>)}</div></details></>}
 </div>)}
 <label>Waktu makan<select value={slot} onChange={e=>{setSlot(e.target.value as MealSlot);check(false)}}>{MEAL_SLOTS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
 <label className="check"><input type="checkbox" checked={checked} onChange={e=>check(e.target.checked)}/>Saya sudah memeriksa isi, satuan dan jumlah yang dimakan.</label></fieldset>
 {incomplete&&<p role="alert">Makro belum lengkap untuk jurnal cloud. Periksa angka acuan atau gunakan jurnal perangkat.</p>}
 {error&&<p role="alert">Belum terkonfirmasi. Ulangi penyimpanan yang sama.</p>}
 <button className="btn primary block" disabled={!allowed||!checked||busy} onClick={save}>{error?'Coba lagi':'Catat ke jurnal'}</button></section>
}
