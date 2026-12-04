import { supabase } from '../data/supabase';
import { type Food, nutrientsFor, type Nutrients, search, type SearchIndex } from './foods';

export interface AiItem extends Nutrients {
  name: string;
  query: string;
  grams: number;
  unit: 'g' | 'ml';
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

/** Ubah komponen hasil AI menjadi Food sementara (gizi per 100 g/ml) agar bisa disesuaikan gramnya. */
export function aiItemToFood(it: AiItem, i: number): Food {
  const k = 100 / it.grams;
  return {
    id: `ai-${Date.now().toString(36)}-${i}`,
    n: it.name,
    m: null,
    cat: 'Estimasi AI',
    b: it.unit,
    kcal: Math.round(it.kcal * k * 10) / 10,
    p: Math.round(it.p * k * 10) / 10,
    c: Math.round(it.c * k * 10) / 10,
    f: Math.round(it.f * k * 10) / 10,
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

/**
 * Cari padanan di database untuk komponen AI. Hanya item per-gram dengan data
 * terpercaya (resmi / resep / makanan inti) supaya angka berat dari AI bisa
 * dikalikan dengan gizi per 100 g yang lebih akurat.
 */
export function matchDatabase(index: SearchIndex, it: AiItem): { food: Food; n: Nutrients } | null {
  for (const f of search(index, it.query || it.name, 8, [], { partial: false })) {
    if (f.b !== it.unit || f.kcal === null) continue;
    if (!(f.core || f.conf === 'A' || f.conf === 'B')) continue;
    if (f.m) continue; // produk bermerek bukan padanan generik
    const n = nutrientsFor(f, it.grams);
    if (n) return { food: f, n };
  }
  return null;
}
