import { describe,it,expect,vi } from 'vitest';
import { calculateDraft, catalogItem, emptyDraft, itemToInput, makeDraftEntry, type DraftItem } from './nutrition-draft';
import { estimateWithAi } from './ai';
import { type Food } from './foods';
const fixture:DraftItem={name:'Produk sintetis',unit:'g',amount:30,kcal:120,p:null,c:0,f:4,confidence:{identity:'exact',portion:'official',nutrients:'label'}};
const opts={id:'stable',createdAt:'2026-12-31T00:00:00.000Z',date:'2026-12-31',slot:'siang' as const,confirmed:true,label:true};
describe('R1.3 review and deterministic draft',()=>{
 it('clear label no buffer, unknown macro distinct from zero',()=>expect(calculateDraft({...itemToInput(fixture),consumed:'45'})).toEqual({kcal:180,p:null,c:0,f:6}));
 it('native serving with no invented weight',()=>expect(calculateDraft({...itemToInput({...fixture,unit:'porsi',amount:1}),consumed:'2'})).toEqual({kcal:240,p:null,c:0,f:8}));
 it('mL dimension retained',()=>expect(makeDraftEntry(itemToInput({...fixture,unit:'ml'}),opts).basis).toBe('ml'));
 it('blank draft not valid',()=>expect(calculateDraft(emptyDraft())).toBeNull());
 it.each([{consumed:'0'},{reference:'0'},{kcal:''},{p:'Infinity'},{c:'-1'},{f:'x'},{consumed:'1e10'},{name:' '},{consumed:'10001'},{kcal:'20001'},{reference:'1',consumed:'200'}])('invalid %j rejected',patch=>expect(calculateDraft({...itemToInput(fixture),...patch})).toBeNull());
 it('decimal comma from manual label',()=>expect(calculateDraft({...itemToInput(fixture),consumed:'45,5'})?.kcal).toBe(182));
 it('requires review before diary commit',()=>expect(()=>makeDraftEntry(itemToInput(fixture),{...opts,confirmed:false})).toThrow());
 it('stable exact snapshot, private draft id, no extras or uplift',()=>{const d={...itemToInput(fixture),consumed:'45'}; const e=makeDraftEntry(d,opts);expect(makeDraftEntry(d,opts)).toEqual(e);expect(e).toMatchObject({kcal:180,p:null,c:0,f:6,id:'stable',foodId:'draft:stable',extras:{},conf:'U'});});
 it('catalog source does not invent missing energy or portion',()=>{const f={n:'item',b:'g',kcal:100,p:null,c:0,f:1,conf:'A'} as Food;expect(catalogItem(f)).toMatchObject({amount:100,p:null,c:0,confidence:{portion:'unknown'}});expect(catalogItem({...f,kcal:null})).toBeNull();});
 it('live client is unconditionally held without fetch',async()=>{const spy=vi.spyOn(globalThis,'fetch');try{await expect(estimateWithAi({text:'fixture'})).rejects.toThrow('ditahan');expect(spy).not.toHaveBeenCalled();}finally{spy.mockRestore();}});
});
