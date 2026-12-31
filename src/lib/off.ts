/**
 * Open Food Facts (ODbL) — pencarian online & barcode untuk produk kemasan
 * yang belum ada di database. Gratis, tanpa kunci API, dipanggil langsung dari browser (CORS).
 *
 * Supaya jarang gagal:
 * - Beberapa sumber sekaligus: Search-a-licious (search.openfoodfacts.org, cepat) + pencarian lama
 *   versi Indonesia (id.openfoodfacts.org, produk lokal). Pencarian lama versi dunia (world.) dipakai
 *   sebagai cadangan bila Search-a-licious gagal. Hasil digabung, di-dedupe per barcode, produk
 *   Indonesia & nama yang paling cocok di atas.
 * - Timeout 7 detik per permintaan, 1x ulang (jeda singkat) untuk 429/5xx/gangguan jaringan.
 *   Hanya error bila SEMUA sumber gagal.
 * - Query dipangkas otomatis bila hasil kosong (maks 3 percobaan total).
 * - Cache 10 menit + jeda otomatis untuk sumber yang membalas 429 (pencarian lama dibatasi ±10/menit).
 *
 * Hanya produk dengan energi + protein + karbo + lemak yang diketahui (per 100 g/ml, atau per sajian
 * + berat sajian) yang diterima. Nilai yang tidak diketahui TIDAK pernah diisi 0.
 */
import { type Food, normalize } from './foods';

type Text = string | number | string[] | Record<string, unknown> | null | undefined;

/** Bentuk produk OFF yang dibaca (API lama, API v2, dan Search-a-licious). Semua field opsional. */
export interface OffProduct {
  code?: string | number;
  product_name?: Text;
  product_name_id?: Text;
  generic_name?: Text;
  generic_name_id?: Text;
  brands?: Text;
  quantity?: Text;
  serving_size?: Text;
  serving_quantity?: number | string | null;
  serving_quantity_unit?: string | null;
  countries_tags?: string[] | string | null;
  nutriments?: Record<string, unknown> | null;
}

// ---------- Konversi produk -> Food ----------

const n = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  // string kosong BUKAN 0 (Number('') === 0 akan jadi nol palsu)
  if (typeof v === 'string' && v.trim() !== '') {
    const x = Number(v.trim().replace(',', '.'));
    return Number.isFinite(x) ? x : null;
  }
  return null;
};

const NAME_LANGS = ['id', 'main', 'en'];

/** Ambil teks dari string, array, atau objek per bahasa ({ id, main, en, ... }) secara defensif. */
function text(v: unknown, depth = 0): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (depth > 2 || !v || typeof v !== 'object') return '';
  if (Array.isArray(v)) {
    for (const x of v) {
      const t = text(x, depth + 1);
      if (t) return t;
    }
    return '';
  }
  const o = v as Record<string, unknown>;
  for (const l of NAME_LANGS) {
    const t = text(o[l], depth + 1);
    if (t) return t;
  }
  for (const x of Object.values(o)) {
    const t = text(x, depth + 1);
    if (t) return t;
  }
  return '';
}

function unitOf(s: string): 'g' | 'ml' | null {
  if (/(?:\d|\b)\s*(?:ml|cl|dl|l|ltr|lt|liter|litre|fl\.?\s?oz)\b/i.test(s)) return 'ml';
  if (/(?:\d|\b)\s*(?:g|gr|gram|grams|kg|mg|oz)\b/i.test(s)) return 'g';
  return null;
}

/** Isi kemasan dari teks "68 g", "1,5 l", "5 x 91 g" (dalam satuan basis), atau null. */
function packSize(s: string, basis: 'g' | 'ml'): number | null {
  const re = /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|gram|ml|cl|l|ltr|liter|litre)\b/gi;
  for (const m of s.matchAll(re)) {
    const v = Number(m[1]!.replace(',', '.'));
    const u = m[2]!.toLowerCase();
    const isVol = ['ml', 'cl', 'l', 'ltr', 'liter', 'litre'].includes(u);
    if (isVol !== (basis === 'ml')) continue;
    const k = u === 'kg' || u === 'l' || u === 'ltr' || u === 'liter' || u === 'litre' ? 1000 : u === 'cl' ? 10 : 1;
    const multiple = s.slice(0,m.index).match(/(\d+)\s*[x×]\s*$/i);
    const x = v * k * Number(multiple?.[1] ?? 1);
    if (x >= 1 && x <= 5000) return Math.round(x * 10) / 10;
  }
  return null;
}

/** Nilai per 100 g/ml: pakai *_100g, atau hitung dari *_serving dan berat sajian. */
function per100(nu: Record<string, unknown>, key: string, sq: number | null): { v: number; serving: boolean } | null {
  const a = n(nu[`${key}_100g`]);
  if (a !== null) return { v: a, serving: false };
  const s = n(nu[`${key}_serving`]);
  if (s !== null && sq) return { v: (s * 100) / sq, serving: true };
  return null;
}

/**
 * Cek Atwater ringan (per 100 g/ml) untuk menolak angka 0 palsu dari data komunitas OFF:
 * - energi jauh di bawah makro (< 50% dari 4P+4K+9L, minimal 30 kkal) → kkal 0/rusak. Gula alkohol biasa
 *   (permen bebas gula ±60% dari Atwater) tetap lolos; pemanis murni eritritol (±0 kkal, karbo 100 g) ikut tertolak.
 * - makro semua 0 padahal energi >= 50 kkal dan tidak ada alkohol → makro 0 palsu.
 * Energi lebih besar dari makro tidak ditolak (alkohol, serat, data alkohol sering kosong).
 * `alcoholPctVol` = alcohol_100g OFF (% vol) → 0,789 g/ml × 7 kkal/g.
 */
export function atwaterPlausible(kcal: number, p: number, c: number, f: number, alcoholPctVol: number | null = null): boolean {
  const alcKcal = alcoholPctVol !== null && alcoholPctVol > 0 ? alcoholPctVol * 0.789 * 7 : 0;
  const est = 4 * p + 4 * c + 9 * f + alcKcal;
  if (est >= 30 && kcal < est * 0.5) return false;
  if (p + c + f === 0 && kcal >= 50 && alcKcal === 0) return false;
  return true;
}

export function offToFood(p: OffProduct): Food | null {
  const name = text(p.product_name_id) || text(p.product_name) || text(p.generic_name_id) || text(p.generic_name);
  const code = p.code === undefined || p.code === null ? '' : String(p.code).trim();
  const nu = p.nutriments && typeof p.nutriments === 'object' ? p.nutriments : {};
  const sqRaw = n(p.serving_quantity);
  const sq = sqRaw !== null && sqRaw > 0 && sqRaw < 2000 ? sqRaw : null;

  let kcal = per100(nu, 'energy-kcal', sq);
  let fromKj = false;
  if (!kcal) {
    // energy_100g di OFF selalu kJ
    const kj = per100(nu, 'energy-kj', sq) ?? per100(nu, 'energy', sq);
    if (kj) {
      kcal = { v: kj.v / 4.184, serving: kj.serving };
      fromKj = true;
    }
  }
  const prot = per100(nu, 'proteins', sq);
  const carb = per100(nu, 'carbohydrates', sq);
  const fat = per100(nu, 'fat', sq);
  // Tolak bila salah satu benar-benar tidak diketahui (jangan diisi 0).
  if (!name || !code || !kcal || !prot || !carb || !fat) return null;
  const vals = [kcal.v, prot.v, carb.v, fat.v];
  if (vals.some((x) => x < 0)) return null;
  if (kcal.v > 950 || prot.v + carb.v + fat.v > 105) return null; // data rusak
  if (!atwaterPlausible(kcal.v, prot.v, carb.v, fat.v, n(nu.alcohol_100g))) return null;

  const quantity = text(p.quantity);
  const servingSize = text(p.serving_size);
  const unitHint: 'ml' | 'g' | null = p.serving_quantity_unit === 'ml' ? 'ml' : p.serving_quantity_unit === 'g' ? 'g' : null;
  const units = [unitOf(quantity), unitHint, unitOf(servingSize)].filter(u => u !== null);
  // A liquid pack can contain a serving expressed by weight. Without density
  // there is no safe way to scale between the two.
  if (new Set(units).size > 1) return null;
  const basis = units[0] ?? 'g';
  if (basis === 'ml' && [quantity,servingSize].some(s=>
    unitOf(s.replace(/(?:ml|cl|dl|ltr|lt|liter|litre|fl\.?\s?oz|l)\b/gi,' '))==='g')) return null;
  const printedServing=packSize(servingSize,basis);
  if (sq !== null && printedServing !== null && Math.abs(sq-printedServing)>0.05) return null;
  const isMl = basis === 'ml';
  const brand = text(p.brands).split(',')[0]?.trim() || null;
  const pk = packSize(quantity, basis);
  const fromServing = [kcal, prot, carb, fat].some((x) => x.serving);
  const notes = [fromServing ? 'dihitung dari nilai per sajian' : '', fromKj ? 'energi dikonversi dari kJ' : ''].filter(Boolean);
  const round = (x: number) => Math.round(x * 10) / 10;
  return {
    id: `off-${code}`,
    n: name,
    m: brand,
    cat: 'Produk kemasan (Open Food Facts)',
    b: isMl ? 'ml' : 'g',
    kcal: round(kcal.v),
    p: round(prot.v),
    c: round(carb.v),
    f: round(fat.v),
    conf: 'C', src: 'off',
    v: 'kemasan',
    s: ['snack'],
    d: isMl ? 1 : 0,
    a: [code],
    rec: 0,
    sg: sq ?? 100,
    sl: sq ? `1 sajian (${servingSize || `${sq} ${isMl ? 'ml' : 'g'}`})` : `100 ${isMl ? 'ml' : 'g'}`,
    ...(pk && pk !== sq ? { pk } : {}),
    ref: `Open Food Facts (label kemasan${notes.length ? `; ${notes.join('; ')}` : ''})`,
  };
}

// ---------- Jaringan: timeout, retry, cooldown ----------

export type OffSourceId = 'search-a-licious' | 'off-id' | 'off-world';
export type OffFailReason = 'timeout' | 'network' | 'http' | 'rate_limit' | 'bad_response' | 'cooldown';

export interface OffSourceFailure {
  source: OffSourceId;
  reason: OffFailReason;
  status?: number;
}

export interface OffSearchResult {
  items: Food[];
  /** Query yang dipakai untuk `items` (bisa versi yang dipangkas). */
  query: string;
  /** Sumber yang berhasil merespons. */
  okSources: OffSourceId[];
  /** Sumber yang gagal/dilewati (dan tidak pernah berhasil) beserta alasannya. */
  failedSources: OffSourceFailure[];
  /** true bila diambil dari cache memori (tanpa permintaan baru). */
  cached: boolean;
  stale?: true;
}

export interface OffOptions {
  /** Timeout per permintaan (ms). Default 7000. */
  timeoutMs?: number;
  /** Jeda sebelum 1x ulang (ms). Default 700. */
  retryDelayMs?: number;
  /** Setelah ada hasil pertama, tunggu sumber lain paling sedikit selama ini (ms). Default 1200. */
  graceMs?: number;
  /** ...dan tidak berhenti sebelum selama ini sejak mulai (ms), supaya hasil lokal sempat masuk. Default 3000. */
  settleMs?: number;
  /** Jumlah hasil maksimum. Default 30. */
  maxResults?: number;
  /** Pakai cache 10 menit. Default true. */
  cache?: boolean;
  /** Pengganti fetch (untuk test). */
  fetch?: (url: string, init: { signal: AbortSignal; credentials?: RequestCredentials; referrerPolicy?: ReferrerPolicy; cache?: RequestCache; redirect?: RequestRedirect }) => Promise<Response>;
}

/** Error ramah (bahasa Indonesia) bila semua sumber Open Food Facts gagal. */
export class OffSearchError extends Error {
  readonly failures: OffSourceFailure[];
  constructor(message: string, failures: OffSourceFailure[]) {
    super(message);
    this.name = 'OffSearchError';
    this.failures = failures;
  }
}

class SourceError extends Error {
  constructor(
    readonly reason: OffFailReason,
    readonly status?: number,
    readonly retryAfterMs?: number,
  ) {
    super(reason);
  }
}

interface Opts {
  timeoutMs: number;
  retryDelayMs: number;
  graceMs: number;
  settleMs: number;
  maxResults: number;
  cache: boolean;
  fetch: (url: string, init: { signal: AbortSignal; credentials?: RequestCredentials; referrerPolicy?: ReferrerPolicy; cache?: RequestCache; redirect?: RequestRedirect }) => Promise<Response>;
}

function withDefaults(o: OffOptions = {}): Opts {
  return {
    timeoutMs: o.timeoutMs ?? 7000,
    retryDelayMs: o.retryDelayMs ?? 700,
    graceMs: o.graceMs ?? 1200,
    settleMs: o.settleMs ?? 3000,
    maxResults: o.maxResults ?? 30,
    cache: o.cache ?? true,
    // dibungkus: memanggil fetch sebagai method objek lain memicu "Illegal invocation" di browser
    fetch: o.fetch ?? ((url, init) => globalThis.fetch(url, init)),
  };
}

const CACHE_TTL = 10 * 60_000;
const CACHE_MAX = 60;
const COOLDOWN_MS = 60_000;
/** Batas sisi klien untuk pencarian lama (server: ±10 permintaan/menit per IP). */
const LEGACY_BUDGET = 8;

const state = {
  cache: new Map<string, { t: number; r: OffSearchResult }>(),
  cooldownUntil: new Map<OffSourceId, number>(),
  legacyCalls: [] as number[],
};

/** Kosongkan cache, cooldown, dan hitungan rate limit (untuk test). */
export function resetOffState(): void {
  state.cache.clear();
  state.cooldownUntil.clear();
  state.legacyCalls.length = 0;
}

function abortError(signal?: AbortSignal): unknown {
  const r = signal?.reason as unknown;
  if (r instanceof Error || (typeof DOMException !== 'undefined' && r instanceof DOMException)) return r;
  return new DOMException('Pencarian dibatalkan', 'AbortError');
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError(signal));
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(abortError(signal));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function retryAfterMs(r: Response): number | undefined {
  const h = r.headers?.get?.('retry-after');
  const s = h ? Number(h) : NaN;
  return Number.isFinite(s) && s >= 0 ? s * 1000 : undefined;
}

/** Satu permintaan JSON dengan timeout; signal pemanggil tetap bisa membatalkan. */
async function fetchOnce(url: string, signal: AbortSignal | undefined, o: Opts): Promise<unknown> {
  const ctl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctl.abort();
  }, o.timeoutMs);
  const onAbort = () => ctl.abort();
  if (signal?.aborted) ctl.abort();
  else signal?.addEventListener('abort', onAbort, { once: true });
  try {
    let r: Response;
    try {
      r = await o.fetch(url, { signal: ctl.signal, credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', redirect:'error' });
    } catch (e) {
      if (signal?.aborted) throw abortError(signal);
      if (timedOut) throw new SourceError('timeout');
      throw new SourceError('network');
    }
    if (r.status === 429) throw new SourceError('rate_limit', 429, retryAfterMs(r));
    if (!r.ok) throw new SourceError('http', r.status);
    try {
      return await r.json();
    } catch {
      if (signal?.aborted) throw abortError(signal);
      if (timedOut) throw new SourceError('timeout');
      throw new SourceError('bad_response', r.status);
    }
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/** fetchOnce + 1x ulang untuk 429/5xx/jaringan. Timeout tidak diulang (supaya tidak menunggu 2x7 detik). */
async function fetchJson(url: string, signal: AbortSignal | undefined, o: Opts): Promise<unknown> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fetchOnce(url, signal, o);
    } catch (e) {
      if (signal?.aborted) throw abortError(signal);
      if (!(e instanceof SourceError)) throw e;
      const retryable = e.reason === 'network' || e.reason === 'rate_limit' || (e.reason === 'http' && (e.status ?? 0) >= 500);
      if (attempt >= 1 || !retryable) throw e;
      let wait = o.retryDelayMs * (1 + Math.random() * 0.5);
      if (e.reason === 'rate_limit') {
        if (e.retryAfterMs !== undefined && e.retryAfterMs > 3000) throw e; // diminta menunggu lama: jangan memaksa
        wait = Math.max(wait, e.retryAfterMs ?? 0);
      }
      await sleep(wait, signal);
    }
  }
}

// ---------- Sumber pencarian ----------

const FIELDS =
  'code,product_name,product_name_id,generic_name,generic_name_id,brands,quantity,serving_size,serving_quantity,serving_quantity_unit,countries_tags,nutriments';

const enc = encodeURIComponent;

const legacyUrl = (host: 'id' | 'world', q: string) =>
  `https://${host}.openfoodfacts.org/cgi/search.pl?search_terms=${enc(q)}&search_simple=1&action=process&json=1&page_size=30&sort_by=unique_scans_n&fields=${FIELDS}`;

function asObj(d: unknown): Record<string, unknown> {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new SourceError('bad_response');
  return d as Record<string, unknown>;
}

function productsOf(list: unknown[]): OffProduct[] {
  return list
    .map((h) => {
      if (!h || typeof h !== 'object') return null;
      const src = (h as { _source?: unknown })._source;
      return (src && typeof src === 'object' ? src : h) as OffProduct;
    })
    .filter((x): x is OffProduct => x !== null);
}

/** Search-a-licious: { hits: [...] }; nama bisa string atau objek per bahasa. */
function parseSal(d: unknown): OffProduct[] {
  const o = asObj(d);
  const hits = Array.isArray(o.hits) ? o.hits : Array.isArray(o.products) ? o.products : null;
  if (!hits) throw new SourceError('bad_response');
  const products = productsOf(hits);
  // Bila hasil ada tapi tidak satu pun membawa data gizi, anggap gagal supaya cadangan (world) dipakai.
  if (products.length > 0 && products.every((p) => !p.nutriments || typeof p.nutriments !== 'object')) {
    throw new SourceError('bad_response');
  }
  return products;
}

/** API lama cgi/search.pl: { products: [...] }. */
function parseLegacy(d: unknown): OffProduct[] {
  const o = asObj(d);
  if (!Array.isArray(o.products)) throw new SourceError('bad_response');
  return productsOf(o.products);
}

interface SourceDef {
  url: (q: string) => string;
  parse: (d: unknown) => OffProduct[];
  /** Hasilnya khusus produk yang dijual di Indonesia. */
  indo: boolean;
  /** Pencarian lama (rate limit ketat). */
  legacy: boolean;
}

const SOURCES: Record<OffSourceId, SourceDef> = {
  'search-a-licious': {
    url: (q) => `https://search.openfoodfacts.org/search?q=${enc(q)}&langs=id,en&page_size=40&fields=${FIELDS}`,
    parse: parseSal,
    indo: false,
    legacy: false,
  },
  'off-id': { url: (q) => legacyUrl('id', q), parse: parseLegacy, indo: true, legacy: true },
  'off-world': { url: (q) => legacyUrl('world', q), parse: parseLegacy, indo: false, legacy: true },
};

/** Sumber cadangan yang langsung dijalankan bila sumber utama gagal. */
const FALLBACK: Partial<Record<OffSourceId, OffSourceId>> = { 'search-a-licious': 'off-world' };

type SourceOutcome =
  | { id: OffSourceId; ok: true; products: OffProduct[] }
  | { id: OffSourceId; ok: false; failure?: OffSourceFailure };

async function runSource(id: OffSourceId, q: string, signal: AbortSignal, o: Opts): Promise<SourceOutcome> {
  const def = SOURCES[id];
  const now = Date.now();
  if ((state.cooldownUntil.get(id) ?? 0) > now) return { id, ok: false, failure: { source: id, reason: 'cooldown' } };
  if (def.legacy) {
    while (state.legacyCalls.length && now - state.legacyCalls[0]! > 60_000) state.legacyCalls.shift();
    if (state.legacyCalls.length >= LEGACY_BUDGET) return { id, ok: false, failure: { source: id, reason: 'cooldown' } };
    state.legacyCalls.push(now);
  }
  try {
    const d = await fetchJson(def.url(q), signal, o);
    return { id, ok: true, products: def.parse(d) };
  } catch (e) {
    if (signal.aborted) return { id, ok: false }; // dibatalkan (pemanggil / sudah cukup hasil): bukan kegagalan
    if (e instanceof SourceError) {
      if (e.reason === 'rate_limit') state.cooldownUntil.set(id, Date.now() + Math.min(5 * COOLDOWN_MS, Math.max(COOLDOWN_MS, e.retryAfterMs ?? 0)));
      return { id, ok: false, failure: { source: id, reason: e.reason, ...(e.status ? { status: e.status } : {}) } };
    }
    return { id, ok: false, failure: { source: id, reason: 'bad_response' } };
  }
}

interface WaveResult {
  products: { p: OffProduct; source: OffSourceId }[];
  ok: OffSourceId[];
  failures: OffSourceFailure[];
}

/**
 * Jalankan beberapa sumber paralel. Selesai bila semua sudah menjawab, atau bila sudah ada hasil dan
 * masa tunggu (graceMs, minimal settleMs sejak mulai) habis — sisa permintaan dibatalkan.
 */
function runWave(q: string, ids: OffSourceId[], signal: AbortSignal | undefined, o: Opts): Promise<WaveResult> {
  const waveCtl = new AbortController();
  const started = Date.now();
  const outcomes: SourceOutcome[] = [];
  const begun = new Set<OffSourceId>();
  return new Promise<WaveResult>((resolve, reject) => {
    let pending = 0;
    let done = false;
    let grace: ReturnType<typeof setTimeout> | undefined;
    const cleanup = () => {
      done = true;
      if (grace) clearTimeout(grace);
      signal?.removeEventListener('abort', onAbort);
      waveCtl.abort();
    };
    const finish = () => {
      if (done) return;
      cleanup();
      const order = (id: OffSourceId) => (['search-a-licious', 'off-id', 'off-world'] as OffSourceId[]).indexOf(id);
      const oks = outcomes.filter((x): x is Extract<SourceOutcome, { ok: true }> => x.ok).sort((a, b) => order(a.id) - order(b.id));
      resolve({
        products: oks.flatMap((x) => x.products.map((p) => ({ p, source: x.id }))),
        ok: oks.map((x) => x.id),
        failures: outcomes.flatMap((x) => (!x.ok && x.failure ? [x.failure] : [])),
      });
    };
    const onAbort = () => {
      if (done) return;
      cleanup();
      reject(abortError(signal));
    };
    const start = (id: OffSourceId) => {
      if (begun.has(id)) return;
      begun.add(id);
      pending += 1;
      void runSource(id, q, waveCtl.signal, o).then((res) => {
        if (done) return;
        outcomes.push(res);
        pending -= 1;
        const fb = FALLBACK[id];
        if (!res.ok && res.failure && fb && !begun.has(fb)) start(fb);
        if (res.ok && res.products.length > 0 && !grace) {
          grace = setTimeout(finish, Math.max(o.graceMs, started + o.settleMs - Date.now()));
        }
        if (pending === 0) finish();
      });
    };
    if (signal?.aborted) {
      reject(abortError(signal));
      return;
    }
    signal?.addEventListener('abort', onAbort, { once: true });
    for (const id of ids) start(id);
  });
}

// ---------- Query, peringkat, API publik ----------

const QUERY_NOISE = new Set([
  'rasa', 'ukuran', 'size', 'pcs', 'pc', 'buah', 'biji', 'porsi', 'bungkus', 'bks', 'kemasan', 'pack', 'pak', 'isi',
  'varian', 'flavor', 'flavour', 'level', 'dan', 'dengan', 'botol', 'kaleng', 'sachet', 'renceng', 'gram', 'gr', 'g',
  'kg', 'ml', 'l', 'lt', 'ltr', 'liter', 'litre', 'cl', 'x',
]);

/**
 * Variasi query untuk percobaan berurutan (maks 3): query asli (dinormalisasi), versi dipangkas
 * (tanpa "rasa", "ukuran", angka gram/ml, "pcs", "level N", dst.), lalu 2 kata kunci pertama.
 */
export function offQueryVariants(query: string): string[] {
  const base = normalize(query);
  if (!base) return [];
  const words = base.split(' ');
  const kept: string[] = [];
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i]!;
    if (w === 'level' && /^\d+$/.test(words[i + 1] ?? '')) {
      i += 1;
      continue;
    }
    if (/^\d/.test(w) || QUERY_NOISE.has(w)) continue; // angka, "250ml", "68g", "2x", kata umum
    kept.push(w);
  }
  const out = [base];
  const trimmed = kept.join(' ');
  if (trimmed && !out.includes(trimmed)) out.push(trimmed);
  const two = kept.slice(0, 2).join(' ');
  if (kept.length > 2 && !out.includes(two)) out.push(two);
  return out.slice(0, 3);
}

function isIndonesian(p: OffProduct, source: OffSourceId): boolean {
  const tags = p.countries_tags;
  const list = Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',') : null;
  if (list) return list.some((t) => String(t).trim().toLowerCase() === 'en:indonesia');
  return SOURCES[source].indo;
}

/** 0..~1.15: seberapa cocok nama + merek dengan kata-kata query. */
function matchScore(qTokens: string[], f: Food): number {
  if (qTokens.length === 0) return 0;
  const hay = normalize(`${f.n} ${f.m ?? ''}`);
  const words = hay.split(' ');
  let s = 0;
  for (const t of qTokens) {
    if (words.includes(t)) s += 1;
    else if (words.some((w) => w.startsWith(t))) s += 0.7;
    else if (hay.includes(t)) s += 0.4;
  }
  return s / qTokens.length + (hay.startsWith(qTokens[0]!) ? 0.15 : 0);
}

const codeKey = (code: string) => code.replace(/\D/g, '').replace(/^0+/, '') || code;

/** Gabung, dedupe per barcode, urutkan (produk Indonesia & nama paling cocok di atas), batasi. */
export function rankOffProducts(
  products: { p: OffProduct; source: OffSourceId }[],
  query: string,
  max = 30,
): Food[] {
  const qTokens = normalize(query).split(' ').filter((t) => t.length >= 2);
  const byCode = new Map<string, { f: Food; indo: boolean; order: number }>();
  let order = 0;
  for (const { p, source } of products) {
    const f = offToFood(p);
    if (!f) continue;
    const key = codeKey(String(p.code));
    const indo = isIndonesian(p, source);
    const prev = byCode.get(key);
    if (prev) {
      prev.indo ||= indo;
      continue;
    }
    byCode.set(key, { f, indo, order: order++ });
  }
  return [...byCode.values()]
    .map((x) => ({ ...x, s: 10 * matchScore(qTokens, x.f) + (x.indo ? 5 : 0) }))
    .sort((a, b) => b.s - a.s || a.order - b.order)
    .slice(0, max)
    .map((x) => x.f);
}

function friendlyMessage(f: OffSourceFailure[]): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'Tidak ada koneksi internet. Pencarian online butuh internet — coba lagi setelah tersambung.';
  }
  if (f.length && f.every((x) => x.reason === 'rate_limit' || x.reason === 'cooldown')) {
    return 'Open Food Facts sedang membatasi jumlah pencarian. Tunggu sekitar 1 menit, lalu coba lagi.';
  }
  if (f.length && f.every((x) => x.reason === 'timeout')) {
    return 'Open Food Facts terlalu lama merespons. Coba lagi sebentar lagi.';
  }
  if (f.length && f.every((x) => x.reason === 'network')) {
    return 'Gagal terhubung ke Open Food Facts. Periksa koneksi internet, lalu coba lagi.';
  }
  if (f.some(x=>x.reason==='bad_response')) return 'Format data produk tidak dapat dibaca. Cek label produk.';
  if (f.some(x=>x.status===403||x.status===401)) return 'Akses sumber produk ditolak. Gunakan katalog lokal atau label.';
  if (f.some(x=>x.status===400)) return 'Permintaan ditolak. Coba nama produk yang lebih singkat.';
  return 'Pencarian online (Open Food Facts) sedang gangguan. Coba lagi sebentar lagi, atau buat makanan sendiri dari label kemasan.';
}

/**
 * Cari produk kemasan di Open Food Facts dari beberapa sumber sekaligus.
 * Tidak melempar error selama minimal satu sumber berhasil; melempar `OffSearchError` (pesan
 * bahasa Indonesia) bila semua gagal, atau error AbortError bila `signal` dibatalkan.
 */
export async function searchOffDetailed(query: string, signal?: AbortSignal, opts?: OffOptions): Promise<OffSearchResult> {
  const o = withDefaults(opts);
  const variants = offQueryVariants(query);
  if (variants.length === 0) return { items: [], query: '', okSources: [], failedSources: [], cached: false };
  const key = variants[0]!;
  const hit = o.cache ? state.cache.get(key) : undefined;
  if (signal?.aborted) throw abortError(signal);
  if (hit && Date.now() - hit.t < CACHE_TTL) return { ...hit.r, cached: true };

  let ids: OffSourceId[] = ['search-a-licious', 'off-id'];
  const failures: OffSourceFailure[] = [];
  const okAll = new Set<OffSourceId>();
  let result: OffSearchResult | null = null;
  for (const v of variants) {
    if (signal?.aborted) throw abortError(signal);
    const wave = await runWave(v, ids, signal, o);
    failures.push(...wave.failures);
    for (const id of wave.ok) okAll.add(id);
    const items = rankOffProducts(wave.products, query, o.maxResults);
    result = { items, query: v, okSources: [], failedSources: [], cached: false };
    // Berhenti bila ada hasil, atau bila semua sumber gagal (mengulang hanya memperparah rate limit).
    if (items.length > 0 || wave.ok.length === 0) break;
    ids = wave.ok;
  }
  if (signal?.aborted) throw abortError(signal);
  // Keep only public product metadata in the current tab, never extend stale TTL on failure.
  if (!okAll.size && hit?.r.items.length && Date.now()-hit.t < 24*60*60_000) {
    return {...hit.r,cached:true,stale:true,okSources:[],failedSources:failures};
  }
  if (okAll.size === 0) throw new OffSearchError(friendlyMessage(failures), failures);
  const failedBy = new Map<OffSourceId, OffSourceFailure>();
  for (const f of failures) if (!okAll.has(f.source)) failedBy.set(f.source, f);
  const final: OffSearchResult = { ...result!, okSources: [...okAll], failedSources: [...failedBy.values()] };
  // Hasil kosong karena sebagian sumber gagal tidak di-cache, supaya "coba lagi" benar-benar mencoba lagi.
  if (o.cache && (final.items.length > 0 || final.failedSources.length === 0)) {
    state.cache.set(key, { t: Date.now(), r: final });
    if (state.cache.size > CACHE_MAX) state.cache.delete(state.cache.keys().next().value!);
  }
  return final;
}

/** Versi ringkas yang dipakai UI: hanya daftar makanan. */
export async function searchOff(query: string, signal?: AbortSignal): Promise<Food[]> {
  return (await searchOffDetailed(query, signal)).items;
}

export interface OffBarcodeResult {
  food: Food | null;
  /** found = data gizi lengkap; incomplete = produk ada tapi gizinya kurang; not_found; invalid = barcode < 8 digit. */
  status: 'found' | 'incomplete' | 'not_found' | 'invalid';
  source?: OffSourceId;
}

/**
 * Cari satu barcode: world.openfoodfacts.org dulu, lalu id.openfoodfacts.org bila world gagal
 * (timeout/5xx/jaringan). "Tidak ditemukan" dari world tidak diulang (database-nya sama).
 * Melempar `OffSearchError` bila kedua server gagal.
 */
export async function lookupBarcodeDetailed(code: string, signal?: AbortSignal, opts?: OffOptions): Promise<OffBarcodeResult> {
  const o = withDefaults(opts);
  const clean = code.replace(/\D/g, '');
  if (clean.length < 8) return { food: null, status: 'invalid' };
  const failures: OffSourceFailure[] = [];
  for (const [host, source] of [['world', 'off-world'], ['id', 'off-id']] as const) {
    try {
      const d = asObj(await fetchJson(`https://${host}.openfoodfacts.org/api/v2/product/${clean}.json?fields=${FIELDS}`, signal, o));
      const st = d.status;
      const product = d.product && typeof d.product === 'object' ? (d.product as OffProduct) : null;
      if (!product || st === 0 || st === '0' || st === 'failure') return { food: null, status: 'not_found', source };
      const food = offToFood({ ...product, code: product.code ?? clean });
      return { food, status: food ? 'found' : 'incomplete', source };
    } catch (e) {
      if (signal?.aborted) throw abortError(signal);
      if (e instanceof SourceError && e.reason === 'http' && e.status === 404) return { food: null, status: 'not_found', source };
      failures.push({ source, reason: e instanceof SourceError ? e.reason : 'bad_response', ...(e instanceof SourceError && e.status ? { status: e.status } : {}) });
    }
  }
  throw new OffSearchError(friendlyMessage(failures), failures);
}

export async function lookupBarcode(code: string, signal?: AbortSignal): Promise<Food | null> {
  return (await lookupBarcodeDetailed(code, signal)).food;
}
