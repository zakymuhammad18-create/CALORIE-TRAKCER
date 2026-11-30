/**
 * Orkestrasi "Hasil online" di layar Catat makanan — fungsi murni (tanpa I/O) supaya bisa dites:
 * kapan pencarian online dipicu, penggabungan + dedupe hasil 3 sumber terhadap hasil lokal,
 * label sumber per item, dan teks koreksi ejaan.
 *
 * Sumber:
 * - `community` — tabel Supabase `community_foods` (hanya mode akun), paling cepat.
 * - `off`       — Open Food Facts (produk kemasan), dipanggil dari browser.
 * - `web`       — Netlify Function food-search (Gemini + Google Search), paling lambat & pakai kuota.
 */
import { type Confidence, type Food, FUZZY_MIN_RESULTS, normalize } from './foods';

export type OnlineSourceId = 'community' | 'off' | 'web';

/** Urutan tampil dan urutan prioritas saat dedupe (bila tingkat keyakinan sama). */
export const ONLINE_SOURCES: OnlineSourceId[] = ['community', 'off', 'web'];

/** Jeda ketik sebelum komunitas + Open Food Facts dicari otomatis. */
export const AUTO_DELAY_MS = 900;
/** Jeda ketik sebelum pencarian web otomatis (lebih lama: hemat kuota Gemini). */
export const WEB_DELAY_MS = 1200;
/** Minimal panjang query (q.trim()) untuk pencarian otomatis. */
export const AUTO_MIN_CHARS = 3;
/** Minimal jumlah huruf/angka untuk pencarian web otomatis. */
export const WEB_MIN_LETTERS = 4;
/** Minimal panjang query untuk tombol manual "Cari online". */
export const MANUAL_MIN_CHARS = 2;

export type OnlinePlan = Record<OnlineSourceId, boolean>;

const NONE: OnlinePlan = { community: false, off: false, web: false };

/** Jumlah huruf/angka di query (spasi & tanda baca tidak dihitung). */
export function queryLetters(q: string): number {
  return normalize(q).replace(/ /g, '').length;
}

export interface AutoPlanInput {
  /** Tab aktif di layar Catat ('cari', 'ai', 'terakhir', ...). */
  view: string;
  q: string;
  /** Jumlah hasil lokal yang cocok persis (SearchResult.exact). */
  exact: number;
  /**
   * Jumlah hasil yang cocok penuh setelah koreksi ejaan (SearchResult.corrected). Hanya memengaruhi web:
   * "nasi gorng" yang sudah ketemu puluhan "nasi goreng" lokal tidak perlu menghabiskan kuota Gemini.
   */
  corrected?: number;
  /** Mode akun (api.canShare). Mode lokal: komunitas & web dilewati. */
  canShare: boolean;
}

/**
 * Sumber mana yang dicari otomatis. Hanya di tab 'cari', q.trim() >= 3 huruf, dan hasil lokal persis
 * kurang dari FUZZY_MIN_RESULTS. Web (pakai kuota) baru otomatis bila query >= 4 huruf/angka DAN
 * hasil persis + hasil koreksi ejaan juga masih kurang dari FUZZY_MIN_RESULTS.
 * Mode lokal: komunitas & web tidak dipanggil (web butuh login → UI menampilkan ajakan masuk).
 */
export function autoPlan(i: AutoPlanInput): OnlinePlan {
  if (i.view !== 'cari' || i.q.trim().length < AUTO_MIN_CHARS || i.exact >= FUZZY_MIN_RESULTS) return NONE;
  const web = i.canShare && queryLetters(i.q) >= WEB_MIN_LETTERS && i.exact + (i.corrected ?? 0) < FUZZY_MIN_RESULTS;
  return { community: i.canShare, off: true, web };
}

/** Tombol manual "Cari online": semua sumber yang mungkin, selama q.trim() >= 2 huruf. */
export function manualPlan(q: string, canShare: boolean): OnlinePlan {
  if (q.trim().length < MANUAL_MIN_CHARS || queryLetters(q) < 2) return NONE;
  return { community: canShare, off: true, web: canShare };
}

/**
 * Kunci pembanding nama+merek. Merek yang ditulis di awal/akhir nama dibuang dari nama, supaya
 * "KFC Original Recipe" (m: KFC) dan "Original Recipe" (m: KFC) dianggap sama.
 */
export function foodKey(f: Pick<Food, 'n' | 'm'>): string {
  let n = normalize(f.n);
  const m = normalize(f.m ?? '');
  if (m && n !== m) {
    if (n.startsWith(`${m} `)) n = n.slice(m.length + 1);
    else if (n.endsWith(` ${m}`)) n = n.slice(0, -(m.length + 1));
  }
  return `${n}|${m}`;
}

const CONF_RANK: Record<Confidence, number> = { A: 0, B: 1, C: 2, E: 3, U: 4, AI: 5 };
const rank = (f: Food) => (f.kcal === null ? 9 : f.conf ? CONF_RANK[f.conf] : 6);

export interface MergedOnline {
  /** Hasil per sumber setelah dedupe (urutan asli tiap sumber dipertahankan). */
  items: Record<OnlineSourceId, Food[]>;
  /** Berapa item tiap sumber yang disembunyikan karena sudah ada (di hasil lokal atau sumber lain). */
  hidden: Record<OnlineSourceId, number>;
}

/**
 * Gabungkan hasil online dan buang duplikat:
 * - terhadap hasil lokal (id sama, atau nama+merek sama dan item lokal punya data gizi);
 * - antar sumber online: yang tingkat keyakinannya lebih baik menang (A > B > C > E > U > AI),
 *   bila sama, sumber yang lebih dulu di ONLINE_SOURCES (komunitas → OFF → web) menang;
 * - di dalam satu sumber: kemunculan pertama menang.
 */
export function mergeOnline(local: Food[], results: Partial<Record<OnlineSourceId, Food[]>>): MergedOnline {
  const localIds = new Set<string>();
  const localKeys = new Set<string>();
  for (const f of local) {
    localIds.add(f.id);
    if (f.id.startsWith('c-')) localIds.add(f.id.slice(2)); // salinan komunitas dari item yang sama
    if (f.kcal !== null) localKeys.add(foodKey(f));
  }
  const isLocal = (f: Food) =>
    localIds.has(f.id) || (f.id.startsWith('c-') && localIds.has(f.id.slice(2))) || localKeys.has(foodKey(f));

  // Pemenang per kunci di antara semua sumber online.
  const best = new Map<string, { src: OnlineSourceId; idx: number; r: number }>();
  for (const src of ONLINE_SOURCES) {
    (results[src] ?? []).forEach((f, idx) => {
      if (isLocal(f)) return;
      const k = foodKey(f);
      const cur = best.get(k);
      const r = rank(f);
      if (!cur || r < cur.r) best.set(k, { src, idx, r });
    });
  }
  const items = { community: [], off: [], web: [] } as Record<OnlineSourceId, Food[]>;
  const hidden = { community: 0, off: 0, web: 0 } as Record<OnlineSourceId, number>;
  for (const src of ONLINE_SOURCES) {
    (results[src] ?? []).forEach((f, idx) => {
      const b = best.get(foodKey(f));
      if (!isLocal(f) && b && b.src === src && b.idx === idx) items[src].push(f);
      else hidden[src] += 1;
    });
  }
  return { items, hidden };
}

export interface SourceTag {
  text: string;
  /** true = angka dari sumber resmi (label/situs brand). */
  official: boolean;
}

/** Ambil "kfc.co.id" dari ref "Resmi: kfc.co.id; keyakinan tinggi. ..." */
function refHost(ref: string | undefined, prefix: RegExp): string | null {
  const m = prefix.exec(ref ?? '');
  const host = m?.[1]?.trim();
  return host ? host.slice(0, 40) : null;
}

/**
 * Label sumber kecil di bawah nama item online, mis. "Resmi · kfc.co.id", "Estimasi AI",
 * "Label kemasan · Open Food Facts", "Komunitas · label kemasan".
 */
export function onlineSourceTag(f: Food, src: OnlineSourceId): SourceTag {
  if (src === 'off') return { text: 'Label kemasan · Open Food Facts', official: true };
  if (src === 'community') {
    const id = f.id.startsWith('c-') ? f.id.slice(2) : f.id;
    const origin = id.startsWith('off-') ? 'label kemasan'
      : id.startsWith('web-') ? 'estimasi web'
      : id.startsWith('ai-') || f.conf === 'AI' ? 'estimasi AI'
      : id.startsWith('u-') ? 'buatan pengguna'
      : null;
    return { text: origin ? `Komunitas · ${origin}` : 'Komunitas', official: false };
  }
  if (f.conf === 'A') {
    const host = refHost(f.ref, /^Resmi:\s*([^;]+)/);
    return { text: host ? `Resmi · ${host}` : 'Resmi', official: true };
  }
  const host = refHost(f.ref, /^Estimasi AI dari\s*([^;]+)/);
  if (host) return { text: `Estimasi AI · rujukan ${host}`, official: false };
  return { text: /dekomposisi/i.test(f.ref ?? '') ? 'Estimasi AI · hitung per bahan' : 'Estimasi AI', official: false };
}

/**
 * Query setelah koreksi ejaan, untuk teks "Menampilkan hasil untuk “nasi goreng”".
 * Tiap kata yang punya koreksi diganti dengan koreksi pertamanya. '' bila tidak ada yang berubah.
 */
export function correctedQuery(q: string, corrections: { from: string; to: string }[]): string {
  if (!corrections.length) return '';
  const words = normalize(q).split(' ').filter(Boolean);
  let changed = false;
  const out = words.map((w) => {
    const c = corrections.find((x) => x.from === w);
    if (!c || c.to === w) return w;
    changed = true;
    return c.to;
  });
  return changed ? out.join(' ') : '';
}

/** Dibatalkan (AbortController) — bukan kegagalan, jangan ditampilkan. */
export function isAbortError(e: unknown): boolean {
  return !!e && typeof e === 'object' && (e as { name?: unknown }).name === 'AbortError';
}

/** Pesan error pencarian web yang artinya "belum masuk / sesi habis" (401). */
export function isLoginError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  return /\bmasuk\b|\blogin\b/i.test(msg);
}

export interface RememberDeps {
  /** Apakah id ini sudah ada di makanan yang termuat (database, makanan pengguna, komunitas). */
  isKnown: (id: string) => boolean;
  saveCustomFood: (f: Food) => Promise<void>;
  shareFood: (f: Food, source: 'off' | 'ai') => void;
}

export type RememberResult = 'saved' | 'skipped' | 'failed';

/**
 * Simpan salinan item online yang dipilih ke makanan pengguna + bagikan ke `community_foods`:
 * - Open Food Facts (`off-`) → source 'off';
 * - estimasi web tanpa Google Search (`web-e-`, sama dengan isShareableWebFood) → source 'ai';
 * - hasil grounded (`web-g-`) dan lainnya → tidak disimpan/dibagikan.
 * Dilewati bila item sudah dikenal, atau salinan komunitasnya (`c-<id>`) sudah ada: artinya pengguna lain
 * sudah menyimpan id yang sama, dan `custom_foods.id` adalah kunci global → upsert akan ditolak RLS.
 * TIDAK PERNAH melempar: gagal menyimpan salinan tidak boleh menggagalkan pencatatan makan.
 */
export async function rememberOnlineFood(food: Food, deps: RememberDeps): Promise<RememberResult> {
  if (deps.isKnown(food.id) || deps.isKnown(`c-${food.id}`.slice(0, 80))) return 'skipped';
  let copy: Food;
  let source: 'off' | 'ai';
  if (food.id.startsWith('off-')) {
    copy = food;
    source = 'off';
  } else if (food.id.startsWith('web-e-')) {
    copy = { ...food, cat: 'Dari pengguna (web)' };
    source = 'ai';
  } else {
    return 'skipped';
  }
  try {
    await deps.saveCustomFood({ ...copy, custom: 1 });
  } catch {
    return 'failed';
  }
  deps.shareFood(copy, source);
  return 'saved';
}
