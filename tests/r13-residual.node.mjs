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
const { LocalStore } = await import('../src/data/local-store.ts');
const { CloudStore } = await import('../src/data/cloud-store.ts');
const { WaterOperation } = await import('../src/data/water-operation.ts');
const entry = {id:'log-1',date:'2026-12-31',slot:'siang',foodId:'fixture',name:'Synthetic',merchant:null,
  amount:1,basis:'porsi',portionLabel:'1',extras:{x:2,y:3},kcal:120,p:null,c:12,f:0,conf:'U',isDrink:false,createdAt:'2026-12-31T00:00:00Z'};
const makeStorage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const water = {id:'water-1',date:entry.date,ml:250,at:entry.createdAt};
function fakeDb(owner='A') {
  const data = new Map(), writes = [];
  let uncertain = false, beforeUpdate;
  const db = {from(table) {
    assert.equal(table,'food_logs');
    const eqs = []; let update;
    const chain = {
      insert(row) { writes.push(['insert',row]);
        if (data.has(row.id)) return {error:{code:'23505',message:'duplicate'}};
        data.set(row.id,structuredClone(row));
        if (uncertain) { uncertain=false; return {error:{code:'NETWORK',message:'connection lost after commit'}}; }
        return {error:null};
      },
      eq(k,v) { eqs.push([k,v]); return this; },
      select() { return this; },
      update(patch) { writes.push(['update',patch]); update=patch; return this; },
      limit() { return this; },
      then(resolve) {
        if (beforeUpdate && update) {const fn=beforeUpdate;beforeUpdate=undefined;fn();}
        const rows=[...data.values()].filter(row=>row.user_id===owner && eqs.every(([k,v])=>row[k]===v));
        if(update) for(const row of rows)Object.assign(row,update);
        resolve({data:rows.map(row=>structuredClone(row)),error:null});
      },
    }; return chain;
  }};
  return {db,data,writes,loseNext(){uncertain=true},beforeUpdate(fn){beforeUpdate=fn}};
}
test('RES01 local exact retry with reordered JSON keys no rewrite; changed nutrition, metadata or ID payload rejected',async()=>{
  const ls=makeStorage(),s=new LocalStore('fixture',ls);await s.saveLog(entry);
  const key='takaran/fixture/logs',raw=ls.getItem(key);
  await s.saveLog({...entry,extras:{y:3,x:2}});
  for(const change of [{kcal:180},{p:0},{slot:'malam'},{date:'2026-12-30'},{createdAt:'2026-12-31T01:00:00Z'}])
    await assert.rejects(s.saveLog({...entry,...change}),/conflict/);
  assert.equal(ls.getItem(key),raw);
});
test('RES02 local explicit metadata edit idempotent, historical snapshot immutable, stale edit rejected', async()=>{
  const s=new LocalStore('fixture',makeStorage()); await s.saveLog(entry);
  await s.editLogMetadata(entry,'2026-12-30','malam');
  await s.editLogMetadata(entry,'2026-12-30','malam');
  await assert.rejects(s.editLogMetadata(entry,'2026-12-29','sarapan'),/conflict/);
  assert.deepEqual((await s.listLogs('2026-12-30','2026-12-30'))[0],{...entry,date:'2026-12-30',slot:'malam'});
  await assert.rejects(s.editLogMetadata({...entry,kcal:1},'2026-12-30','malam'),/conflict/);
});
test('RES03 cloud identical retry after acknowledged and uncertain commit; conflicting retry and another owner impossible',async()=>{
  const a=fakeDb(),s=new CloudStore(a.db,'A');
  a.loseNext(); await assert.rejects(s.saveLog(entry),/connection lost/);
  await s.saveLog(entry);await s.saveLog({...entry,extras:{y:3,x:2}});
  for(const e of [{...entry,name:'changed'},{...entry,p:0},{...entry,date:'2026-12-30'},{...entry,slot:'malam'}])
    await assert.rejects(s.saveLog(e),/conflict/);
  const b=fakeDb('B');b.data.set(entry.id,a.data.get(entry.id));
  await assert.rejects(new CloudStore(b.db,'B').saveLog(entry),/conflict/);
  assert.equal(a.data.size,1);assert.equal(a.data.get(entry.id).protein_g,null);assert.equal(a.data.get(entry.id).fat_g,0);
  assert.ok(a.writes.every(([act])=>act==='insert'));
});
test('RES04 cloud metadata CAS updates only date/slot; exact replay accepted, stale or changed snapshot rejected',async()=>{
  const a=fakeDb(),s=new CloudStore(a.db,'A');await s.saveLog(entry);
  await s.editLogMetadata(entry,'2026-12-30','malam');
  await s.editLogMetadata(entry,'2026-12-30','malam');
  await assert.rejects(s.editLogMetadata(entry,'2026-12-29','sarapan'),/conflict/);
  await assert.rejects(s.editLogMetadata({...entry,kcal:10},'2026-12-30','malam'),/conflict/);
  assert.deepEqual(a.writes.filter(([k])=>k==='update'),[['update',{log_date:'2026-12-30',slot:'malam'}]]);
  assert.equal(a.data.get(entry.id).protein_g,null);assert.equal(a.data.get(entry.id).kcal,120);
});
test('RES05 cloud concurrent metadata conflict between read and update not overwritten',async()=>{
  const a=fakeDb(),s=new CloudStore(a.db,'A');await s.saveLog(entry);
  a.beforeUpdate(()=>{a.data.get(entry.id).slot='sarapan'});
  await assert.rejects(s.editLogMetadata(entry,'2026-12-30','malam'),/conflict/);
  assert.equal(a.data.get(entry.id).slot,'sarapan');
  assert.equal(a.data.get(entry.id).log_date,entry.date);
});
test('RES06 old invalid macro does not compare equal to NULL on retry',async()=>{
  const a=fakeDb(),s=new CloudStore(a.db,'A');await s.saveLog(entry);a.data.get(entry.id).protein_g='NaN';
  await assert.rejects(s.saveLog(entry),/conflict/);assert.equal(a.data.get(entry.id).protein_g,'NaN');
});
test('RES07 water operation remains immutable after ambiguous failure, new submit refused until explicit retry',async()=>{
  let attempts=0;const seen=[]; const q=new WaterOperation(async(row)=>{seen.push(row);if(++attempts===1)throw new Error('uncertain');});
  await assert.rejects(q.submit(water),/uncertain/); assert.deepEqual(q.pending,water);
  q.pending.ml=500; await assert.rejects(q.submit({...water,id:'another'}),/pending/);
  await q.retry();assert.deepEqual(seen,[water,water]);assert.equal(q.pending,null);
  await q.submit({...water,id:'another'});assert.equal(seen.length,3);
});
test('RES08 water same-session concurrent clicks never create a second operation',async()=>{
  let finish;const seen=[];const q=new WaterOperation(row=>{seen.push(row);return new Promise(resolve=>{finish=resolve})});
  const task=q.submit(water);assert.equal(q.busy,true);
  await assert.rejects(q.submit({...water,id:'other'}),/pending/);
  await assert.rejects(q.retry(),/retry/);
  finish(); await task;assert.equal(q.pending,null);assert.equal(seen.length,1);
});
test('RES09 invalid dates and nutrient payload refused before storage',async()=>{
  const s=new LocalStore('fixture',makeStorage());
  for(const e of [{...entry,date:'2026-02-30'},{...entry,kcal:Infinity},{...entry,p:NaN},{...entry,amount:0},{...entry,extras:{x:-1}}])
    await assert.rejects(s.saveLog(e),/Invalid/);
  await assert.rejects(s.addWater({...water,date:'2026-01-40'}),/Invalid/);
});
