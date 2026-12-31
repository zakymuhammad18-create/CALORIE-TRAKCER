import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {PGlite}=await import(process.env.R13_PGLITE_MODULE?pathToFileURL(resolve(process.env.R13_PGLITE_MODULE)).href:new URL('../../../takaran-integration/db-validation/node_modules/@electric-sql/pglite/dist/index.js',import.meta.url));
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
test('vision RPC reserve/replay/limit',async()=>{
const db=new PGlite();
try{
await db.exec('create role anon; create role authenticated; create role service_role;');
await db.exec(readFileSync('supabase/008_vision_draft.sql','utf8'));
await db.exec('set role service_role');
for(const [i,s] of ['reserved','replay','reserved','reserved','quota'].entries()){
const r=await db.query("select public.reserve_vision_scan('aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',$1,'meal',repeat('a',64),'gemini',true,0) as result",['bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb'+(i===1?0:i)]);
assert.equal(r.rows[0].result,s)
}
}finally{await db.close()}
});
test('local 008/009 compatibility, role isolation, rollback, nutrition and promotion controls',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon; create role authenticated; create role service_role;
 create schema auth; create function auth.uid() returns uuid language sql stable as $$select current_setting('app.actor')::uuid$$;
 grant usage on schema auth to authenticated;
 create table public.food_logs(id integer primary key,user_id uuid not null,kcal numeric not null);
 insert into food_logs values(1,'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',100),(2,'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',150);
 alter table food_logs enable row level security;
 grant select,insert,update,delete on food_logs to authenticated;
 create policy own_rows on food_logs for all to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);`);
 const scripts=['008_vision','009_food_staging'].map(f=>readFileSync('supabase/'+f+'_draft.sql','utf8'));
 await db.exec('begin;'+scripts.map(s=>s.replace(/^begin;/im,'').replace(/^commit;/im,'')).join('\n')+'rollback;');
 assert.equal((await db.query("select to_regclass('public.vision_reservations') a,to_regclass('public.menu_evidence_v1') b")).rows[0].a,null);
 for(const s of scripts)await db.exec(s);
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role);
  for(const table of ['menu_evidence_v1','food_revision_v1','reviewed_counts_v1','vision_reservations'])
   await assert.rejects(db.query('select * from '+table),/permission denied/);
  await assert.rejects(db.query('select public.purge_vision_reservations()'),/permission denied/);
  await db.exec('reset role');
 }
 for(const [i,key] of ['aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'].entries()){
  await db.exec("set role authenticated; set app.actor='"+key+"';");
  assert.deepEqual((await db.query('select id from food_logs')).rows,[{id:i+1}]);
  for(const q of ['delete from food_logs','update food_logs set kcal=0'])assert.equal((await db.query(q+' where id='+(2-i)+' returning id')).rows.length,0);
  await db.exec('reset role');
 }
 const values="'test','ID','Fixture','Menu','https://example.org/','2026-12-31'";
 const insert='insert into menu_evidence_v1(identity_key,market,merchant,item_name,source_url,accessed_on) values ('+values+') on conflict do nothing';
 await db.exec('set role service_role;'+insert+';'+insert);
 await assert.rejects(db.query("update menu_evidence_v1 set status='promoted'"),/permission denied/);
 await db.exec('reset role');
 assert.equal((await db.query('select * from menu_evidence_v1')).rows.length,1);
 await assert.rejects(db.query("update menu_evidence_v1 set status='promoted'"),/check constraint/);
 await db.exec("update menu_evidence_v1 set status='promoted',usage_rights='test',evidence_id='fixture'");
 const start="insert into food_revision_v1 values('ID','test','https://example.org/','2026-12-31','food',1,";
 for(const row of ["'estimate','approved',100,'g',40,0,10,0,'test'","'official','approved',100,'g',40,null,10,0,'test'","'official','pending',100,'g',-1,0,10,0,null"])
  await assert.rejects(db.query(start+row+')'),/check constraint/);
 await db.exec(start+"'official','approved',100,'g',40,0,10,0,'fixture')");
 assert.equal(Number((await db.query("select verified_count from reviewed_counts_v1 where market='ID'")).rows[0].verified_count),1);
 assert.equal(Number((await db.query('select sum(kcal) s from food_logs')).rows[0].s),250);
 }finally{await db.close()}
});
