import { supabase } from '../data/supabase';
import { type Food, normalize, nutrientsFor, type Nutrients, search, withAiBuffer, type SearchIndex } from './foods';

export interface AiItem extends Nutrients {
  name: string;
  query: string;
  grams: number;
  unit: 'g' | 'ml' | 'porsi';
  source?: 'label';
  servingSize?: number;
  servings?: number;
  confidence: 'tinggi' | 'sedang' | 'rendah';
  note?: string;
}

export interface AiResult {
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

export async function estimateWithAi(input: { text?: string; image?: { mime: string; data: string } }): Promise<AiResult> {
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
  return body;
}

/** Hanya angka estimasi mendapat buffer. */
export function aiNutrients(it: AiItem): Nutrients {
  if (it.source !== 'label') return withAiBuffer(it);
  return { kcal: it.kcal, p: it.p, c: it.c, f: it.f };
}

export function aiItemToFood(it: AiItem, i: number): Food {
  const label = it.source === 'label';
  const k = (it.unit === 'porsi' ? 1 : 100) / it.grams;
  const scaled = (v: number) => label ? v * k : Math.round(v * k * 10) / 10;
  return {
    id: `ai-${Date.now().toString(36)}-${i}`,
    n: it.name,
    m: null,
    cat: label ? 'Label gizi' : 'Estimasi AI',
    b: it.unit,
    kcal: scaled(it.kcal),
    p: scaled(it.p),
    c: scaled(it.c),
    f: scaled(it.f),
    conf: label ? 'A' : 'AI',
    v: label ? 'kemasan' : 'umum',
    s: [],
    d: it.unit === 'ml' ? 1 : 0,
    a: [],
    rec: 0,
    sg: it.unit === 'porsi' ? undefined : (it.servingSize ?? it.grams),
    sl: label ? (it.unit === 'porsi' ? '1 porsi (label)' : `1 sajian (${it.servingSize ?? it.grams} ${it.unit}, label)`) : `${Math.round(it.grams)} ${it.unit} (perkiraan AI)`,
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
  if (it.source === 'label') return null;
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
    const n = nutrientsFor(f, it.grams);
    if (n) {
      best = { food: f, n };
      bestRank = rank;
    }
  }
  return best;
}
