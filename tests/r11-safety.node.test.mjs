import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

// Node 24 source-only runner; no package install, no production and no inference.
registerHooks({resolve(spec, ctx, next) {
  try {return next(spec,ctx);}
  catch (e) {if (spec.startsWith('.') && !/\.[mtsj]+$/.test(spec) && e.code === 'ERR_MODULE_NOT_FOUND') return next(spec+'.ts',ctx); throw e;}
}});
const { DEFAULT_PROFILE, computePlan, bmr, FASTING_PRESETS,DEFAULT_FASTING } = await import('../src/lib/metabolic.ts');
const { startFast, endFast, dailyWindow, fastStatus, streak } = await import('../src/lib/fasting.ts');
const { recommend, slotBudgets } = await import('../src/lib/recommend.ts');
const { listCommunityFoods, searchCommunity, shareFood, rowToFood } = await import('../src/data/community.ts');
const { localData, migrateToCloud } = await import('../src/data/migrate.ts');
const { validPublicConfig } = await import('../src/data/supabase-config.ts');
const { authorized } = await import('../netlify/lib/http.mjs');

const profile = DEFAULT_PROFILE;
const plan = computePlan(profile);
const env = {SUPABASE_URL:'https://synthetic-test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_SYNTHETIC_ONLY'};
const req = new Request('https://example.test',{headers:{authorization:'Bearer fixture-token'}});
let calls=0;
globalThis.fetch=async()=>{calls++; throw Error('Unmocked network rejected');};

test('S01 pure formula preserved (M02 component)',()=>assert.equal(bmr(profile),1642.5));
test('S02 all profile states yield neutral tracking (M03 component)',()=>{
  for(const extra of [{},{ageYears:16},{ageYears:NaN},{goal:'diet',dietLevel:'ekstrem',customKcal:1},{goal:'bulking',bulkLevel:'agresif',waterTargetMl:999999},{sex:'unknown'},{clinicalRestricted:true}]){
    const p={...profile,...extra}; const before={...p}; const x=computePlan(p);
    assert.equal(x.trackingOnly,true);
    assert.equal(x.custom,false);
    assert.equal(x.weeksToTarget,null);
    for(const k of ['targetKcal','deltaKcal','proteinG','carbG','fatG','waterMl','tdee','bmr'])assert.equal(x[k],0);
    assert.deepEqual(p,before);
  }
});
test('S03 no fasting timer, presets, stage or goal (M22 component)',()=>{
  const s={...DEFAULT_FASTING,enabled:true};
  assert.deepEqual(FASTING_PRESETS,[]);
  assert.equal(startFast(s).enabled,false);
  assert.equal(startFast(s).current,null);
  assert.equal(fastStatus(s).phase,'off');
  assert.equal(dailyWindow(s),null);
  assert.equal(streak(s),0);
});
test('S04 explicit fasting stop preserves history',()=>{
  const old={start:'2026-01-01T00:00:00Z',end:'2026-01-01T01:00:00Z',targetHours:1};
  const current={start:'2026-01-02T00:00:00Z',end:null,targetHours:1};
  const s={...DEFAULT_FASTING,enabled:true,current,history:[old]};
  const ended=endFast(s,new Date('2026-01-02T00:30:00Z'));
  assert.equal(ended.enabled,false);assert.equal(ended.current,null);
  assert.deepEqual(ended.history,[{...current,end:'2026-01-02T00:30:00.000Z'},old]);
  assert.equal(s.current,current);
});
test('S05 forged plan cannot unlock recommendations (M21 component)',()=>{
  const forged={...plan,trackingOnly:false,targetKcal:3000};
  assert.deepEqual(recommend({profile,foods:[],plan:forged,todayLogs:[],recentFoodIds:[],now:new Date(),seed:'fixture'}),[]);
  assert.ok(Object.values(slotBudgets(forged,[],12)).every(s=>s.budget===0));
});
test('S06 no legacy ownership enumeration or writes (M25 partial)',async()=>{
  const storage=new Proxy({}, {get(){throw Error('No local storage access allowed');}});
  assert.deepEqual(await localData(storage),[]);
  const destination=new Proxy({}, {get(){throw Error('No destination access allowed');}});
  await assert.rejects(migrateToCloud(destination,[{id:'synthetic'}]),/verifikasi kepemilikan/);
});
test('S07 no unmoderated catalog reads/writes (F22/F23 partial)',async()=>{
  assert.deepEqual(await listCommunityFoods(),[]);assert.deepEqual(await searchCommunity('fixture'),[]);
  const f=rowToFood({id:'fixture',source:'off',data:{n:'food',kcal:100,conf:'A',core:1,custom:1}});
  assert.equal(f.conf,'U');assert.equal(f.core,undefined);assert.equal(f.custom,undefined);
  await assert.rejects(shareFood(f,'off'),/moderasi/);
  assert.equal(calls,0);
});
test('S08 client config refuses absence, bad host, production, secret key',()=>{
  assert.equal(validPublicConfig(),null);assert.equal(validPublicConfig('https://attacker.test',env.SUPABASE_PUBLISHABLE_KEY),null);
  assert.equal(validPublicConfig('https://ivzqasncpbtyylvesweu.supabase.co',env.SUPABASE_PUBLISHABLE_KEY),null);
  assert.equal(validPublicConfig(env.SUPABASE_URL,'sb_secret_SYNTHETIC'),null);
  assert.equal(validPublicConfig(env.SUPABASE_URL,'x.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.z'),null);
  assert.equal(validPublicConfig(env.SUPABASE_URL,env.SUPABASE_PUBLISHABLE_KEY)?.url,env.SUPABASE_URL);
});
test('S09 server auth rejects missing env, prod, invalid token or key without network',async()=>{
  assert.equal(await authorized(req,{}),false);
  assert.equal(await authorized(req,{...env,SUPABASE_URL:'https://ivzqasncpbtyylvesweu.supabase.co'}),false);
  assert.equal(await authorized(req,{...env,SUPABASE_PUBLISHABLE_KEY:'sb_secret_SYNTHETIC'}),false);
  assert.equal(await authorized(new Request('https://example.test'),env),false);
  assert.equal(calls,0);
});
test('S10 server auth verifies remote identity via offline mock; redirects disabled',async()=>{
  let mocked=0;
  globalThis.fetch=async (url,opts)=>{mocked++;assert.equal(url,env.SUPABASE_URL+'/auth/v1/user');assert.equal(opts.redirect,'error');assert.equal(opts.cache,'no-store');assert.equal(opts.headers.authorization,'Bearer fixture-token');return Response.json({id:'fixture-user'});};
  assert.equal(await authorized(req,env),true);
  assert.equal(mocked,1);
  globalThis.fetch=async()=>Response.json({});
  assert.equal(await authorized(req,env),false);
  globalThis.fetch=async()=>{throw Error('synthetic failure');};
  assert.equal(await authorized(req,env),false);
});
