import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scan} from '../netlify/lib/cloud.mjs';
import {readFileSync} from 'node:fs';
const photo='/9j/4AAQSkZJRgABAQAAAQABAAD/4QAPRXhpZgAAUFJJVkFURf/bAEMACAYGBwYFCAcHBwkJCAoMFA0MCwsMGRITDxQdGh8eHRocHCAkLicgIiwjHBwoNyksMDE0NDQfJzk9ODI8LjM0Mv/bAEMBCQkJDAsMGA0NGDIhHCEyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMv/AABEIABgAGAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/APn+iiigAooooAKKKKACiiigD//Z';
import {randomUUID} from 'node:crypto';
const draft={name:'Label',items:[{name:'Uji',grams:30,unit:'g',kcal:105,p:null,c:10,f:0}]};
const request=(provider="gemini")=>new Request('https://example.org',{method:'POST',headers:{authorization:'Bearer fake','content-type':'application/json'},body:JSON.stringify({provider,mode:'label',image:photo,operation:randomUUID(),consent:'vision-v1'})});
for(const provider of ['openai','gemini'])for(const state of ['reserved','quota','replay','auth','empty']){
 test(provider+' '+state,async()=>{
 let calls=0;
 const env={SUPABASE_PUBLISHABLE_KEY:'dummy',VISION_PROVIDER:provider,VISION_MODEL:'test',VISION_APPROVED:provider+'/test/no-billing/v1',VISION_EXPIRY:new Date(Date.now()+3600000).toISOString(),SUPABASE_URL:'https://test.supabase.co',VISION_RPC_KEY:'dummy',GEMINI_API_KEY:'dummy',OPENAI_API_KEY:'dummy'};
 const r=await scan(request(provider),env,async url=>{
 calls++;
 if(url.includes('/auth/'))return Response.json({id:randomUUID()},{status:state==='auth'?401:200});
 if(url.includes('/rpc/'))return Response.json(state==='empty'?'reserved':state);
 const text=JSON.stringify(state==='empty'?{name:'-',items:[]}:draft);
 return Response.json(provider==='gemini'?{candidates:[{content:{parts:[{text}]}}]}:{output:[{type:'message',content:[{text}]}]});
 });
 assert.equal(calls,['reserved','empty'].includes(state)?3:state==='auth'?1:2);
 assert.equal(r.status,{empty:422,reserved:200,auth:401,quota:429,replay:409}[state]);
 if(state==='reserved')assert.deepEqual(await r.json(),draft);
 });
}
import {cleanPhoto} from '../netlify/lib/photo.mjs';
test('strip EXIF and reject fake JPEG',()=>{
 const b=Buffer.from(photo,'base64');
 assert.ok(b.includes('PRIVATE'));
 assert.equal(cleanPhoto(b).includes('PRIVATE'),false);
 assert.equal(cleanPhoto(Buffer.from('ffd8ff'+'00'.repeat(120)+'ffd9','hex')),null);
});
import {reason} from '../netlify/lib/cloud.mjs';
test('status alone does not establish key, billing or quota failure',()=>{
 for(const [n,status] of [[400,'input'],[401,'authentication'],[403,'forbidden'],[404,'resource'],[429,'rate_limit'],[500,'upstream'],[503,'upstream']])assert.equal(reason(n),status);
 assert.equal(reason(403,{error:{details:[{reason:'BILLING_DISABLED'}]}}),'billing_or_credit');
 assert.equal(reason(400,{error:{details:[{reason:'API_KEY_INVALID'}]}}),'invalid_key');
});
test('expired and unbounded permissions cannot upload', async()=>{
 for(const expiry of ['invalid','2099-01-01','2001-01-01']){
 const r=await scan(request(),{SUPABASE_PUBLISHABLE_KEY:'dummy',VISION_PROVIDER:'gemini',VISION_MODEL:'test',VISION_APPROVED:'gemini/test/no-billing/v1',VISION_EXPIRY:expiry,SUPABASE_URL:'https://test.supabase.co',VISION_RPC_KEY:'dummy',GEMINI_API_KEY:'dummy'},()=>assert.fail());
 assert.equal(r.status,503);
 }
});
import {adapter} from '../netlify/lib/cloud.mjs';
test('wire schema and selected model for each adapter',()=>{
 const [, , body]=adapter('openai','dummy','model-x',photo,'meal');
 assert.equal(body.model,'model-x');
 assert.equal(body.store,false);
 const [url,,g]=adapter('gemini','dummy','model-x',photo,'label');
 assert.ok(url.endsWith('/model-x:generateContent'));
 assert.doesNotMatch(JSON.stringify(g.generationConfig.responseJsonSchema),/pattern|exclusiveMinimum/);
});

test('disclose only approved provider, prevent switching after consent',async()=>{
 const env={SUPABASE_PUBLISHABLE_KEY:'dummy',VISION_PROVIDER:'gemini',VISION_MODEL:'test',VISION_APPROVED:'gemini/test/no-billing/v1',VISION_EXPIRY:new Date(Date.now()+3600000).toISOString(),SUPABASE_URL:'https://test.supabase.co',VISION_RPC_KEY:'dummy',GEMINI_API_KEY:'dummy'};
 const deny=()=>assert.fail('unexpected network');
 const get=()=>new Request('https://example.org');
 assert.equal((await scan(get(),{},deny)).status,503);
 assert.deepEqual(await (await scan(get(),env,deny)).json(),{provider:'gemini'});
 assert.equal((await scan(request('openai'),env,deny)).status,409);
});
