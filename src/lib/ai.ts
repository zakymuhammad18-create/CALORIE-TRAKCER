import { type Food, normalize, completeNutrientsFor, type Nutrients, search, type SearchIndex } from './foods';

export interface AiItem extends Nutrients {
  name: string;
  query: string;
  grams: number;
  unit: 'g' | 'ml';
  confidence: 'tinggi' | 'sedang' | 'rendah';
  note?: string;
}

export interface AiResult {
  mode?: 'meal' | 'label';
  items: AiItem[];
  summary: string;
}

/** Local preview only; rasterize so original metadata is not retained. */
export async function imageToPayload(file: File, maxSide = 1024): Promise<{ mime: string; data: string }> {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size === 0 || file.size > 5_000_000) throw new Error('Gunakan JPG, PNG atau WebP maksimal 5 MB.');
  if (!Number.isSafeInteger(maxSide) || maxSide < 1 || maxSide > 2048) throw new Error('Ukuran foto tidak valid.');
  const bitmap = await createImageBitmap(file);
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 24_000_000) throw new Error('Resolusi foto terlalu besar.');
    const scale = Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale)); canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d'); if (!ctx) throw new Error('Foto tidak dapat dibaca.');
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const url=canvas.toDataURL('image/jpeg',.82);
    canvas.width=0;canvas.height=0;
    if (!url.startsWith('data:image/jpeg;base64,')) throw new Error('Foto tidak dapat dibaca.');
    return {mime:'image/jpeg',data:url.slice(url.indexOf(',')+1)};
  } finally {bitmap.close();}
}

/** No network path while NOURISH HOLD is in force. */
export async function estimateWithAi(_input: { mode?: 'meal' | 'label'; text?: string; image?: { mime: string; data: string } }): Promise<AiResult> {
  throw new Error('Analisis AI live ditahan. Gunakan draft lokal.');
}

/** Ubah komponen hasil AI menjadi Food sementara (gizi per 100 g/ml) agar bisa disesuaikan gramnya. */
export function aiItemToFood(it: AiItem, i: number): Food {
  const k = 100 / it.grams;
  return {
    id: `ai-${Date.now().toString(36)}-${i}`,
    n: it.name,
    m: null,
    cat: 'Estimasi AI',
    b: it.unit,
    kcal: it.kcal * k,
    p: it.p * k,
    c: it.c * k,
    f: it.f * k,
    conf: 'AI',
    v: 'umum',
    s: [],
    d: it.unit === 'ml' ? 1 : 0,
    a: [],
    rec: 0,
    sg: it.grams,
    sl: `${Math.round(it.grams)} ${it.unit} (perkiraan AI)`,
  };
}

// Pencarian umum boleh toleran. Padanan gizi harus mempertahankan identitas bahan.
function foodIdentity(label: string): string {
  return normalize(label.replace(/\b\d+\s*(?:buah|butir|iris|potong|porsi)\b/gi, ' '))
    .replace(/\btelor\b/g, 'telur')
    .replace(/\bmie\b/g, 'mi')
    .replace(/\bnasgor\b/g, 'nasi goreng')
    .replace(/\b(?:digoreng|direbus|dikukus|dibakar|dipanggang)\b/g, word => word.slice(2))
    .split(' ')
    .filter(Boolean)
    .sort()
    .join(' ');
}

export function matchDatabase(index: SearchIndex, it: AiItem): { food: Food; n: Nutrients } | null {
  const name = (it.name || it.query).replace(/\(\d+\s*(?:g|ml|buah|butir|iris|potong|porsi)\)/gi, '').trim();
  const identity = foodIdentity(name);
  if (!identity || !(it.grams > 0 && Number.isFinite(it.grams))) return null;

  // Query AI bisa lebih umum dari nama, misalnya "bawang goreng".
  // Alias hanya untuk pencarian kandidat, nama utama tetap wajib cocok.
  const candidates = search(index, identity, 40, [], { partial: false, typo: false });
  let best: { food: Food; n: Nutrients } | null = null;
  let bestRank = 0;
  for (const f of candidates) {
    if (f.b !== it.unit || f.m || f.conf === 'AI' || f.conf === 'U') continue;
    const rank = f.conf === 'A' ? 3 : f.conf === 'B' ? 2 : f.core ? 1 : 0;
    if (rank <= bestRank || foodIdentity(f.n) !== identity) continue;
    if (![f.kcal, f.p, f.c, f.f].every(v => v !== null && Number.isFinite(v) && v >= 0)) continue;
    const n = completeNutrientsFor(f, it.grams);
    if (n) {
      best = { food: f, n };
      bestRank = rank;
    }
  }
  return best;
}
