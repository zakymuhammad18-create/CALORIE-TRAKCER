import {normalize,type Food} from './foods';
import {parse,type VisionResult} from './vision';

export function reconcileMeal(result:VisionResult,foods:Food[]):VisionResult {
  return {...result,items:result.items.map(row=>{
    const name=normalize(row.name);
    const matches=foods.filter(f=>f.b===row.unit&&!f.custom&&!f.m&&!f.mx&&
      f.kcal!==null&&['A','B'].includes(f.conf??'')&&normalize(f.n)===name);
    const food=matches[0];
    if(!name||matches.length!==1||!food)return {...row,source:'Estimasi AI tanpa padanan pasti'};
    const amount=(n:number|null)=>n===null?null:n*row.grams/100;
    return {...row,kcal:amount(food.kcal)!,p:amount(food.p),c:amount(food.c),f:amount(food.f),
      source:'Katalog '+food.id+' · '+(food.conf==='A'?'referensi':'resep')};
  })};
}
const messages:Record<number,string>={
  400:'Permintaan tidak valid. Pilih ulang foto.',401:'Masuk kembali untuk memindai.',
  403:'Akses pemindaian ditolak.',404:'Layanan pemindaian belum tersedia.',
  409:'Permintaan sudah diterima atau penyedia berubah. Periksa ulang sebelum mencoba lagi.',413:'Foto terlalu besar. Potong foto dahulu.',415:'Format foto tidak didukung.',
  422:'Foto tidak terbaca. Coba foto lain.',429:'Batas pemindaian tercapai. Coba lagi nanti.',
  503:'Analisis cloud belum tersedia. Coba mode perangkat atau isi manual.',
  504:'Waktu pemindaian habis. Coba lagi.'
};
export type VisionProvider='gemini'|'openai';
export async function availableVision(signal:AbortSignal):Promise<VisionProvider|null>{
  try {
    const r=await fetch('/.netlify/functions/ai-estimate',{signal,cache:'no-store',credentials:'omit',redirect:'error'});
    if(!r.ok)return null;
    const {provider}=await r.json();
    return provider==='gemini'||provider==='openai'?provider:null;
  }catch{return null}
}
export async function readCloud(provider:VisionProvider|null,image:string,mode:'meal'|'label',consent:boolean,token:string|undefined,signal:AbortSignal):Promise<VisionResult>{
  if(!provider||!consent||!token)throw Error('Login dan persetujuan cloud diperlukan.');
  if(!image.startsWith('/9j/')||image.length>2666668)throw Error(messages[413]);
  const ctl=new AbortController();
  signal.throwIfAborted();
  const cancel=()=>ctl.abort();
  signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(cancel,35000);
  try {
    const res=await fetch('/.netlify/functions/ai-estimate',{
      method:'POST',redirect:'error',cache:'no-store',credentials:'omit',signal:ctl.signal,
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify({provider,operation:crypto.randomUUID(),mode,consent:'vision-v1',image})
    }).catch(()=>{throw Error(ctl.signal.aborted?messages[504]:'Koneksi gagal. Periksa internet dan coba lagi.')});
    if(!res.ok)throw Error(messages[res.status]??'Layanan gagal memproses gambar. Coba lagi nanti.');
    try{return parse(await res.text(),mode)}
    catch{throw Error(messages[422])}
  }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
}
