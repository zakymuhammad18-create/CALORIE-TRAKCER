import {normalize,type Food} from './foods';
import type {VisionItem,VisionResult} from './vision';

// Explicit comparators only. Never assign a restaurant item or a specific brand from a photograph.
const reference:Record<string,string>={
  Pisang:'core-pisang','Apel':'core-apel', Jeruk:'core-jeruk', Nanas:'nhNQIFsEH',
  Stroberi:'nXHE6ScRW', Nangka:'Wnqcx-fgx', Mentimun:'CUzE8KORL', Kol:'Vonn_5j1c',
  'Kembang kol':'nRWJ_CoAn', 'Kentang tumbuk':'gD-hejQdB', Brokoli:'hZp1cNpAd',
  Jagung:'core-jagung-rebus', Pizza:'_AAxIOY3-', Espresso:'gfiw4BvSO',
  Pretzel:'uN9dZKIvN', Guacamole:'gj_ImG3Wz', 'Saus cokelat':'goGWHNqV3',
};
export type Detection={label:string;score:number};
export function photoDraft(detections:Detection[],foods:Food[]):VisionResult{
  const items:VisionItem[]=[];
  const seen=new Set<string>();
  for(const {label,score} of detections){
    if(!label||!Number.isFinite(score)||score<.25||score>1||seen.has(label))continue;
    seen.add(label);
    const food=foods.find(f=>f.id===reference[label]&&!f.m&&!f.custom&&!f.mx&&
      (f.conf==='A'||f.conf==='B')&&f.kcal!==null&&f.b!=='porsi'&&f.sg&&f.sg>0);
    if(!food || food.b==='porsi'||!food.sg||food.kcal===null){
      // Incomplete energy stays invalid until the user supplies a reference.
      items.push({name:label,grams:100,unit:'g',kcal:NaN,p:null,c:null,f:null,
        source:'Belum ada acuan gizi',uncertainty:'Isi dari label per 100 g atau cari padanan lain. Berat awal hanya acuan.'});
      continue;
    }
    const grams=food.sg;
    const options=[grams,...(food.u??[]).map(u=>u.g).filter(g=>g>0&&Number.isFinite(g))];
    const min=Math.min(...options),max=Math.max(...options);
    const amount=(n:number|null)=>n===null?null:n*grams/100;
    items.push({name:label,unit:food.b,grams,kcal:amount(food.kcal)!,p:amount(food.p),c:amount(food.c),f:amount(food.f),
      source:'Acuan '+food.n+' · '+food.id,
      uncertainty:'Skor model '+score.toFixed(2)+' (bukan akurasi). Porsi katalog: '+(food.sl||grams+' '+food.b)+'. Periksa jenis dan jumlah sebenarnya.',
      ...(min<max?{range:{min,max}}:{})});
  }
  if(!items.length)throw Error('Belum mengenali makanan dengan cukup yakin. Dekatkan kamera ke satu makanan atau cari nama hidangan.');
  return {name:items[0]!.name,items};
}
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
