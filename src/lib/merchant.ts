import {normalize,type Food} from './foods';

import feed from './merchant-feed.json';
import {stageMenus} from './merchant-stage';

const menus=stageMenus(feed).candidates;
export function merchantCandidates(q:string) {
 const query=normalize(q);
 if(query.length<3||query.length>80)return [];
 return menus.filter(row=>{
   const whole=' '+query+' ';
   const alias=[row.merchant,...row.aliases].map(normalize).find(a=>whole.includes(' '+a+' '));
   const name=normalize(row.name);
   if(!alias)return query.length>=5&&name.startsWith(query);
   const terms=whole.replace(' '+alias+' ',' ').trim().split(' ');
   return terms.every(word=>name.includes(word));
 });
}

export function proxyFood(menu:typeof menus[number],foods:Food[]):Food|null{
 const base=foods.find(f=>f.id===menu.ref&&f.b==='g'&&f.kcal!=null);
 if(!menu.ref||!base)return null;
 return {id:'proxy-'+normalize(menu.merchant+' '+menu.name).replaceAll(' ','-'),m:menu.merchant,
   n:menu.name+' (estimasi)',cat:'Estimasi pembanding',conf:'E',b:'g',
   kcal:base.kcal,p:base.p,c:base.c,f:base.f,v:'merchant',rec:0,a:[],s:['snack'],d:0,
   sg:100,se:1,sl:'Acuan 100 g',ref:'Pembanding '+base.n+' per 100 g. Berat konsumsi perlu disesuaikan. Saus tambahan belum termasuk.'};
}

// Only display links to articles, never parse untrusted snippets as nutrition.
export async function findReferences(q:string,signal:AbortSignal){
 const params=new URLSearchParams({origin:'*',format:'json',action:'query',list:'search',
   srsearch:q.slice(0,80),srnamespace:'0',srlimit:'5',srprop:''});
 const response=await fetch('https://id.wikipedia.org/w/api.php?'+params,
   {signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});
 if(!response.ok)throw Error();
 const rows:unknown=(await response.json())?.query?.search;
 if(!Array.isArray(rows))throw Error();
 return rows.slice(0,5).flatMap(r=>typeof r?.title==='string'&&Number.isSafeInteger(r.pageid)&&r.pageid>0?
   [{title:String(r.title).slice(0,100),uri:'https://id.wikipedia.org/?curid='+r.pageid}]:[]);
}
