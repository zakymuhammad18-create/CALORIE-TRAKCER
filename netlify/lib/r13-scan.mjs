// Local test harness only; never imported by any deployed Netlify function.
// No live provider routes, fetch, credentials, external transport, or image uploads.
import { createHash, createHmac, randomBytes } from 'node:crypto';

export const POLICY = Object.freeze({
  consentVersion: 'R13-1',
  syntheticOnly: true,
  maxCost: 0,
  ownerDailyLimit: 3,
  globalDailyLimit: 10,
  maxPhotoBytes: 256 * 1024,
  maxText: 600,
  timeoutMs: 1000,
  failureThreshold: 2,
  cooldownMs: 30_000,
  metadataRetentionMs: 48 * 60 * 60 * 1000,
});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuid = x => typeof x === 'string' && UUID.test(x);
const finite = (x, min, max) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(x));
const strictKeys = (x, required, optional = []) => plain(x) &&
  required.every(k => Object.hasOwn(x,k)) &&
  Object.keys(x).every(k => required.includes(k) || optional.includes(k));
const clean = (x, len) => typeof x === 'string' && x.trim().length > 0 && x.length <= len &&
  !/[\u0000-\u001f\u007f]/.test(x);
const diagnostic = (row) => {
  if ([row.p,row.c,row.f].some(x => x === null)) return false;
  const fromMacros = 4*row.p + 4*row.c + 9*row.f;
  return Math.abs(row.kcal-fromMacros) > Math.max(20,row.kcal*.1);
};

// Validate a full response, never accept only its valid-looking components.
// All energy/quantity values are source values for the named basis; no nutrient
// imputation, no buffer, no auto diary/public catalog writes.
export function validateDraft(value, mode) {
  if (!['meal','label'].includes(mode) ||
      !strictKeys(value,['items','summary']) || !clean(value.summary,300) ||
      !Array.isArray(value.items) || value.items.length < 1 || value.items.length > 12 ||
      (mode === 'label' && value.items.length !== 1)) return null;
  const items = [];
  for (const row of value.items) {
    if (!strictKeys(row,['name','unit','amount','kcal','p','c','f','confidence'],['range','assumptions','clarification']) ||
      !clean(row.name,100) || !['g','ml','porsi'].includes(row.unit) ||
      !finite(row.amount,0.001,5000) || !finite(row.kcal,0,10000) ||
      !['p','c','f'].every(k=>row[k]===null || finite(row[k],0,5000)) ||
      !strictKeys(row.confidence,['identity','portion','nutrients']) ||
      !['exact','likely','unknown'].includes(row.confidence.identity) ||
      !['weighed','official','converted','estimated','unknown'].includes(row.confidence.portion) ||
      !['label','composition','recipe','ai','unknown'].includes(row.confidence.nutrients)) return null;
    if (row.range !== undefined && (!strictKeys(row.range,['min','max']) ||
      !finite(row.range.min,0.001,5000) || !finite(row.range.max,0.001,5000) ||
      row.range.min > row.amount || row.range.max < row.amount)) return null;
    if (row.assumptions !== undefined && (!Array.isArray(row.assumptions) ||
      row.assumptions.length > 8 || !row.assumptions.every(x=>clean(x,180)))) return null;
    if (row.clarification !== undefined && !clean(row.clarification,200)) return null;
    if (mode === 'label') {
      // A fully readable printed column is a separate path; never manufacture
      // missing values or upgrade model confidence to user verification.
      if (row.confidence.identity !== 'exact' || row.confidence.portion !== 'official' ||
        row.confidence.nutrients !== 'label' || row.range !== undefined ||
        (row.assumptions?.length ?? 0) !== 0 || [row.p,row.c,row.f].includes(null)) return null;
    } else {
      // Reject meal rows claiming label provenance; label needs its own mode.
      if (row.confidence.nutrients === 'label') return null;
      if (row.confidence.portion === 'estimated' && (row.range === undefined || !row.assumptions?.length)) return null;
      if ((row.confidence.identity === 'unknown' || row.confidence.portion === 'unknown' ||
           row.confidence.nutrients === 'unknown') && !row.clarification) return null;
    }
    // Preserve declared energy; inconsistency is a warning, not a replacement.
    const assumptions = [...(row.assumptions ?? [])];
    if (diagnostic(row)) assumptions.push('Energi dan makro berbeda; periksa sumber/label sebelum mencatat.');
    items.push({name:row.name.trim(),unit:row.unit,amount:row.amount,kcal:row.kcal,p:row.p,c:row.c,f:row.f,
      confidence:{...row.confidence},...(row.range !== undefined ? {range:{...row.range}} : {}),
      assumptions,...(row.clarification !== undefined ? {clarification:row.clarification} : {})});
  }
  return {mode,items,summary:value.summary,source:'synthetic',buffer:0,requiresReview:true};
}

// Tiny *synthetic marker images*, not actual meal photos. Input is recognised
// by exact bytes, not visually inferred. No user-uploaded photo accepted here.
const PNG_MEAL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWZkAAAAASUVORK5CYII=';
const PNG_LABEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=';
export const SYNTHETIC_PHOTOS = Object.freeze({
  meal:Object.freeze({mime:'image/png',data:PNG_MEAL}),
  label:Object.freeze({mime:'image/png',data:PNG_LABEL}),
});
const mealResult = () => ({summary:'Fixture hidangan sintetis; periksa porsi dan asumsi.',items:[
  {name:'Nasi putih (fixture)',unit:'g',amount:100,kcal:130,p:2.7,c:28,f:.3,
    confidence:{identity:'likely',portion:'estimated',nutrients:'composition'},
    range:{min:70,max:150},assumptions:['Porsi tidak ditimbang.'],clarification:'Berapa berat nasi yang sebenarnya?'},
  {name:'Lauk (fixture)',unit:'g',amount:60,kcal:110,p:null,c:0,f:null,
    confidence:{identity:'unknown',portion:'estimated',nutrients:'unknown'},
    range:{min:30,max:100},assumptions:['Jenis lauk dan minyak belum pasti.'],clarification:'Apa nama lauk dan cara masaknya?'},
]});
const labelResult = () => ({summary:'Fixture label sintetis per 30 g; cek angka tercetak.',items:[
  {name:'Produk uji label',unit:'g',amount:30,kcal:120,p:0,c:18,f:5.3,
    confidence:{identity:'exact',portion:'official',nutrients:'label'}},
]});

// Only factory-issued adapters belong to this harness; callers cannot
// inject live adapters or arbitrary functions masquerading as a free provider.
const syntheticAdapters = new WeakSet();
export function createSyntheticProvider({fault='none',delayMs=0,onInvoke=()=>{},onPhoto=()=>{}}={}) {
  if (!['none','malformed','timeout','failure','cost-unverified','paid','empty','wrong-mode'].includes(fault) ||
      !finite(delayMs,0,POLICY.timeoutMs)) throw Error('Invalid synthetic test scenario');
  const adapter = Object.freeze({
    id:'synthetic-fixture-v1',
    attestation:Object.freeze({synthetic:true,verified:fault!=='cost-unverified',marginalCost:fault==='paid'?1:0}),
    async infer({mode,photo,text,signal}) {
      onInvoke(); if (photo) onPhoto(photo); // test probes observe cleanup; no production use
      if (fault==='timeout' || delayMs>0) await new Promise((resolve,reject)=>{
        if(signal.aborted) return reject(Error('aborted'));
        const onAbort=()=>{clearTimeout(t);reject(Error('aborted'));};
        const t=setTimeout(()=>{signal.removeEventListener('abort',onAbort);resolve();},
          fault==='timeout'?POLICY.timeoutMs*4:delayMs);
        signal.addEventListener('abort',onAbort,{once:true});
      });
      if(signal.aborted || fault==='failure') throw Error('fixture failure');
      if (fault==='malformed') return '{ invalid json';
      if (fault==='empty') return {summary:'Tidak ditemukan',items:[]};
      if (fault==='wrong-mode') return mode==='label'?mealResult():labelResult();
      if (mode==='label') return labelResult();
      return mealResult();
    }
  });
  syntheticAdapters.add(adapter);return adapter;
}

// Local memory ledger: the check/increment path contains NO await, hence atomic
// within a single JS process. Durable, multi-instance equivalent is SQL 007;
// never treat this in-memory store as a serverless/global production quota.
export function createMemoryReservationStore() {
  const records=new Map();
  return Object.freeze({
    reserve({owner,operation,mode,digest,now,attestation}) {
      if (!uuid(owner)||!uuid(operation)||!['meal','label'].includes(mode) ||
          !/^[a-f0-9]{64}$/.test(digest)||!finite(now,0,8.64e15) ||
          !attestation?.synthetic||attestation.verified!==true||attestation.marginalCost!==0) return {status:'cost-unverified'};
      owner=owner.toLowerCase(); operation=operation.toLowerCase();
      const key=owner+':'+operation, day=new Date(now).toISOString().slice(0,10);
      for (const [k,v] of records) if (now-v.now>=POLICY.metadataRetentionMs) records.delete(k);
      const prior=records.get(key);
      if(prior) return {status:prior.digest===digest&&prior.mode===mode?'replay':'conflict'};
      const today=[...records.values()].filter(r=>r.day===day);
      if (today.length>=POLICY.globalDailyLimit || today.filter(r=>r.owner===owner).length>=POLICY.ownerDailyLimit)
        return {status:'quota'};
      records.set(key,{owner,mode,digest,day,now});return {status:'reserved'};
    },
    // Only counters/metadata, no user content, available to test runner.
    size(){return records.size;},
  });
}
const fallback=(status,code)=>({status,code,fallback:'manual',result:null});
function validateRequest(input,now) {
  if (!strictKeys(input,['mode','operation','consent'],['image','text']) ||
      !uuid(input.operation) || !['meal','label'].includes(input.mode)) return false;
  const c=input.consent;
  if(!strictKeys(c,['accepted','purpose','version','retention','acceptedAt']) ||
     c.accepted!==true || c.purpose!=='synthetic-scan' || c.version!==POLICY.consentVersion ||
     c.retention!=='ephemeral' || typeof c.acceptedAt!=='string' ||
     !Number.isFinite(Date.parse(c.acceptedAt)) || Date.parse(c.acceptedAt)>now ||
     now-Date.parse(c.acceptedAt)>300_000) return false;
  if(input.text!==undefined && (input.mode!=='meal' || input.text!=='fixture-meal')) return false;
  if(input.mode==='label' && !input.image) return false;
  if(!input.image && input.text!=='fixture-meal') return false;
  if(input.image!==undefined && (!strictKeys(input.image,['mime','data']) ||
    input.image.mime!=='image/png' || typeof input.image.data!=='string' ||
    input.image.data.length>Math.ceil(POLICY.maxPhotoBytes/3)*4 ||
    input.image.data!==SYNTHETIC_PHOTOS[input.mode].data)) return false;
  return true;
}

export function createSyntheticScanner({provider=createSyntheticProvider(),store=createMemoryReservationStore(),
  clock=Date.now, timeoutMs=POLICY.timeoutMs, digestKey=randomBytes(32)}={}) {
  if(!syntheticAdapters.has(provider)) throw Error('Only factory-issued synthetic provider is allowed');
  if(!finite(timeoutMs,1,POLICY.timeoutMs)) throw Error('Invalid timeout');
  if(!Buffer.isBuffer(digestKey) || digestKey.length<32) throw Error('Synthetic request digest key invalid');
  let failed=0, pausedUntil=0;
  return Object.freeze({
    async scan(authenticatedOwner,input) {
      const now=clock();
      if(!finite(now,0,8.64e15)) return fallback(503,'clock-invalid');
      if(!uuid(authenticatedOwner)) return fallback(401,'auth');
      if(!plain(input)||!input.consent?.accepted) return fallback(403,'consent');
      if(!validateRequest(input,now)) return fallback(400,'invalid-input-or-consent');
      if(provider.attestation.verified!==true || provider.attestation.marginalCost!==0 ||
         provider.attestation.synthetic!==true) return fallback(503,'cost-unverified');
      if(now<pausedUntil) return fallback(503,'circuit-open');
      if(pausedUntil&&now>=pausedUntil){pausedUntil=0;failed=0;}
      let photo=null;
      let timer;
      try{
        photo=input.image?Buffer.from(input.image.data,'base64'):null;
        // HMAC, not raw user data/fingerprint; local key ephemeral by default.
        // Multi-instance durable replay will require managed stable key before release.
        const digest=createHmac('sha256',digestKey).update(input.mode+'\0')
          .update(input.text??'').update('\0').update(photo??Buffer.alloc(0)).digest('hex');
        let reservation;
        try{reservation=await store.reserve({owner:authenticatedOwner.toLowerCase(),operation:input.operation.toLowerCase(),
          mode:input.mode,digest,now,attestation:provider.attestation});}
        catch{return fallback(503,'quota-unavailable');}
        if(reservation?.status==='quota') return fallback(429,'quota');
        if(reservation?.status==='conflict') return fallback(409,'operation-conflict');
        if(reservation?.status==='replay') return fallback(409,'operation-replay'); // no cached private result
        if(reservation?.status!=='reserved') return fallback(503,'quota-unavailable');
        // Never refund a reservation on failure or uncertain provider completion.
        const controller=new AbortController();
        const expiry=new Promise((_,reject)=>{timer=setTimeout(()=>{
          controller.abort(); reject(Error('timeout'));
        },timeoutMs);});
        const raw=await Promise.race([provider.infer({mode:input.mode,photo,text:input.text,signal:controller.signal}),expiry]);
        const value=typeof raw==='string'?JSON.parse(raw):raw;
        const result=validateDraft(value,input.mode);
        if(!result) throw Error('invalid draft');
        failed=0;
        return {status:200,code:'review',fallback:null,result};
      }catch{
        failed++;if(failed>=POLICY.failureThreshold)pausedUntil=clock()+POLICY.cooldownMs;
        return fallback(502,'scan-failed');
      }finally{
        clearTimeout(timer);
        // JS cannot promise physical memory zeroing of the original immutable
        // input string. Mutable decoded copy is overwritten; nothing persisted.
        photo?.fill(0);
      }
    }
  });
}

// Useful for fixture provenance in test receipts; hashes are not stored by router.
export function syntheticPhotoDigest(mode){return createHash('sha256').update(Buffer.from(SYNTHETIC_PHOTOS[mode].data,'base64')).digest('hex');}
