import type { Food } from '../lib/foods';

/**
 * Database makanan bersama (Supabase `community_foods`). Hanya aktif di mode akun.
 * Kegagalan (mis. tabel belum dibuat) tidak menghentikan aplikasi.
 * Kolom `source` dibatasi CHECK ('user','off','ai') — hasil pencarian web memakai 'ai'.
 */
export type CommunitySource = 'user' | 'off' | 'ai';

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
    conf: r.source === 'ai' ? 'AI' : r.source === 'user' ? 'U' : 'U',
    // penanda internal yang menaikkan peringkat pencarian tidak dipercaya dari data bersama
    core: undefined,
    custom: undefined,
    src: 'community',
  } as Food;
}

/** No community reads before server-backed moderation and consent are approved. */
export async function listCommunityFoods(_limit = 5000): Promise<Food[]> { return []; }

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
export async function searchCommunity(_query: string, _limit = 30, _signal?: AbortSignal): Promise<Food[]> {
  return [];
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

/** Contributions are paused; explicit consent alone is not a moderation workflow. */
export async function shareFood(_f: Food, _source: CommunitySource): Promise<void> {
  throw new Error('Kontribusi komunitas ditunda hingga moderasi tersedia.');
}
