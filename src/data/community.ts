import type { Food } from '../lib/foods';
import { supabase } from './supabase';

/**
 * Database makanan bersama (Supabase `community_foods`). Hanya aktif di mode akun.
 * Kegagalan (mis. tabel belum dibuat) tidak menghentikan aplikasi.
 * Kolom `source` dibatasi CHECK ('user','off','ai') — hasil pencarian web memakai 'ai'.
 */
export type CommunitySource = 'user' | 'off' | 'ai';

// `ref` (dasar estimasi / domain sumber / asumsi porsi) dan `se` (porsi = perkiraan) ikut disimpan di JSON `data`.
const FIELDS: (keyof Food)[] = ['n', 'm', 'cat', 'b', 'kcal', 'p', 'c', 'f', 'conf', 'v', 's', 'd', 'a', 'sg', 'sl', 'se', 'pk', 'u', 'ref'];

function clean(f: Food): Partial<Food> {
  const out: Record<string, unknown> = {};
  for (const k of FIELDS) if (f[k] !== undefined) out[k] = f[k];
  return out as Partial<Food>;
}

interface CommunityRow {
  id: unknown;
  source: unknown;
  data: unknown;
}

/** Satu baris `community_foods` → Food (dipakai daftar & pencarian). null bila baris rusak. */
export function rowToFood(r: CommunityRow): Food | null {
  const d = (r.data && typeof r.data === 'object' ? r.data : {}) as Partial<Food>;
  if (typeof r.id !== 'string' || typeof d.n !== 'string') return null;
  return {
    ...d,
    id: r.id,
    a: d.a ?? [],
    s: d.s ?? [],
    rec: 0,
    // Baris komunitas bisa ditulis pengguna mana pun: keyakinan ditentukan dari kolom `source`, bukan dari
    // data.conf (supaya estimasi AI / buatan pengguna tidak bisa mengaku 'A' dan lolos dari buffer AI).
    conf: r.source === 'ai' ? 'AI' : r.source === 'user' ? 'U' : (d.conf ?? 'A'),
    // penanda internal yang menaikkan peringkat pencarian tidak dipercaya dari data bersama
    core: undefined,
    custom: undefined,
    src: 'community',
  } as Food;
}

export async function listCommunityFoods(limit = 5000): Promise<Food[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('community_foods')
      .select('id, source, data')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return data.map(rowToFood).filter((f): f is Food => f !== null);
  } catch {
    return [];
  }
}

/** Kata kunci untuk pencarian langsung: huruf/angka saja, >= 2 huruf, unik, maks 4 kata. */
export function communityWords(query: string): string[] {
  const out: string[] = [];
  for (const w of query.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (w.length >= 2 && !out.includes(w)) out.push(w);
    if (out.length >= 4) break;
  }
  return out;
}

/** Escape karakter khusus pola LIKE/ILIKE (\, %, _). */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/**
 * Cari langsung di tabel `community_foods` (semua kata harus ada di kolom `name`, terbaru dulu).
 * Melengkapi `listCommunityFoods()` yang hanya memuat 5000 baris terbaru.
 * Mengembalikan [] bila Supabase tidak aktif, belum login, tabel belum ada, atau error jaringan.
 * Indeks trigram (supabase/003_community_foods_search.sql) mempercepat, tapi tidak wajib.
 */
export async function searchCommunity(query: string, limit = 30, signal?: AbortSignal): Promise<Food[]> {
  const words = communityWords(query);
  if (!supabase || !words.length) return [];
  try {
    let q = supabase.from('community_foods').select('id, source, data');
    for (const w of words) q = q.ilike('name', `%${escapeLike(w)}%`);
    let ordered = q.order('created_at', { ascending: false }).limit(Math.max(1, Math.min(limit, 100)));
    if (signal) ordered = ordered.abortSignal(signal);
    const { data, error } = await ordered;
    if (error || !data) return [];
    return data.map(rowToFood).filter((f): f is Food => f !== null);
  } catch {
    return [];
  }
}

/**
 * Teks kolom `name` (dipakai untuk pencarian langsung): nama menu, diawali merek bila
 * merek belum tercantum di nama — supaya "kopi kenangan mantan" menemukan "Mantan" milik Kopi Kenangan.
 */
export function communityName(f: Pick<Food, 'n' | 'm'>): string {
  const n = f.n.trim();
  const m = f.m?.trim();
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const name = m && !norm(n).includes(norm(m)) ? `${m} ${n}` : n;
  return name.slice(0, 120);
}

export async function shareFood(f: Food, source: CommunitySource): Promise<void> {
  if (!supabase || f.kcal === null || f.src === 'community') return;
  const id = f.id.startsWith('c-') ? f.id : `c-${f.id}`.slice(0, 80);
  await supabase
    .from('community_foods')
    .upsert({ id, name: communityName(f), source, data: clean({ ...f, rec: 0 }) }, { onConflict: 'id', ignoreDuplicates: true })
    .then(() => undefined, () => undefined);
}
