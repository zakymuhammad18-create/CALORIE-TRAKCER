// Keras MobileNet V1 0.50 (224px, ImageNet). No nutrition or mass is inferred.
// Static downloads only. No URL, metric, request or storage depends on pixels.
const ROOT = 'https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v1_0.50_224/';
const TF = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
const labels: Record<number,string> = {
  924:'Guacamole',925:'Kaldu',926:'Hot pot',927:'Trifle',928:'Es krim',929:'Es loli',
  930:'Roti Prancis',931:'Bagel',932:'Pretzel',933:'Burger keju',934:'Hot dog',
  935:'Kentang tumbuk',936:'Kol',937:'Brokoli',938:'Kembang kol',939:'Zukini',
  940:'Labu spageti',941:'Labu acorn',942:'Labu madu',943:'Mentimun',
  944:'Artichoke',945:'Paprika',946:'Kardun',947:'Jamur',948:'Apel',
  949:'Stroberi',950:'Jeruk',951:'Lemon',952:'Tin',953:'Nanas',954:'Pisang',
  955:'Nangka',956:'Srikaya',957:'Delima',959:'Spageti carbonara',960:'Saus cokelat',
  961:'Adonan roti',962:'Meatloaf',963:'Pizza',964:'Pai',965:'Burrito',967:'Espresso',987:'Jagung',
};

export function foodSuggestions(regions: Float32Array[]) {
  const found = new Map<string, {score: number, votes: number}>();
  for (const [i,scores] of regions.entries()) {
    if (scores.length !== 1000 || scores.some(x => !Number.isFinite(x) || x < 0 || x > 1)) continue;
    // Never promote a runner-up food when the strongest prediction is non-food.
    const best = scores.indexOf(Math.max(...scores));
    const label = labels[best];
    const score = scores[best]!;
    if (label && score >= (i === 0 ? 0.25 : 0.55)) {
      const prev = found.get(label);
      found.set(label,{score: Math.max(score,prev?.score ?? 0), votes: (prev?.votes ?? 0) + 1});
    }
  }
  // Overlapping crops are correlated. This is a conservative suggestion filter,
  // never a calibrated probability or an indication of serving size.
  return Array.from(found)
    .filter(([,hit]) => hit.votes >= 2 || hit.score >= Math.fround(0.90))
    .map(([label,{score}]) => ({label,score}));
}

async function verify(bytes: ArrayBuffer, expected: string) {
  const digest = await crypto.subtle.digest('SHA-256',bytes);
  const hash = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,'0')).join('');
  if (hash !== expected) throw new Error('Integritas model lokal tidak dapat dipastikan.');
}

async function assets(signal: AbortSignal) {
  async function get(url: string, limit: number) {
    const res = await fetch(url,{signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    if (!res.ok || Number(res.headers.get('content-length')) > limit)
      throw new Error('Unduhan model lokal gagal.');
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength > limit) throw new Error('Ukuran model tidak sesuai.');
    return bytes;
  }
  const [script,json] = await Promise.all([get(TF,1600000),get(ROOT+'model.json',60000)]);
  await Promise.all([
    verify(script,'300dfae273d20b4046f46a06d735688f03675a807561e9bcb5f664eb2f3d2831'),
    verify(json,'05585075b20a58659c7950d6978c68fdcfde670194ab1109a34ca6aad4bbb9ef'),
  ]);
  const pieces: ArrayBuffer[] = [];
  let next = 0;
  await Promise.all(Array.from({length:6},async () => {
    while (next < 55) {
      const i = next++;
      pieces[i] = await get(ROOT+'group'+(i+1)+'-shard1of1',2100000);
    }
  }));
  const weights = await new Blob(pieces).arrayBuffer();
  await verify(weights,'286de58469ed6a98ef6bb451a0b5a75b5a83ad480945100e7c4c33f11ac753d7');
  return { script,json,weights };
}

// A disposable CPU worker keeps execution off the UI thread, including without WebGL.
// All bytes are authenticated before creating the worker. No code from user input.
const runModel = `
self.onmessage = async ({data}) => {
  try {
    await tf.setBackend('cpu');
    const {modelTopology,weightsManifest} = JSON.parse(new TextDecoder().decode(data.json));
    const model = await tf.loadLayersModel(tf.io.fromMemory({
      modelTopology,weightSpecs:weightsManifest.flatMap(g => g.weights),weightData:data.weights
    }));
    const scores = [];
    for (const region of data.regions) {
      const output = tf.tidy(() => model.predict(
        tf.tensor3d(region,[224,224,3]).div(127.5).sub(1).expandDims(0)
      ));
      try { scores.push((await output.data()).slice()); } finally { output.dispose(); }
    }
    model.dispose();
    self.postMessage(scores);
  } catch { self.postMessage(null); }
};`;

export function deviceFood(image: HTMLImageElement, signal: AbortSignal) {
  return classify(image,signal,false);
}

export function deviceRegions(image: HTMLImageElement, signal: AbortSignal) {
  return classify(image,signal,true);
}

async function classify(image: HTMLImageElement, signal: AbortSignal, multi: boolean): Promise<{label:string,score:number}[]> {
  const abortError = () => new DOMException('Dibatalkan','AbortError');
  if (signal.aborted) throw abortError();
  if (!image.naturalHeight || !image.naturalWidth) throw new Error('Foto belum tersedia.');
  if (!globalThis.crypto?.subtle || typeof Worker === 'undefined')
    throw new Error('Browser ini belum mendukung model lokal.');
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  signal.addEventListener('abort',stop,{once:true});
  const timer = setTimeout(stop,60000);
  let url: string | undefined;
  let worker: Worker | undefined;
  try {
    const {script,json,weights} = await assets(ctl.signal);
    if (ctl.signal.aborted) throw abortError();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 224;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Foto tidak dapat dibaca.');
    const w = image.naturalWidth, h = image.naturalHeight;
    // Overlapping crops are independent suggestions, not a count or segmentation.
    const boxes = [[0,0,1] as const];
    const crops: ReadonlyArray<readonly [number,number,number]> = multi
      ? [...boxes,[0,0,.6],[.4,0,.6],[0,.4,.6],[.4,.4,.6]] : boxes;
    const regions = crops.map(([x,y,scale]) => {
      ctx.clearRect(0,0,224,224);
      ctx.drawImage(image,x*w,y*h,scale*w,scale*h,0,0,224,224);
      const data = ctx.getImageData(0,0,224,224).data;
      const rgb = new Uint8Array(224*224*3);
      for (let i=0,j=0;i<data.length;i+=4) {
        rgb[j++] = data[i]!;
        rgb[j++] = data[i+1]!;
        rgb[j++] = data[i+2]!;
      }
      return rgb;
    });
    url = URL.createObjectURL(new Blob([script,'\n;',runModel],{type:'text/javascript'}));
    const instance = worker = new Worker(url);
    const scores = await new Promise<Float32Array[]>((resolve,reject) => {
      const fail = () => reject(new Error('Model lokal tidak bisa memproses foto ini.'));
      instance.onerror = fail;
      instance.onmessageerror = fail;
      instance.onmessage = e => Array.isArray(e.data) && e.data.length === regions.length && e.data.every(x => x instanceof Float32Array) ? resolve(e.data) : fail();
      ctl.signal.addEventListener('abort',() => reject(abortError()),{once:true});
      instance.postMessage({json,weights,regions},[json,weights,...regions.map(r => r.buffer)]);
    });
    return foodSuggestions(scores);
  } catch {
    if (signal.aborted) throw abortError();
    if (ctl.signal.aborted) throw new Error('Waktu pemindaian habis. Coba kembali.');
    throw new Error('Model lokal belum bisa dimuat. Cek internet dan coba lagi.');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort',stop);
    worker?.terminate();
    if (url) URL.revokeObjectURL(url);
    stop();
  }
}
