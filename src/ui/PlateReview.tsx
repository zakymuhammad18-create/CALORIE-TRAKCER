import {useRef,useState} from 'react';
import {MEAL_SLOTS,slotForHour,type LogEntry,type MealSlot} from '../data/types';
import {uid} from '../lib/date';
import {computePlate,component,rowQuantity,household,macroKeys,type ReviewRow} from '../lib/plate-review';
import {fmt,search} from '../lib/foods';
import {PLATES,componentNutrients} from '../lib/plates';
import type {LogApi} from './LogFood';
import type {readPhoto} from '../lib/vision';
type Result=Awaited<ReturnType<typeof readPhoto>>;
export function manualPlate(id:string):Result {
 const t=PLATES.find(t=>t.id===id)!;
 return {name:t.name,items:t.components.map(c=>({name:c.label,unit:'g' as const,grams:c.gDefault,source:"Estimasi resep",range:{min:c.gMin,max:c.gMax},uncertainty:c.hint,...componentNutrients(c,c.gDefault)}))};
}
export function PlateReview({api,base,label,manual,lite,done,lock}:{api:LogApi;base:Result;lite?:boolean;label:boolean;manual:boolean;done:()=>void;lock:(x:boolean)=>void}){
 const [rows,set]=useState<ReviewRow[]>(()=>base.items.map((a,i)=>({...a,amount:String(a.grams),enabled:lite?i===0:!manual||!PLATES.find(t=>t.name===base.name)?.components[i]?.defaultOff})));
 const [ingredient,find]=useState('');
 const suggestions=ingredient.trim().length<2?[]:search(api.index,ingredient,16,[],{partial:false,typo:false})
  .filter(f=>f.b!=='porsi'&&f.kcal!==null&&!f.mx).slice(0,5);
 const [multiplier,setMultiplier]=useState('1');
 function scale(n:number){setMultiplier(String(Math.round(n*100)/100));check(false)}
 const factor=Number(multiplier);
 const [recorded]=useState(()=>new Date());
 const [checked,check]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const [slot,setSlot]=useState<MealSlot>(api.slotHint??slotForHour(new Date().getHours()));
 const pending=useRef<LogEntry|null>(null),writing=useRef(false);
 const selected=rows.filter(r=>r.enabled);
 const repeated=new Set(selected.map(r=>r.name.trim().toLowerCase())).size!==selected.length;
 const result=computePlate(rows,factor);
 const total=result?.total;
 const incomplete=api.canShare&&total&&[total.p,total.c,total.f].includes(null);
 const allowed=!!total&&!incomplete&&!repeated;
 const names=['Protein','Karbo','Lemak'];
 const change=(i:number,patch:Partial<typeof rows[number]>)=>{set(old=>old.map((r,j)=>i===j?{...r,...patch}:r));check(false)};
 async function save(){
 if(!total||!allowed||!checked||writing.current)return;
 writing.current=true;setBusy(true);lock(true);
 const detail=(label?'Label diperiksa · buffer 0% · ':'Estimasi · ')+selected.map(r=>r.name.trim()+' '+fmt(rowQuantity(r)*factor,1)+' '+r.unit+' · '+fmt(component(r,factor).kcal,1)+' kkal · '+(r.source??(label?'Label':'Estimasi foto'))).join(' / ');
 const id=uid();
 pending.current??={...total,id,foodId:'plate:'+id,date:api.date,slot,name:(label&&selected[0]!.name!==base.items[0]!.name?selected[0]!.name.trim():lite?selected.map(r=>r.name.trim()).join(' + '):base.name).slice(0,180),basis:'porsi',amount:factor,portionLabel:detail,createdAt:recorded.toISOString(),isDrink:selected.every(r=>r.unit==='ml'),extras:{},merchant:null,conf:manual||label?'U':'AI'};
 try{await api.saveLog(pending.current);lock(false);done()}catch{setError(true)}finally{writing.current=false;setBusy(false)}
 }
 return <section className="card ai-result" style={{overflowWrap:'anywhere'}}>
 <small>{api.date} · {recorded.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</small>
 <h3>{label&&rows[0]?.name!==base.items[0]!.name?rows[0]?.name:lite?selected.map(r=>r.name.trim()).join(' + ')||'Periksa hasil':base.name}</h3>
 {lite&&<p role="status" className="small">MobileNet · Identifikasi sementara. Berat berasal dari porsi katalog. Centang hanya makanan yang terlihat dan dimakan. Jangan hitung menu lengkap bersama isiannya.</p>}
 <p className="small muted">{lite?'Jika jenisnya salah, hapus dan tambahkan bahan yang tepat. Mengubah nama saja tidak mengubah nilai gizi.':manual?'Komponen dari resep contoh. Sesuaikan dengan isi piringmu.':label?'Cocokkan setiap angka dengan label. Buffer 0%.':'Perkiraan dari foto. Periksa topping, minyak dan lauk yang benar-benar dimakan.'}</p>
 <fieldset disabled={busy||error} style={{padding:0,border:0,minWidth:0}}>
 <div className="row-between" style={{flexWrap:'wrap'}}><strong aria-live="polite" style={{fontSize:26}}>{total?fmt(total.kcal,1):'—'} kkal</strong>
 <div className="seg"><button aria-label="Kurangi porsi" disabled={factor<=.25} onClick={()=>scale(Math.max(.01,factor-.25))}>−</button><span style={{padding:10}}>{factor}×</span><button aria-label="Tambah porsi" disabled={factor>=10} onClick={()=>scale(Math.min(10,factor+.25))}>+</button></div></div>
 <p>{macroKeys.map((k,i)=><span key={k} style={{display:'inline-block',marginRight:12}}>{names[i]} {result&&result.missing[k]!==selected.length?fmt(result.known[k],1)+' g':'—'}{result?.missing[k]?' (belum lengkap)':''}</span>)}</p>
 <details><summary>Ubah pengali porsi</summary>
 <div className="seg" style={{flexWrap:'wrap'}}>{[.25,.5,.75,1,1.5,2].map(n=><button key={n} aria-pressed={factor===n} onClick={()=>scale(n)}>{n}×</button>)}</div>
 <label>Pengali khusus (0,01–10)<input type="number" inputMode="decimal" min=".01" max="10" step="any" value={multiplier} onChange={e=>{setMultiplier(e.target.value);check(false)}}/></label></details>
 {!result&&<p className="warn">Centang komponen yang dimakan. Periksa nama, energi, jumlah dan pengali porsi.</p>}
 {repeated&&<p role="alert">Ada nama komponen yang sama. Gabungkan jumlahnya atau bedakan nama sebelum mencatat.</p>}
 <p className="small muted">Masukkan jumlah untuk 1×. Nilai yang ditampilkan sudah mengikuti pengali porsi.</p>
 {rows.map((r,i)=>{const actual=component(r,factor);return <div key={i} style={{borderTop:'1px solid #80808040',padding:'12px 0'}}>
 <label className="check"><input type="checkbox" checked={r.enabled} onChange={e=>change(i,{enabled:e.target.checked})}/>{r.name}</label>
 {r.enabled&&<>
 <div className="row-between" style={{flexWrap:'wrap'}}><b>{result?fmt(actual.amount,1):'—'} {r.unit} · {result?fmt(actual.kcal,1):'—'} kkal</b></div>
 <p className="small">{macroKeys.map((k,j)=><span key={k} style={{marginRight:12}}>{names[j]} {result&&actual[k]!==null?fmt(actual[k],1)+' g':'—'}</span>)}</p>
 <div className="grid2">
  {label&&<>
 <label>Takaran pada label<input type="number" min="0" step="any" value={r.grams||''} onChange={e=>change(i,{grams:Number(e.target.value),source:'Label dikoreksi'})}/></label>
 <label>Satuan label<select value={r.unit} onChange={e=>change(i,{unit:e.target.value as 'g'|'ml',amount:'',count:'',size:'',measure:'',source:'Label dikoreksi'})}><option value="g">g</option><option value="ml">mL</option></select></label>
 </>}
 <label>Ukur dengan<select value={r.measure??''} onChange={e=>change(i,{measure:e.target.value,count:'1',size:''})}><option value="">{r.unit}</option>{household.map(u=><option key={u}>{u}</option>)}</select></label>
 {r.measure?<><label>Jumlah ({r.measure})<input type="number" min="0" step="any" value={r.count} onChange={e=>change(i,{count:e.target.value})}/></label>
 <label>{r.unit} per {r.measure}<input type="number" min="0" step="any" value={r.size} onChange={e=>change(i,{size:e.target.value})}/></label></>:<label>Jumlah ({r.unit})<input type="number" min="0" step="any" value={r.amount} onChange={e=>change(i,{amount:e.target.value})}/></label>}
 </div>
 <label>Nama komponen<input maxLength={120} value={r.name} onChange={e=>change(i,{name:e.target.value,source:'Koreksi pengguna'})}/></label>
 <small>{r.source??(label?'Bacaan label · perlu konfirmasi':'Estimasi foto · perlu konfirmasi')} · </small>
 {r.p!==null&&r.c!==null&&r.f!==null&&Math.abs(r.kcal-4*r.p-4*r.c-9*r.f)>Math.max(20,0.25*r.kcal)&&<p className="warn">Cek kembali makro dan takaran. Energi berbeda dari perkiraan 4–4–9. Angka pada label tetap dipertahankan.</p>}
 {r.range&&<small>{lite?'Pilihan porsi katalog':'Perkiraan awal'} {r.range.min}–{r.range.max} {r.unit}. </small>}{'uncertainty' in r&&typeof r.uncertainty==='string'&&<small>{r.uncertainty}</small>}
 <details open={!Number.isFinite(r.kcal)||undefined}><summary>Periksa nilai acuan per {r.grams} {r.unit}</summary><div className="grid2">{(['kcal','p','c','f'] as const).map((k,j)=><label key={k}>{['Energi (kkal)','Protein (g)','Karbo (g)','Lemak (g)'][j]}<input type="number" min="0" step="any" value={Number.isFinite(r[k])?r[k]!:''} onChange={e=>change(i,{source:'Koreksi pengguna',[k]:e.target.value===''?(k==='kcal'?NaN:null):Number(e.target.value)})}/></label>)}</div></details></>}
 {!label&&<button className="link" onClick={()=>{set(old=>old.filter((_,j)=>j!==i));check(false)}}>Hapus bahan</button>}
 </div>})}
 {!label&&rows.length<20&&<>
 <label>Tambah bahan dari katalog<input value={ingredient} maxLength={80} placeholder="Misalnya telur puyuh" onChange={e=>find(e.target.value)}/></label>
 {suggestions.map(f=><button key={f.id} className="btn soft block" onClick={()=>{
   if(f.b==='porsi'||f.kcal===null)return;
   const item:ReviewRow={name:f.n,grams:100,unit:f.b,kcal:f.kcal,p:f.p,c:f.c,f:f.f,enabled:true,
     amount:String(f.sg||100),source:'Katalog '+f.id+' · '+(f.conf||'periksa acuan')};
   set(old=>[...old,item]);find('');check(false);
 }}>+ {f.n} {f.m||''} · {f.kcal} kkal/100 {f.b}</button>)}
 {ingredient.trim().length>=2&&!suggestions.length&&<p role="status">Belum ada acuan per gram atau mL. Coba nama lain atau tambahkan sendiri.</p>}
 </>}
 {!label&&rows.length<20&&<button className="link" onClick={()=>{set(old=>[...old,{name:'',amount:'100',unit:'g',grams:100,kcal:NaN,p:null,c:null,f:null,enabled:true,source:'Input pengguna'}]);check(false)}}>+ Tambah bahan</button>}
 <label>Waktu makan<select value={slot} onChange={e=>{setSlot(e.target.value as MealSlot);check(false)}}>{MEAL_SLOTS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
 <label className="check"><input type="checkbox" checked={checked} onChange={e=>check(e.target.checked)}/>{label?'Angka dan satuan sesuai dengan satu kolom label. Saya sudah memeriksa jumlah yang dimakan.':'Saya sudah memeriksa isi, satuan dan jumlah yang dimakan.'}</label></fieldset>
 {incomplete&&<p role="alert">Makro belum lengkap untuk jurnal cloud. Periksa angka acuan atau gunakan jurnal perangkat.</p>}
 {error&&<p role="alert">Belum terkonfirmasi. Ulangi penyimpanan yang sama.</p>}
 <button className="btn primary block" disabled={!allowed||!checked||busy} onClick={save}>{error?'Coba lagi':'Catat ke jurnal'}</button></section>
}
