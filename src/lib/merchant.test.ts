import {it,expect,vi} from 'vitest';
import {merchantCandidates,proxyFood,findReferences} from './merchant';
import type {Food} from './foods';
it('keeps local merchant identity separate from proxy nutrition',()=>{
 const menu=merchantCandidates('Chikuro medium');
 expect(menu.map(m=>m.name)).toEqual(['Chiro Medium (18 cm)']);
 expect(merchantCandidates('cikuro')).toEqual(merchantCandidates('Chikuro'));
 expect(merchantCandidates('warung yang tidak terdaftar')).toEqual([]);
 expect(proxyFood(menu[0]!,[])).toBeNull();
 const proxy=proxyFood(menu[0]!,[{id:'hOZv_qHNa',n:'Katsu',kcal:270,p:null,b:'g'} as Food]);
 expect(proxy).toMatchObject({p:null,conf:'E',sg:100,se:1});
});
it('builds only numeric links and rejects malformed results',async()=>{
 const signal=new AbortController().signal;
 vi.stubGlobal('fetch',vi.fn().mockResolvedValueOnce(Response.json({query:{search:[{pageid:8,title:'ayam'},{pageid:'javascript:evil',title:'x'}]}})).mockResolvedValueOnce(Response.json({error:true})));
 try{
 expect(await findReferences('ayam',signal)).toEqual([{title:'ayam',uri:'https://id.wikipedia.org/?curid=8'}]);
 await expect(findReferences('ayam',signal)).rejects.toThrow();
 }finally{vi.unstubAllGlobals()}
});
import {stageMenus} from './merchant-stage';
import feed from './merchant-feed.json';
it('uses reviewed data across merchants and never guesses unknown variants',()=>{
 expect(merchantCandidates('Mekdi hotcakes')).toHaveLength(2);
 expect(merchantCandidates('McDonald’s big mac')).toHaveLength(2);
 expect(merchantCandidates('chikuro xyz')).toEqual([]);
 expect(merchantCandidates('chiro medium')).toHaveLength(1);
 expect(merchantCandidates('Chikuro').every(m=>m.nutrition===null)).toBe(true);
});
it('stages idempotently and rejects injected links or nutrient fields',()=>{
 const batch=stageMenus(feed);
 expect(stageMenus([...feed,...feed])).toEqual({...batch,duplicates:batch.candidates.length});
 expect(()=>stageMenus([{...feed[0],url:'javascript:alert()'}])).toThrow();
 expect(()=>stageMenus([{...feed[0],menus:[{name:'ayam',kcal:123}]}])).toThrow();
});
