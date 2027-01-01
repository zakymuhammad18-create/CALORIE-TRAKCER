import {useMemo,useState} from 'react';
import {normalize,type Food} from '../lib/foods';
type Product=[number,string,string,string,number,number,number,number];
let pending:Promise<Product[]>|undefined;
async function load():Promise<Product[]>{
 const m=await (await fetch('/catalog/index.json')).json();
 if(m.count!==100000||m.files.length!==14)throw Error();
 const parts=await Promise.all(m.files.map(async (f:{name:string;count:number;sha256:string})=>{
  if(!/^usda-\d\d\.json\.bin$/.test(f.name))throw Error();
  const r=await fetch('/catalog/'+f.name);
  if(!r.ok||!r.body)throw Error();
  const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  if(digest!==f.sha256)throw Error();
  const rows=JSON.parse(new TextDecoder().decode(bytes));
  if(rows.length!==f.count)throw Error();
  return rows as Product[];
 }));
 const all:Product[]=parts.flat();if(all.length!==m.count)throw Error();return all;
}
export function GlobalFoods({pick,initialQuery = ''}:{pick:(f:Food)=>void;initialQuery?:string}){
 const [rows,setRows]=useState<Product[]>([]),[query,setQ]=useState(initialQuery),[status,show]=useState('');
 const found=useMemo(()=>{
 const q=normalize(query);if(q.length<2)return [];
 const terms=q.split(' '),matches:Product[]=[];
 for(const row of rows){const label=(row[1]+' '+row[2]+' '+row[3]).toLowerCase();if(terms.every(t=>label.includes(t)))matches.push(row);if(matches.length===40)break}
 return matches;
 },[query,rows]);
 return <section className="card"><h3>Produk kemasan AS</h3><p className="small muted">USDA FoodData Central · 29 Oktober 2026 · per 100 g. Cocokkan kode dan varian dengan kemasan. Formula Indonesia dapat berbeda.</p>
 {!rows.length?<button className="btn soft block" disabled={status==='Memuat…'} onClick={async()=>{show('Memuat…');try{pending??=load();setRows(await pending);show('')}catch{pending=undefined;show('Data belum tersedia. Coba lagi saat terhubung atau gunakan katalog utama.')}}}>Buka 100.000 produk · 3,3 MB</button>:<label>Cari merek, nama atau barcode<input value={query} onChange={e=>setQ(e.target.value)} placeholder="mis. cinnamon almonds"/></label>}
 {status&&<p role="status">{status}</p>}{rows.length>0&&query.trim().length>1&&!found.length&&<p>Tidak ada kecocokan.</p>}
 {found.map(([id,code,m,n,kcal,p,c,f])=><div key={code} style={{borderBottom:'1px solid #80808044',padding:'12px 0'}}><button className="link" style={{textAlign:'left'}} onClick={()=>pick({id:'gtin:'+code,n,m,kcal,p,c,f,b:'g',conf:'A',cat:'USDA · produk AS',src:'usda',a:[code],v:'kemasan',s:[],rec:0,d:0,sl:'100 g',sg:100,labelVerified:true,ref:'FDC '+id})}>{n} · {m}</button><div className="muted small">{code} · {kcal} kkal / 100 g · <a target="_blank" rel="noreferrer" href={'https://fdc.nal.usda.gov/food-details/'+id+'/nutrients'}>FDC {id}</a></div></div>)}</section>
}
