import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
registerHooks({resolve(specifier, context, next) {
  if (specifier.startsWith('.') && context.parentURL && !/\.(?:ts|tsx|mjs|js|json)$/.test(specifier)) {
    const url = new URL(specifier + '.ts',context.parentURL);
    if (existsSync(fileURLToPath(url))) return next(url.href,context);
  }
  return next(specifier,context);
}});
const { nutrientsFor, measuredForUnit, aggregateNutrition, formatKnown, persistedNutrient,
  completeNutrientsFor, addMeasured, roundMeasured, portionOptions, buildIndex, search, readLabelNumber, validOptionalNutrient } = await import('../src/lib/foods.ts');
const { LocalStore } = await import('../src/data/local-store.ts');
const { CloudStore } = await import('../src/data/cloud-store.ts');
const { plateTotal, findComponent } = await import('../src/lib/plates.ts');
const { default: aiEndpoint } = await import('../netlify/functions/ai-estimate.mjs');
const { default: searchEndpoint } = await import('../netlify/functions/food-search.mjs');
globalThis.fetch = async () => { throw new Error('Network prohibited in synthetic test'); };
const n = { kcal:200,p:10,c:30,f:4,b:'g' };
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
test('R12-01 F06: grams source scaled', () => assert.deepEqual(nutrientsFor(n,150),{kcal:300,p:15,c:45,f:6}));
test('R12-02 F07: mL scaling', () => assert.deepEqual(nutrientsFor({b:'ml',kcal:40,p:1,c:6,f:1},250),{kcal:100,p:2.5,c:15,f:2.5}));
test('R12-03 F05: serving mass unknown, two servings', () => assert.equal(nutrientsFor({...n,b:'porsi',kcal:120},2).kcal,240));
test('R12-04 M08/F15: source label 120/30g, consumed 45g, no uplift or macro change', () => assert.deepEqual(nutrientsFor({b:'g',kcal:400,p:10,c:60,f:12,conf:'A'},45),{kcal:180,p:4.5,c:27,f:5.4}));
test('R12-05 M11/F16: estimates unchanged; no calibrated buffer enabled', () => assert.deepEqual(nutrientsFor({...n,conf:'AI'},100),{kcal:200,p:10,c:30,f:4}));
test('R12-06 M10/F18: missing macro vs explicit zero', () => assert.deepEqual(nutrientsFor({...n,p:null,f:0},150),{kcal:300,p:null,c:45,f:0}));
test('R12-07 M10: aggregate known subtotal plus missing count', () => {
  const a=aggregateNutrition([{kcal:40,p:null,c:6,f:1},{kcal:100,p:3,c:10,f:2}]);
  assert.deepEqual(a.totals,{kcal:140,p:3,c:16,f:3});assert.deepEqual(a.missing,{p:1,c:0,f:0});assert.equal(formatKnown(a.p,a.missing.p),'3 + ?');
});
test('R12-08 F18: 0 known vs unknown even if sums are both zero', () => {
  assert.equal(formatKnown(0,1),'— (belum lengkap)');assert.equal(formatKnown(0,0),'0');
});
test('R12-09 F08: wrong dimension rejected without density', () => assert.equal(measuredForUnit(n,150,'ml'),null));
test('R12-10 F08: explicit density conversion', () => assert.equal(measuredForUnit(n,150,'ml',0.8).kcal,240));
test('R12-11 F09: food-specific serving mass; no universal conversion', () => {
  assert.equal(measuredForUnit({...n,sg:80},2,'porsi').kcal,320);
  assert.equal(measuredForUnit({...n,sg:120},2,'porsi').kcal,480);
  assert.equal(measuredForUnit(n,2,'porsi'),null);
});
test('R12-12 reject nonpositive/nonfinite amounts and unknown unit', () => {
  for(const qty of [0,-1,Infinity,NaN])assert.equal(nutrientsFor(n,qty),null);
  assert.equal(nutrientsFor({...n,b:'kg'},1),null);
});
test('R12-13 explicit null persists; strict numeric parser', () => {
  for(const x of [null,undefined,' ',false,'NaN','-1',-1,Infinity])assert.equal(persistedNutrient(x),null);
  assert.equal(persistedNutrient('0'),0);assert.equal(persistedNutrient('1.25'),1.25);
});
test('R12-14 incomplete input does not silently become complete', () => assert.equal(completeNutrientsFor({...n,p:null},100),null));
test('R12-15 adding known extras cannot fill unknown macro', () => assert.deepEqual(addMeasured({kcal:40,p:null,c:6,f:1},{kcal:45,p:0,c:0,f:5}),{kcal:85,p:null,c:6,f:6}));
test('R12-16 round snapshot null safely', () => assert.deepEqual(roundMeasured({kcal:12.345,p:null,c:0,f:2.345}),{kcal:12.3,p:null,c:0,f:2.3}));
test('R12-17 label number strict, decimal comma accepted', () => { assert.equal(readLabelNumber('1,25'),1.25);assert.equal(readLabelNumber('12g'),null);assert.equal(readLabelNumber(''),null); });
const makeStorage=()=>{const m=new Map(); return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size}}};
const entry={id:'synthetic-log-1',date:'2026-12-31',slot:'siang',foodId:'fixture',name:'Synthetic',merchant:null,amount:1,basis:'porsi',portionLabel:'1',extras:{},kcal:120,p:null,c:12,f:0,conf:'U',isDrink:false,createdAt:'2026-12-31T00:00:00Z'};
test('R12-18 M10/F18: local write/reload retains null and explicit zero', async()=>{
  const storage=makeStorage();await new LocalStore('fixture',storage).saveLog(entry);
  const [row]=await new LocalStore('fixture',storage).listLogs(entry.date,entry.date);assert.deepEqual(row,entry);
});
test('R12-19 M15 component: same local ID retry does not duplicate', async()=>{
  const store=new LocalStore('fixture',makeStorage());await store.saveLog(entry);await store.saveLog(entry);assert.equal((await store.listLogs(entry.date,entry.date)).length,1);
});
test('R12-20 M16: local historical snapshot unchanged after catalog change', async()=>{
  const store=new LocalStore('fixture',makeStorage());await store.saveLog(entry);
  const catalog={...n,kcal:900};assert.equal(nutrientsFor(catalog,100).kcal,900);
  let [old]=await store.listLogs(entry.date,entry.date);assert.equal(old.kcal,120);
  await store.editLogMetadata(old,old.date,'malam');[old]=await store.listLogs(entry.date,entry.date);assert.equal(old.kcal,120);assert.equal(old.p,null);
  await store.deleteLog(old.id);assert.equal((await store.listLogs(entry.date,entry.date)).length,0);
});
test('R12-21 M06 local water retry & undo', async()=>{
  const store=new LocalStore('fixture',makeStorage());
  const water={id:'W1',date:entry.date,ml:250,at:entry.createdAt};
  await store.addWater({...water,id:'prior',ml:1000});await store.addWater(water);await store.addWater(water);
  assert.equal((await store.listWater(entry.date,entry.date)).reduce((s,x)=>s+x.ml,0),1250);
  await assert.rejects(store.addWater({...water,ml:500}),/conflict/);
  await store.deleteWater(water.id);assert.equal((await store.listWater(entry.date,entry.date)).reduce((s,x)=>s+x.ml,0),1000);
});
test('R12-22 malformed local data never overwritten', async()=>{
  const ls=makeStorage();ls.setItem('takaran/fixture/logs','broken JSON');
  await assert.rejects(new LocalStore('fixture',ls).saveLog(entry));assert.equal(ls.getItem('takaran/fixture/logs'),'broken JSON');
});
test('R12-23 mock cloud read owner filter and null round-trip payload',async()=>{
  const calls=[];let row;
  const chain={select(){return this},eq(...v){calls.push(v);return this},gte(){return this},lte(){return this},order(){return {data:[row],error:null}},insert(v){row=v;return {data:null,error:null}}};
  const db={from(t){assert.equal(t,'food_logs');return chain}};
  const store=new CloudStore(db,'synthetic-owner');await store.saveLog(entry);
  assert.equal(row.user_id,'synthetic-owner');assert.equal(row.protein_g,null);assert.equal(row.fat_g,0);
  const [loaded]=await store.listLogs(entry.date,entry.date);assert.equal(loaded.p,null);assert.equal(loaded.f,0);assert.deepEqual(calls,[['user_id','synthetic-owner']]);
});
test('R12-24 mock legacy schema rejection: null never replaced with zero',async()=>{
  let sent;const store=new CloudStore({from(){return{insert(v){sent=v;return{error:{message:'null violates not-null constraint'}}}}}},'fixture');
  await assert.rejects(store.saveLog(entry),/not-null/);assert.equal(sent.protein_g,null);
});
test('R12-25 M09/F13 component replacement/removal without counting source total',()=>{
  const component=(id,kcal)=>({id,label:id,per100:{kcal,p:0,c:0,f:0},gDefault:100,gMin:0,gMax:300,step:10});
  const tpl={id:'synthetic',name:'Fixture',match:[],components:[component('main',200),component('side',80),component('other',120)]};
  assert.equal(plateTotal(tpl,{main:100,side:100}).kcal,280);
  assert.equal(plateTotal(tpl,{main:100,other:100}).kcal,320);
  assert.equal(plateTotal(tpl,{main:100,other:0}).kcal,200);
  assert.equal(findComponent(tpl,'unknown'),undefined);
});
test('R12-26 F09 household option data invalid filtered',()=>{
  const opts=portionOptions({b:'g',u:[{l:'bad',g:-1},{l:'centong',g:80}],sl:'sajian'});assert.equal(opts.some(o=>o.amount<0),false);assert.equal(opts[0].amount,80);
});
test('R11-01 F26 server AI endpoint returns hold without network',async()=>{
  const r=await aiEndpoint(new Request('https://example.invalid',{method:'POST',body:'{}'}));assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');
});
test('R11-02 F26 server search endpoint returns hold without network',async()=>{
  const r=await searchEndpoint(new Request('https://example.invalid',{method:'POST',body:'{}'}));assert.equal(r.status,503);
});
test('R12-27 F20 synthetic search brand matching',()=>{
  const base={...n,cat:'makanan',m:'Cafe A',v:'merchant',conf:'A',a:[],s:[],d:0,rec:0,sl:'1 sajian'};
  const idx=buildIndex([{...base,id:'a',n:'Nasi X Regular'},{...base,id:'b',m:'Cafe B',n:'Nasi X Regular'}]);
  assert.equal(search(idx,'Cafe A Nasi X Regular',5)[0].id,'a');
});

test("R12-28 invalid nonempty macros rejected; blank and zero accepted",()=>{ for(const x of ["-1","12g","NaN","Infinity"])assert.equal(validOptionalNutrient(x),false);for(const x of ["","  ","0","1,2"])assert.equal(validOptionalNutrient(x),true); });
