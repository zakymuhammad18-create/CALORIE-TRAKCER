import { supabase } from '../data/supabase';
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

const ENDPOINT = '/.netlify/functions/ai-estimate';

/** Perkecil foto (sisi terpanjang 1024 px, JPEG) agar cepat dan hemat kuota. */
export async function imageToPayload(file: File, maxSide = 1024): Promise<{ mime: string; data: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  return { mime: 'image/jpeg', data: dataUrl.slice(dataUrl.indexOf(',') + 1) };
}

export async function estimateWithAi(input: { mode?: 'meal' | 'label'; text?: string; image?: { mime: string; data: string } }): Promise<AiResult> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session) headers.authorization = `Bearer ${data.session.access_token}`;
  }
  let r: Response;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    r = await fetch(ENDPOINT, { method: 'POST', headers, body: JSON.stringify(input), signal: ctrl.signal });
  } catch {
    throw new Error(ctrl.signal.aborted ? 'AI terlalu lama. Coba lagi atau catat manual.' : 'Tidak bisa menghubungi server AI. Periksa koneksi internet.');
  } finally { clearTimeout(timer); }
  const body = (await r.json().catch(() => null)) as (AiResult & { error?: string }) | null;
  if (!r.ok || !body || !Array.isArray(body.items)) {
    if (r.status === 404) throw new Error('Fitur AI hanya berjalan di situs Netlify (bukan mode pengembangan lokal).');
    throw new Error(body?.error ?? `Server AI error (${r.status}).`);
  }
  if (input.mode === 'label' && (body.mode !== 'label' || body.items.length !== 1)) {
    throw new Error('Belum ada label yang terbaca. Isi manual melalui + Buat sendiri.');
  }
  return body;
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
