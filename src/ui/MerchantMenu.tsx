import {merchantCandidates,proxyFood} from '../lib/merchant';
import type {Food} from '../lib/foods';

export function MerchantMenu({q,foods,pick,edit}:{q:string;foods:Food[];pick:(f:Food)=>void;edit:(name:string)=>void}){
 const candidates=merchantCandidates(q);
 if(!candidates.length)return null;
 return <section className="card" aria-label="Menu merchant">
  <h3>Maksudmu {candidates[0]!.merchant}?</h3>
  <p className="small">Informasi gizi resmi belum terverifikasi. Pilih pembanding dan sesuaikan gram yang dimakan, atau isi dari label.</p>
  {candidates.map(menu=>{
   const item=proxyFood(menu,foods);
   return <div key={menu.version} style={{padding:'10px 0',borderTop:'1px solid #80808044'}}>
    <b>{menu.name}</b>
    <p className="small"><a href={menu.url} rel="noreferrer" target="_blank">Menu {menu.merchant}</a> · {menu.date}</p>
    {item&&<><p className="small muted">{item.ref}</p><button className="btn soft sm" onClick={()=>pick(item)}>Estimasi · {item.kcal} kkal/100 g</button> </>}
    <button className="link" onClick={()=>edit(menu.merchant+' '+menu.name)}>Isi dari label</button>
   </div>
  })}
 </section>
}
