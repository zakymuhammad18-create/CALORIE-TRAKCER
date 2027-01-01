import {photoDraft,reconcileMeal} from '../lib/photo-draft';
import {deviceRegions} from '../lib/device-food';
import {readPhoto,type VisionResult} from '../lib/vision';
import {PlateReview,manualPlate} from './PlateReview';
import {PLATES} from '../lib/plates';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type LogEntry, MEAL_SLOTS, type MealSlot, slotForHour } from '../data/types';
import { imageToPayload } from '../lib/ai';
import { uid } from '../lib/date';
import { fmt, formatKnown, search, type Food } from '../lib/foods';
import { calculateDraft, catalogItem, emptyDraft, itemToInput, makeDraftEntry, type DraftInput, type DraftItem } from '../lib/nutrition-draft';
import type { LogApi } from './LogFood';

type Mode = 'meal' | 'label';
/** Shared review surface. Synthetic test harness may supply a candidate; shipping UI never does. */
export function DraftEditor({ candidate, label, date, slotHint, foodId, save, cloud, onPending, onDone }: {
  candidate?: DraftItem; label: boolean; date:string;slotHint?:MealSlot|null; foodId?:string;
  save:(entry:LogEntry)=>Promise<void>;cloud?:boolean;onPending?:(pending:boolean)=>void;onDone?:()=>void;
}) {
  const [draft,setDraft]=useState<DraftInput>(()=>candidate?itemToInput(candidate):emptyDraft());
  const [slot,setSlot]=useState<MealSlot>(()=>slotHint ?? slotForHour(new Date().getHours()));
  const [confirmed,setConfirmed]=useState(false);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef<LogEntry|null>(null), saving=useRef(false);
  const [locked,setLocked]=useState(false),[done,setDone]=useState(false);
  const total=calculateDraft(draft);
  const missing=cloud&&total&&[total.p,total.c,total.f].includes(null);
  function update<K extends keyof DraftInput>(k:K,value:DraftInput[K]) {
    if(locked||saving.current)return;
    setDraft(d=>({...d,[k]:value})); setConfirmed(false);setError('');
  }
  async function submit() {
    if(missing||saving.current||done||!confirmed||!total)return;
    saving.current=true;setBusy(true);setError('');
    try {
      pending.current ??=makeDraftEntry(draft,{id:uid(),createdAt:new Date().toISOString(),date,slot,confirmed,label,foodId});
      setLocked(true);onPending?.(true);
      await save(pending.current);
      setDone(true);onPending?.(false);onDone?.();
    } catch {setError('Penyimpanan belum terkonfirmasi. Coba ulang draft yang sama; jangan buat duplikat sebelum memeriksa jurnal.');}
    finally {saving.current=false;setBusy(false);}
  }
  return <form className="card ai-result" onSubmit={e=>{e.preventDefault();void submit();}}>
    <h3>{label?'Draft label gizi':'Draft makanan'}</h3>
    {candidate && <div className="muted small">
      <p>Identitas: {({exact:'cocok',likely:'mungkin cocok',unknown:'belum diketahui'})[candidate.confidence.identity]} · Porsi: {({weighed:'ditimbang',official:'resmi',converted:'konversi',estimated:'perkiraan',unknown:'belum diketahui'})[candidate.confidence.portion]} · Sumber nutrisi: {({label:'label',composition:'komposisi',recipe:'resep',ai:'estimasi AI',unknown:'belum diketahui'})[candidate.confidence.nutrients]}. Bukan probabilitas akurasi.</p>
      {candidate.range&&<p>Rentang awal: {candidate.range.min}–{candidate.range.max} {candidate.unit}. Jumlah aktual perlu diperiksa.</p>}
      {candidate.assumptions?.map((a,i)=><p key={i}>{a}</p>)}
      {candidate.clarification&&<p className="warn">{candidate.clarification}</p>}
    </div>}
    <p className="small muted">Isi nilai pada satu takaran acuan, lalu masukkan jumlah yang dimakan. Makro kosong berarti tidak diketahui. Buffer 0%.</p>
    <fieldset disabled={locked||busy||done} style={{border:0,padding:0,margin:0,minWidth:0}}>
      <div className="grid2">
        <label className="span2">Nama makanan<input required maxLength={120} value={draft.name} onChange={e=>update('name',e.target.value)}/></label>
        <label>Unit<select value={draft.unit} disabled={!!candidate} onChange={e=>{setDraft(d=>({...emptyDraft(e.target.value as DraftInput['unit']),name:d.name}));setConfirmed(false);}}><option value="porsi">Porsi</option><option value="g">Gram</option><option value="ml">mL</option></select></label>
        <label>Takaran acuan<input inputMode="decimal" value={draft.reference} onChange={e=>update('reference',e.target.value)} required/></label>
        <label>Jumlah dimakan<input inputMode="decimal" value={draft.consumed} onChange={e=>update('consumed',e.target.value)} required/></label>
        {(['kcal','p','c','f'] as const).map((k,i)=><label key={k}>{['Energi acuan (kkal)','Protein acuan (g)','Karbo acuan (g)','Lemak acuan (g)'][i]}<input inputMode="decimal" value={draft[k]} onChange={e=>update(k,e.target.value)} required={k==='kcal'}/></label>)}
        <label>Waktu makan<select value={slot} onChange={e=>{setSlot(e.target.value as MealSlot);setConfirmed(false);}}>{MEAL_SLOTS.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
      </div>
      <label className="check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{label?'Saya telah mencocokkan angka, satuan, dan nama produk dengan label.':'Saya telah memeriksa makanan, jumlah, dan angka nutrisi.'}</label>
    </fieldset>
    <p role="status">{total? <><b>{fmt(total.kcal,1)} kkal</b> · P {formatKnown(total.p??0,total.p===null?1:0)} · K {formatKnown(total.c??0,total.c===null?1:0)} · L {formatKnown(total.f??0,total.f===null?1:0)} g</>:'Lengkapi takaran dan angka yang valid.'}</p>
    {missing&&<p className="warn">Jurnal cloud memerlukan makro lengkap. Periksa label atau gunakan jurnal perangkat. Jangan mengisi nol untuk nilai yang belum diketahui.</p>}
    {error&&<p role="alert" className="err">{error}</p>}
    <button className="btn primary" disabled={!!missing||!confirmed||!total||busy||done}>{done?'Tersimpan':busy?'Menyimpan…':locked?'Ulangi penyimpanan yang sama':'Konfirmasi & catat'}</button>
  </form>;
}

export function AiPanel({api,initialText='',onLabelManual}: {api:LogApi;initialText?:string;onLabelManual:()=>void}) {
  const [mode,setMode]=useState<Mode>('meal'),[query,setQuery]=useState(initialText);
  const [selected,setSelected]=useState<Food|null>(null),[showDraft,setShowDraft]=useState(false),[version,setVersion]=useState(0);
  const [draftPending,setDraftPending]=useState(false);
  const [consent,setConsent]=useState(false),[preview,setPreview]=useState<string|null>(null),[err,setErr]=useState('');
  const [lite,setLite]=useState(false);
  const reviewRef=useRef<HTMLDivElement>(null);
  const imageRef=useRef<HTMLImageElement>(null);
  const request=useRef(0), scan=useRef<AbortController|null>(null), file=useRef<File|null>(null);
  const [reading,busyScan]=useState(false),[plate,setPlate]=useState<VisionResult|null>(null),[manual,setManual]=useState(false);
  useEffect(()=>{if(plate)reviewRef.current?.scrollIntoView({block:'start'})},[plate]);
  const picker=useRef<HTMLInputElement>(null);
  function choosePhoto(camera:boolean){
    const input=picker.current;
    if(!input||reading||draftPending)return;
    if(camera)input.setAttribute('capture','environment');
    else input.removeAttribute('capture');
    input.click();
  }
  async function recognize(){
    if(!file.current||!preview||!consent||scan.current||reading||draftPending)return;
    const ctl=new AbortController();scan.current=ctl;busyScan(true);setErr('');setPlate(null);setShowDraft(false);
    try {
      let r:VisionResult;
      let simple=false;
      if(mode==='label'){
        r=await readPhoto(file.current,mode,ctl.signal);
      }else{
        try{
          if(!('LanguageModel' in globalThis))throw Error();
          r=reconcileMeal(await readPhoto(file.current,mode,ctl.signal),api.foods);
        }catch{
          ctl.signal.throwIfAborted();
          const img=imageRef.current;
          if(!img)throw Error('Pilih ulang foto.');
          await img.decode();
          r=photoDraft(await deviceRegions(img,ctl.signal),api.foods);
          simple=true;
        }
      }
      if(!ctl.signal.aborted){
        setLite(simple);setManual(false);setPlate(r);setVersion(v=>v+1);file.current=null;
      }}
    catch(e){if(!ctl.signal.aborted)setErr(mode==='label'?'Label belum bisa dibaca. Coba foto lain atau pilih Buat produk dari label.':(e as Error).message)}
    finally{if(scan.current===ctl){busyScan(false);scan.current=null;setConsent(false)}}
  }

  useEffect(()=>()=>{request.current++;scan.current?.abort();file.current=null;},[]);
  function clearPhoto(){if(draftPending)return;scan.current?.abort();file.current=null;request.current++;setPreview(null);setConsent(false);}
  const matches=useMemo(()=>query.trim().length>=2?search(api.index,query,6,[],{partial:false,typo:false}):[],[api.index,query]);
  const item=selected?catalogItem(selected):null;
  function changeMode(v:Mode){if(draftPending)return;setPlate(null);setMode(v);setSelected(null);setShowDraft(false);clearPhoto();setErr('');}
  return <div className="ai-panel">
    <div className="card ai-input">
      <div className="seg" aria-label="Jenis draft">{(['meal','label'] as const).map(v=><button disabled={draftPending||reading} key={v} aria-pressed={v===mode} className={v===mode?'on':''} onClick={()=>changeMode(v)}>{v==='meal'?'Hidangan':'Label gizi'}</button>)}</div>
      <p className="muted small">Pilih foto makanan atau label gizi. Pratinjau dibuat di perangkat. {mode==='meal'?'Ambil foto sedikit miring dari atas. Tampilkan seluruh piring dan sendok sebagai pembanding. Berat hanya perkiraan. Konfirmasi porsi yang dimakan.':'Foto label dari depan, tanpa pantulan. Sertakan takaran saji dan seluruh kolom gizi.'}</p>
      {mode==='meal'?<p className="small">Pemindai beta · Model ringan mengenali sebagian buah, sayur, dan makanan umum. Untuk hidangan campur, periksa setiap usulan. Porsi katalog perlu disesuaikan.</p>:<p className="small">Pembacaan otomatis label memerlukan model bawaan browser. Jika belum tersedia, masukkan satu kolom label dengan buffer 0%.</p>}
      <div className="grid2"><button className="btn soft" disabled={reading||draftPending} onClick={()=>choosePhoto(true)}>Buka kamera</button>
        <button className="btn soft" disabled={reading||draftPending} onClick={()=>choosePhoto(false)}>Pilih dari galeri</button></div>
      {preview&&<div className="ai-photo"><img ref={imageRef} src={preview} alt="Referensi foto lokal" style={{objectFit:'contain'}}/></div>}
        <input hidden ref={picker} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" disabled={reading||draftPending} onChange={async e=>{
          const f=e.target.files?.[0];e.target.value='';const gen=++request.current;setPreview(null);setErr('');
          file.current=null;setConsent(false);setPlate(null);setShowDraft(false);if(!f)return;
          try{const p=await imageToPayload(f,mode==='label'?1800:1280);if(gen===request.current){file.current=new File([Uint8Array.from(atob(p.data),x=>x.charCodeAt(0))],'meal.jpg',{type:p.mime});setPreview('data:'+p.mime+';base64,'+p.data);}}
          catch{if(gen===request.current)setErr('Foto tidak dapat dibaca. Gunakan JPG, PNG atau WebP hingga 12 MB. Jika HEIC tidak didukung perangkat ini, ekspor sebagai JPG.');}
        }}/>
       {preview&&file.current&&<label className="check"><input type="checkbox" disabled={reading||draftPending} checked={consent} onChange={e=>setConsent(e.target.checked)}/>Izinkan analisis di perangkat. Foto tetap lokal. {mode==='meal'?'Jika perlu, browser mengunduh model dari Google dan jsDelivr (sekitar 7 MB). Kedua layanan dapat melihat alamat IP.':''}</label>}
      {preview&&file.current&&<button className="btn primary block" disabled={!consent||reading||draftPending} onClick={recognize}>{reading?'Membaca foto…':mode==='label'?'Baca label':'Kenali isi piring'}</button>}
      {preview&&<button className="link" disabled={draftPending} onClick={clearPhoto}>{reading?'Batalkan pemindaian':'Hapus foto referensi'}</button>}
      {reading&&<p role="status">Membaca foto… {mode==='meal'?'Unduhan pertama dapat memerlukan waktu satu menit.':''}</p>}{err&&<p role="alert" className="err">{err} {preview?'Setujui kembali untuk mengulang.':''}</p>}
      {mode==='meal'?<>
        <label>Urai menu secara manual<select value="" disabled={draftPending||reading} onChange={e=>{if(!e.target.value)return;setShowDraft(false);setLite(false);setManual(true);setPlate(manualPlate(e.target.value));setVersion(v=>v+1);setErr('')}}><option value="">Pilih menu, misalnya bubur ayam</option>{PLATES.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label>Cari satu komponen di katalog lokal<input value={query} onChange={e=>{setQuery(e.target.value);setSelected(null);setShowDraft(false);}} maxLength={120} disabled={draftPending||reading}/></label>
        {matches.map(f=><button disabled={draftPending||reading} className="btn soft block" key={f.id} onClick={()=>{setPlate(null);setSelected(f);setShowDraft(true);setVersion(v=>v+1);}}>{f.n}{f.m?' · '+f.m:''}</button>)}
        {query.trim().length>=2&&!matches.length&&<p className="muted small">Tidak ada padanan pasti. Isi komponen sendiri, tanpa menebak nutrisi.</p>}
      </>:<button disabled={draftPending||reading} className="link" onClick={()=>{clearPhoto();onLabelManual();}}>Buat produk dari label untuk dipakai lagi</button>}
      <button disabled={draftPending||reading} className="btn soft block" onClick={()=>{setPlate(null);setSelected(null);setShowDraft(true);setVersion(v=>v+1);}}>Isi draft manual</button>
    </div>
    <div ref={reviewRef}/>{plate&&<PlateReview key={version} api={api} base={plate} lite={lite} manual={manual} label={mode==='label'} lock={setDraftPending} done={()=>{clearPhoto();setPlate(null);api.notify('Isi piring tercatat')}}/>}
    {draftPending&&<p className="warn small">Periksa penyimpanan sebelum meninggalkan halaman. Jika belum terkonfirmasi, ulangi draft yang sama; jangan membuat draft baru.</p>}
    {showDraft&&<DraftEditor key={version} candidate={item??undefined} label={mode==='label'} date={api.date} slotHint={api.slotHint} save={api.saveLog} cloud={api.canShare} onPending={setDraftPending} onDone={()=>{clearPhoto();api.notify('Draft tercatat');setShowDraft(false);}}/>}
  </div>;
}
