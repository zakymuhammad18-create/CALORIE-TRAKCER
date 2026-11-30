/**
 * Pencarian menu restoran/gerai/kaki lima di internet lewat Netlify Function `food-search`
 * (Gemini free tier + Google Search grounding; kunci API hanya di server).
 *
 * Hemat kuota:
 * - Cache per kata kunci ternormalisasi: di memori (selama tab terbuka) untuk semua hasil, dan di
 *   localStorage 7 hari (maks 60 entri) untuk hasil estimasi non-grounded & hasil kosong.
 *   Hasil grounded (Google Search) TIDAK disimpan di localStorage: ketentuan Gemini API melarang
 *   menyimpan tautan hasil grounded dan mewajibkan "Search Suggestions" tampil bersama hasilnya.
 * - Permintaan yang sama yang sedang berjalan dipakai bersama (tidak memanggil server dua kali).
 * - Membatalkan lewat `signal` hanya menghentikan penantian pemanggil; permintaan ke server tetap
 *   diselesaikan dan hasilnya masuk cache (kuotanya sudah terpakai), jadi ketik ulang = gratis.
 * Debounce ketikan tetap tugas UI.
 */
import { supabase } from '../data/supabase';
import type { Food } from './foods';

export type WebConfidence = 'tinggi' | 'sedang' | 'rendah';

/** Satu item dari server (gizi untuk SATU porsi sesuai portion_label). */
export interface WebItem {
  name: string;
  brand: string | null;
  portion_label: string;
  portion_grams: number | null;
  unit: 'g' | 'ml';
  kcal: number;
  p: number;
  c: number;
  f: number;
  source: 'official' | 'estimate';
  source_url: string | null;
  /** Domain sumber yang terverifikasi dari hasil Google Search (mis. "kfc.co.id"). */
  source_name?: string | null;
  confidence: WebConfidence;
  note: string;
  /** true = berasal dari panggilan dengan Google Search grounding. */
  grounded?: boolean;
}

export interface WebSource {
  uri: string;
  title: string;
  domain?: string | null;
}

export interface WebResult {
  items: Food[];
  grounded: boolean;
  /** Kata kunci yang dikirim (sudah dirapikan). */
  query?: string;
  /** Sumber Google Search (hanya hasil grounded). */
  sources?: WebSource[];
  /**
   * HTML "Search Suggestions" dari Google (groundingMetadata.searchEntryPoint.renderedContent).
   * Ketentuan Gemini API: WAJIB ditampilkan apa adanya bersama hasil grounded.
   */
  searchEntryHtml?: string | null;
  /** true = model menilai kata kunci bukan makanan/minuman. */
  notFood?: boolean;
  /** true = dari cache, tanpa memanggil server. */
  cached?: boolean;
}

interface ServerResponse {
  items: WebItem[];
  grounded: boolean;
  query?: string;
  sources?: WebSource[];
  search_entry?: string | null;
  not_food?: boolean;
  error?: string;
}

const ENDPOINT = '/.netlify/functions/food-search';
const TIMEOUT_MS = 30_000;
const LS_KEY = 'takaran.websearch.v1';
const TTL_MS = 7 * 24 * 3600 * 1000;
const EMPTY_TTL_MS = 24 * 3600 * 1000;
const MAX_ENTRIES = 60;
const MAX_QUERY = 80;

const r1 = (x: number) => Math.round(x * 10) / 10;
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Kunci pembanding: huruf kecil, tanpa aksen, hanya huruf/angka (sama dengan server). */
export function normKey(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Hash 53-bit (cyrb53) → base36; stabil di semua browser, tanpa node:crypto. */
export function shortHash(s: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * Id stabil hasil web: `web-g-<hash>` (hasil Google Search) atau `web-e-<hash>` (estimasi AI),
 * hash dari `merek|nama` ternormalisasi.
 */
export function webFoodId(brand: string | null, name: string, grounded: boolean): string {
  return `web-${grounded ? 'g' : 'e'}-${shortHash(`${normKey(brand ?? '')}|${normKey(name)}`)}`;
}

export function isWebFood(f: Pick<Food, 'id'>): boolean {
  return f.id.startsWith('web-');
}

/**
 * Boleh dibagikan ke `community_foods` (api.shareFood(food, 'ai'))? Hanya estimasi AI tanpa
 * Google Search. Hasil grounded tidak boleh disalin/dibagikan ke pengguna lain menurut
 * ketentuan Gemini API (Grounding with Google Search) — butuh keputusan pemilik bila ingin diubah.
 */
export function isShareableWebFood(f: Pick<Food, 'id'>): boolean {
  return f.id.startsWith('web-e-');
}

const DRINK_RE =
  /\b(kopi|coffee|teh|tea|jus|juice|susu|milk|latte|americano|cappuccino|espresso|mocha|macchiato|frappe|frappuccino|smoothie|milkshake|shake|boba|bubble|soda|cola|lemonade|lemon tea|sirup|wedang|jamu|minuman|drink|yakult|matcha|chocolate drink|air mineral|cincau|es [a-z]+)\b/;
const NOT_DRINK_RE =
  /\b(es krim|ice cream|gelato|roti|bread|toast|kue|cake|puding|pudding|mie|mi|nasi|ayam|donat|donut|cookie|biskuit|burger|pizza|wafer|tahu|tempe|martabak|pisang|kentang|fries|sosis|bakso|sate|seblak|siomay|dimsum|waffle|pancake|crepe|croissant|brownies|muffin|sandwich|salad|bubur|oatmeal|cereal|sereal)\b/;

function isDrinkName(name: string): boolean {
  const n = normKey(name);
  return DRINK_RE.test(n) && !NOT_DRINK_RE.test(n);
}

function sourceHost(it: WebItem): string | null {
  if (typeof it.source_url !== 'string' || !/^https?:\/\//i.test(it.source_url)) return null;
  const named = typeof it.source_name === 'string' ? it.source_name.trim() : '';
  if (named) return named.slice(0, 60);
  try {
    return new URL(it.source_url).hostname.replace(/^www\./, '').slice(0, 60) || null;
  } catch {
    return null;
  }
}

/**
 * Ubah item server menjadi Food (b = 'porsi', gizi per 1 porsi). Murni, tanpa I/O.
 * null bila datanya rusak (nama kosong, angka hilang/negatif, kcal <= 0 atau > 3000).
 * conf 'A' HANYA bila source 'official' DAN ada source_url; selain itu 'AI' (otomatis dapat buffer).
 */
export function webItemToFood(it: WebItem, query: string): Food | null {
  if (!it || typeof it !== 'object') return null;
  const name = typeof it.name === 'string' ? it.name.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  if (name.length < 2) return null;
  const { kcal, p, c, f } = it;
  if (!finite(kcal) || !finite(p) || !finite(c) || !finite(f)) return null;
  if (kcal <= 0 || kcal > 3000 || p < 0 || c < 0 || f < 0) return null;

  const brand = typeof it.brand === 'string' && it.brand.trim() ? it.brand.trim().slice(0, 60) : null;
  const unit = it.unit === 'ml' ? 'ml' : 'g';
  const grams = finite(it.portion_grams) && it.portion_grams > 0 && it.portion_grams <= 3000 ? r1(it.portion_grams) : undefined;
  const host = sourceHost(it);
  const official = it.source === 'official' && host !== null;
  const drink = unit === 'ml' || isDrinkName(name);
  const conf: WebConfidence = ['tinggi', 'sedang', 'rendah'].includes(it.confidence) ? it.confidence : 'rendah';

  let label = typeof it.portion_label === 'string' ? it.portion_label.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  if (!label) label = '1 porsi';
  if (grams && !/\d\s*(g|gr|gram|ml)\b/i.test(label)) label = `${label} (±${Math.round(grams)} ${unit})`;

  const base = official ? `Resmi: ${host}` : host ? `Estimasi AI dari ${host}` : 'Estimasi AI (dekomposisi)';
  const note = typeof it.note === 'string' ? it.note.replace(/\s+/g, ' ').trim() : '';
  const ref = `${base}; keyakinan ${conf}${note ? `. ${note}` : ''}`.slice(0, 160);
  const q = query.replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY);

  return {
    id: webFoodId(brand, name, it.grounded === true),
    n: name,
    m: brand,
    cat: 'Hasil web',
    b: 'porsi',
    kcal: r1(kcal),
    p: r1(p),
    c: r1(c),
    f: r1(f),
    conf: official ? 'A' : 'AI',
    v: brand ? 'merchant' : 'umum',
    s: drink ? ['snack'] : kcal >= 300 ? ['utama'] : ['snack'],
    d: drink ? 1 : 0,
    a: q ? [q] : [],
    rec: 0,
    ...(grams ? { sg: grams } : {}),
    sl: label,
    ...(official ? {} : { se: 1 as const }),
    ref,
  };
}

// ---------- Cache ----------

interface CacheEntry {
  t: number;
  r: ServerResponse;
}

const memory = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<ServerResponse>>();

function readStore(): Record<string, CacheEntry> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const v: unknown = raw ? JSON.parse(raw) : {};
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, CacheEntry>) : {};
  } catch {
    return {};
  }
}

function writeStore(o: Record<string, CacheEntry>): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(o));
  } catch {
    /* penyimpanan penuh/diblokir: abaikan */
  }
}

const fresh = (e: CacheEntry | undefined, now: number): e is CacheEntry =>
  !!e && finite(e.t) && !!e.r && Array.isArray(e.r.items) && now - e.t < (e.r.items.length ? TTL_MS : EMPTY_TTL_MS);

function getCached(key: string, now = Date.now()): ServerResponse | null {
  const m = memory.get(key);
  if (fresh(m, now)) return m.r;
  const s = readStore()[key];
  if (fresh(s, now) && !s.r.grounded) return s.r;
  return null;
}

function putCache(key: string, r: ServerResponse, now = Date.now()): void {
  memory.set(key, { t: now, r });
  if (memory.size > MAX_ENTRIES) memory.delete(memory.keys().next().value as string);
  // Hasil grounded (berisi tautan Google Search) hanya di memori; yang kosong boleh disimpan.
  if (r.grounded && r.items.length) return;
  const store = readStore();
  store[key] = { t: now, r: { items: r.items, grounded: r.grounded, ...(r.not_food ? { not_food: true } : {}) } };
  const keep = Object.entries(store)
    .filter(([, e]) => fresh(e, now))
    .sort((a, b) => b[1].t - a[1].t)
    .slice(0, MAX_ENTRIES);
  writeStore(Object.fromEntries(keep));
}

/** Kosongkan cache pencarian web (memori + localStorage). */
export function clearWebSearchCache(): void {
  memory.clear();
  inflight.clear();
  try {
    localStorage.removeItem(LS_KEY);
  } catch {
    /* abaikan */
  }
}

// ---------- Jaringan ----------

function abortError(): Error {
  return new DOMException('Pencarian dibatalkan.', 'AbortError');
}

function raceAbort<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return p;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener('abort', onAbort, { once: true });
    p.then(
      (v) => { signal.removeEventListener('abort', onAbort); resolve(v); },
      (e: unknown) => { signal.removeEventListener('abort', onAbort); reject(e); },
    );
  });
}

async function fetchServer(q: string): Promise<ServerResponse> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new Error('Pencarian web butuh akun: silakan masuk dulu.');
    headers.authorization = `Bearer ${data.session.access_token}`;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    let r: Response;
    try {
      r = await fetch(ENDPOINT, { method: 'POST', headers, body: JSON.stringify({ q }), signal: ctrl.signal });
    } catch {
      throw new Error(ctrl.signal.aborted ? 'Pencarian web terlalu lama. Coba lagi sebentar lagi.' : 'Tidak bisa menghubungi server. Periksa koneksi internet.');
    }
    const body = (await r.json().catch(() => null)) as ServerResponse | null;
    if (r.status === 404 || (r.ok && (!body || !Array.isArray(body.items)))) {
      throw new Error('Pencarian web hanya berjalan di situs Netlify (bukan mode pengembangan lokal).');
    }
    if (!r.ok || !body) throw new Error(body?.error ?? `Server pencarian web error (${r.status}).`);
    return body;
  } catch (e) {
    if (ctrl.signal.aborted) throw new Error('Pencarian web terlalu lama. Coba lagi sebentar lagi.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function toResult(r: ServerResponse, q: string, cached: boolean): WebResult {
  const seen = new Set<string>();
  const items: Food[] = [];
  for (const it of r.items) {
    const f = webItemToFood({ ...it, grounded: it.grounded ?? r.grounded }, q);
    if (f && !seen.has(f.id)) {
      seen.add(f.id);
      items.push(f);
    }
  }
  return {
    items,
    grounded: r.grounded === true,
    query: q,
    sources: Array.isArray(r.sources) ? r.sources : [],
    searchEntryHtml: typeof r.search_entry === 'string' ? r.search_entry : null,
    notFood: r.not_food === true,
    cached,
  };
}

/** Rapikan kata kunci seperti yang dikirim ke server (spasi dirapatkan, maks 80 huruf). */
export function cleanWebQuery(query: string): string {
  return query.replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY);
}

/**
 * Cari menu di internet. Gizi tiap item untuk SATU porsi (b = 'porsi').
 * Kata kunci < 2 huruf → hasil kosong tanpa memanggil server.
 * Melempar Error berpesan ramah (bahasa Indonesia) bila gagal, atau DOMException 'AbortError'
 * bila `signal` dibatalkan.
 */
export async function searchWeb(query: string, signal?: AbortSignal): Promise<WebResult> {
  const q = cleanWebQuery(query);
  const key = normKey(q);
  if (key.length < 2) return { items: [], grounded: false, query: q };
  if (signal?.aborted) throw abortError();
  const hit = getCached(key);
  if (hit) return toResult(hit, q, true);
  let p = inflight.get(key);
  if (!p) {
    p = fetchServer(q)
      .then((r) => {
        putCache(key, r);
        return r;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  return toResult(await raceAbort(p, signal), q, false);
}
