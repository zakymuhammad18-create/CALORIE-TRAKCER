import {z} from 'zod';

// Metadata rekaan atau hasil penelusuran otomatis tidak diterima melalui jalur ini.
// Daftar domain & berkas feed ditinjau bersama pada PR. Tanpa URL dari pengguna.
const text=z.string().trim().min(1).max(120).regex(/^[^\u0000-\u001f]+$/);
const record=z.strictObject({
 merchant:text, market:z.literal('ID'), date:z.iso.date(),
 url:z.enum(['https://chikuro.com/','https://www.mcdonalds.co.id/menu/']),
 aliases:z.array(text).max(30), menus:z.array(z.strictObject({name:text,ref:text.optional()})).min(1).max(500),
});
const key=(s:string)=>s.toLowerCase().normalize('NFKC').trim().replace(/\s+/g,' ');
export function stageMenus(input:unknown) {
 const rows=z.array(record).max(1000).parse(input);
 const seen=new Set<string>();
 let duplicates=0;
 const candidates=rows.flatMap(({menus,...source})=>menus.flatMap(menu=>{
   const identity=JSON.stringify([source.market,key(source.merchant),key(menu.name)]);
   const version=JSON.stringify([identity,source.date,source.url]);
   if(seen.has(version)){duplicates++;return []}
   seen.add(version);
   return [{...source,...menu,identity,version,status:'nutrition_incomplete' as const,nutrition:null}];
 }));
 return {candidates,duplicates};
}
