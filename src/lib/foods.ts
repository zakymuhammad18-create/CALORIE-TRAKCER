/** Database makanan: tipe, pemuatan, pencarian, dan perhitungan gizi per jumlah. */

export type Basis = 'g' | 'ml' | 'porsi';
export type Venue = 'kakilima' | 'warteg' | 'padang' | 'merchant' | 'kemasan' | 'masak' | 'umum';
export type Slot = 'sarapan' | 'snack' | 'utama';
/**
 * A = data resmi (merchant/label/USDA), B = dihitung dari resep/bahan,
 * C = estimasi referensi, E = estimasi dari menu bernama sama di gerai yang sama,
 * U = diisi pengguna, null = gizi belum tersedia.
 */
export type Confidence = 'A' | 'B' | 'C' | 'E' | 'AI' | 'U';

export interface Food {
  id: string;
  n: string;
  m: string | null;
  cat: string;
  b: Basis;
  /** Gizi per 100 g/ml (b = g/ml) atau per 1 porsi (b = porsi). */
  kcal: number | null;
  p: number | null;
  c: number | null;
  f: number | null;
  conf: Confidence | null;
  v: Venue;
  s: Slot[];
  d: 0 | 1;
  a: string[];
  rec: 0 | 1;
  /** Berat porsi acuan (g/ml). */
  sg?: number;
  /** Label porsi acuan. */
  sl: string;
  /** 1 = porsi acuan adalah perkiraan umum, bukan data resmi. */
  se?: 1;
  /** Isi satu kemasan (g/ml). */
  pk?: number;
  /** Satuan rumah tangga (makanan inti). */
  u?: { l: string; g: number }[];
  /** Dasar estimasi. */
  ref?: string;
  /** 1 = sebagian makro dihitung otomatis dari sisa energi */
  mx?: 1;
  /** asal data tambahan */
  src?: 'usda' | 'extra' | 'off' | 'community';
  core?: 1;
  /** Makanan buatan pengguna. */
  custom?: 1;
  /** User-confirmed label, never substituted with recipe or adjustment. */
  labelVerified?: true;
}

export interface Nutrients {
  kcal: number;
  p: number;
  c: number;
  f: number;
}

export const ZERO: Nutrients = { kcal: 0, p: 0, c: 0, f: 0 };

export const CONF_LABEL: Record<Confidence, string> = {
  A: 'Data resmi',
  B: 'Dihitung dari resep',
  C: 'Estimasi referensi',
  E: 'Estimasi menu serupa',
  AI: 'Estimasi AI',
  U: 'Diisi sendiri',
};

export const VENUE_LABEL: Record<Venue, string> = {
  kakilima: 'Kaki lima',
  warteg: 'Warteg',
  padang: 'Padang',
  merchant: 'Restoran / mall',
  kemasan: 'Minimarket',
  masak: 'Masak sendiri',
  umum: 'Warung / rumahan',
};

export function hasNutrition(f: Food): boolean {
  return f.kcal !== null;
}

/** Satu pilihan jumlah di form catat. */
export interface PortionOption {
  id: string;
  label: string;
  /** Jumlah dalam basis makanan: gram/ml, atau jumlah porsi bila b = porsi. */
  amount: number;
}

export function portionOptions(f: Food): PortionOption[] {
  if (f.b === 'porsi') {
    return [
      { id: 'p1', label: f.sl, amount: 1 },
      { id: 'p05', label: '½ porsi', amount: 0.5 },
      { id: 'p15', label: '1½ porsi', amount: 1.5 },
      { id: 'p2', label: '2 porsi', amount: 2 },
    ];
  }
  const out: PortionOption[] = [];
  if (f.u) { for (const [i, u] of f.u.entries()) if (Number.isFinite(u.g) && u.g > 0) out.push({ id: `u${i}`, label: u.l, amount: u.g }); }
  else if (f.sg && Number.isFinite(f.sg) && f.sg > 0) out.push({ id: 'sg', label: f.sl, amount: f.sg });
  if (f.pk && Number.isFinite(f.pk) && f.pk > 0 && f.pk !== f.sg) out.push({ id: 'pk', label: `1 kemasan (${f.pk} ${f.b})`, amount: f.pk });
  if (!out.some((o) => o.amount === 100)) out.push({ id: '100', label: `100 ${f.b}`, amount: 100 });
  return out;
}

type NutritionInput = Pick<Food, 'b' | 'kcal' | 'p' | 'c' | 'f'> & { conf?: Food['conf'] };
export type MeasuredNutrition = { kcal: number; p: number | null; c: number | null; f: number | null };

/** No adjustment to labels or estimates. A calibrated estimate policy needs separate validation. */
export function nutrientsFor(f: NutritionInput, amount: number): MeasuredNutrition | null {
  if (!Number.isFinite(amount) || amount <= 0 || !['porsi', 'g', 'ml'].includes(f.b)) return null;
  const k = f.b === 'porsi' ? amount : amount / 100;
  const scaled = (value: number | null) =>
    typeof value === 'number' && value >= 0 && Number.isFinite(value * k) ? value * k : null;
  const kcal = scaled(f.kcal);
  return kcal === null ? null : { kcal, p: scaled(f.p), c: scaled(f.c), f: scaled(f.f) };
}

/** The existing diary schema needs four numbers. Never substitute zero for missing data. */
/** Convert only within matching units; require actual mass/volume per serving or density. */
export function measuredForUnit(f: NutritionInput & { sg?: number }, amount: number, unit: Basis, densityGPerMl?: number): MeasuredNutrition | null {
  if (!Number.isFinite(amount) || amount <= 0 || !['g','ml','porsi'].includes(unit)) return null;
  if (unit === f.b) return nutrientsFor(f, amount);
  if (unit === 'porsi' && (f.b === 'g' || f.b === 'ml') && f.sg && Number.isFinite(f.sg) && f.sg > 0) return nutrientsFor(f, amount * f.sg);
  if ((unit === 'g' && f.b === 'ml') || (unit === 'ml' && f.b === 'g')) {
    if (!densityGPerMl || !Number.isFinite(densityGPerMl) || densityGPerMl <= 0) return null;
    return nutrientsFor(f, unit === 'ml' ? amount * densityGPerMl : amount / densityGPerMl);
  }
  return null;
}

export function completeNutrientsFor(f: NutritionInput, amount: number): Nutrients | null {
  const n = nutrientsFor(f, amount);
  if (!n || n.p === null || n.c === null || n.f === null) return null;
  return { kcal: n.kcal, p: n.p, c: n.c, f: n.f };
}

export function validOptionalNutrient(value: string): boolean {
  return !value.trim() || readLabelNumber(value) !== null;
}

export function readLabelNumber(value: string): number | null {
  const raw = value.trim().replace(',', '.');
  if (!/^(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}


/** Strict parser: a missing field is unknown, an explicit zero is known. */
export function persistedNutrient(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
  if (typeof value !== 'string') return null;
  return readLabelNumber(value);
}

export function addMeasured(a: MeasuredNutrition, b: MeasuredNutrition): MeasuredNutrition {
  const sum = (x: number | null, y: number | null) => x === null || y === null ? null : x + y;
  return { kcal: a.kcal + b.kcal, p: sum(a.p,b.p), c: sum(a.c,b.c), f: sum(a.f,b.f) };
}

/** Sum known observations, separately count unknowns. Never present a subtotal as complete. */
export function aggregateNutrition(rows: readonly MeasuredNutrition[]) {
  const totals = { ...ZERO };
  const missing = { p: 0, c: 0, f: 0 };
  for (const row of rows) {
    totals.kcal += row.kcal;
    for (const key of ['p','c','f'] as const) {
      const value = persistedNutrient(row[key]);
      if (value === null) missing[key]++;
      else totals[key] += value;
    }
  }
  return { ...totals, totals, missing, rowCount: rows.length };
}

export function formatKnown(value: number, missing: number, digits = 1): string {
  return missing ? (value === 0 ? '— (belum lengkap)' : fmt(value, digits) + ' + ?') : fmt(value, digits);
}

/** Preserve per-entry values by rounding only final snapshot values. */
export function roundMeasured(n: MeasuredNutrition): MeasuredNutrition {
  const round = (x: number | null) => x === null ? null : Math.round(x * 10) / 10;
  return { kcal: round(n.kcal)!, p: round(n.p), c: round(n.c), f: round(n.f) };
}

export function addN(a: Nutrients, b: Nutrients): Nutrients {
  return { kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f };
}

export function formatAmount(f: Pick<Food, 'b'>, amount: number): string {
  if (f.b === 'porsi') return `${fmt(amount)} porsi`;
  return `${fmt(amount)} ${f.b}`;
}

export function fmt(x: number | null, digits = 1): string {
  if (x === null || !Number.isFinite(x)) return "—";
  const r = Math.round(x * 10 ** digits) / 10 ** digits;
  return r.toLocaleString('id-ID', { maximumFractionDigits: digits });
}

// ---------- Pencarian ----------

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Ejaan/sebutan sehari-hari -> istilah di database. Satu kata query dianggap cocok bila
 * kata itu sendiri ATAU salah satu sinonimnya ada di kunci item (substring).
 * Sinonim tidak berantai (A -> B tidak otomatis memakai sinonim B).
 * Dipakai di semua tahap pencarian, jadi hanya berisi varian ejaan/singkatan yang aman.
 */
const SYNONYMS: Record<string, string[]> = {
  mekdi: ['mcdonald'],
  mcd: ['mcdonald'],
  mcdonalds: ['mcdonald'],
  kfc: ['kfc'],
  jco: ['jco', 'j co'],
  telor: ['telur'],
  telur: ['telur', 'telor'],
  indomi: ['indomie'],
  aqua: ['air mineral'],
  es: ['es', 'iced'],
  kopi: ['kopi', 'coffee'],
  capucino: ['capucino', 'cappuccino', 'cappucino'],
  cappucino: ['cappucino', 'cappuccino', 'capucino'],
  cappuccino: ['cappuccino', 'cappucino', 'capucino'],
  ayam: ['ayam', 'chicken'],
  sapi: ['sapi', 'beef'],
  mie: ['mie', 'mi', 'noodle'],
  mi: ['mie', 'mi'],
  bakmi: ['bakmi', 'bakmie'],
  bakmie: ['bakmie', 'bakmi'],
  nasgor: ['nasi goreng'],
  migor: ['mie goreng'],
  goreng: ['goreng', 'fried'],
  bakwan: ['bakwan', 'bala bala'],
  gorengan: ['gorengan', 'bakwan', 'tahu goreng', 'tempe goreng', 'pisang goreng'],
  geprek: ['geprek'],
  starbak: ['starbucks'],
  sbux: ['starbucks'],
  boba: ['boba', 'bubble'],
  cokelat: ['chocolate', 'choco', 'coklat', 'cocoa'],
  coklat: ['cokelat', 'chocolate', 'choco', 'cocoa'],
  choco: ['chocolate', 'cokelat', 'coklat'],
  chocolate: ['cokelat', 'coklat', 'choco'],
  kue: ['cake', 'kek'],
  cake: ['kue', 'bolu'],
  roti: ['bread', 'bun'],
  susu: ['milk'],
  keju: ['cheese'],
  cheese: ['keju'],
  teh: ['tea'],
  jus: ['juice'],
  krim: ['cream'],
  fcm: ['fried chicken master'],
  hokben: ['hoka hoka bento'],
  naspad: ['nasi padang'],
  martabak: ['martabak', 'terang bulan'],
};

/**
 * Padanan bahasa Inggris <-> Indonesia yang HANYA dipakai di tahap 2 (hasil persis < FUZZY_MIN_RESULTS).
 * Kata Inggris seperti "chicken"/"coffee" sudah banyak di database (menu gerai), jadi memperluasnya
 * di tahap 1 akan mengacak urutan hasil yang sudah bagus; di tahap 2 ia membantu query campuran
 * seperti "chicken geprek" atau "fried rice".
 */
const FALLBACK_SYNONYMS: Record<string, string[]> = {
  coffee: ['kopi'],
  chicken: ['ayam'],
  beef: ['sapi'],
  milk: ['susu'],
  tea: ['teh'],
  fried: ['goreng'],
  rice: ['nasi'],
  egg: ['telur'],
  noodle: ['mie'],
  noodles: ['mie'],
  juice: ['jus'],
  fries: ['kentang goreng'],
  potato: ['kentang'],
  kentang: ['potato'],
  banana: ['pisang'],
  pisang: ['banana'],
  mango: ['mangga'],
  mangga: ['mango'],
  orange: ['jeruk'],
  jeruk: ['orange'],
  avocado: ['alpukat'],
  alpukat: ['avocado', 'advokat'],
  sausage: ['sosis'],
  sosis: ['sausage'],
  shrimp: ['udang'],
  udang: ['shrimp', 'prawn'],
  fish: ['ikan'],
  ikan: ['fish'],
  duck: ['bebek'],
  bebek: ['duck'],
  tofu: ['tahu'],
  tahu: ['tofu'],
  satay: ['sate'],
  sate: ['satay'],
  matcha: ['green tea'],
  spageti: ['spaghetti'],
  spaghetti: ['spageti'],
  donat: ['donut', 'doughnut'],
  donut: ['donat'],
  esteh: ['es teh'],
  kopsus: ['kopi susu'],
  mee: ['mie'],
  sambel: ['sambal'],
  sambal: ['sambel'],
};

/** Kosakata indeks untuk koreksi salah ketik. */
export interface SearchVocab {
  /** Kata unik (>= 3 huruf, tidak diawali angka) -> berapa kali muncul di semua kunci. */
  count: Map<string, number>;
  /** Kata dikelompokkan per huruf pertama, supaya kandidat koreksi cepat dicari. */
  byFirst: Map<string, string[]>;
}

export interface SearchIndex {
  foods: Food[];
  keys: string[];
  names: string[];
  /** Kosakata untuk koreksi salah ketik (dibangun di buildIndex; dibuat otomatis bila tidak ada). */
  vocab?: SearchVocab;
}

export function buildVocab(keys: string[]): SearchVocab {
  const count = new Map<string, number>();
  for (const key of keys) {
    for (const w of key.split(' ')) {
      if (w.length < 3 || (w.charCodeAt(0) >= 48 && w.charCodeAt(0) <= 57)) continue;
      count.set(w, (count.get(w) ?? 0) + 1);
    }
  }
  const byFirst = new Map<string, string[]>();
  for (const w of count.keys()) {
    const b = byFirst.get(w[0]!);
    if (b) b.push(w);
    else byFirst.set(w[0]!, [w]);
  }
  return { count, byFirst };
}

export function buildIndex(foods: Food[]): SearchIndex {
  const keys = foods.map((f) => normalize(`${f.n} ${f.m ?? ''} ${f.a.join(' ')} ${f.cat}`));
  return {
    foods,
    keys,
    names: foods.map((f) => normalize(f.n)),
    vocab: buildVocab(keys),
  };
}

function expandTerms(q: string): string[][] {
  return normalize(q)
    .split(' ')
    .filter(Boolean)
    .map((t) => [t, ...(SYNONYMS[t] ?? [])]);
}

/**
 * Jarak Damerau-Levenshtein (varian "optimal string alignment": sisip, hapus, ganti,
 * tukar dua huruf bersebelahan). Berhenti lebih awal: hasil > `max` dikembalikan sebagai `max + 1`.
 */
export function editDistance(a: string, b: string, max = 2): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  if (a === b) return 0;
  let prev2 = new Array<number>(lb + 1).fill(0);
  let prev = new Array<number>(lb + 1);
  let cur = new Array<number>(lb + 1).fill(0);
  for (let j = 0; j <= lb; j += 1) prev[j] = j;
  for (let i = 1; i <= la; i += 1) {
    cur[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j += 1) {
      const cb = b.charCodeAt(j - 1);
      let v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (ca === cb ? 0 : 1));
      if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb) v = Math.min(v, prev2[j - 2]! + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    [prev2, prev, cur] = [prev, cur, prev2];
  }
  return prev[lb]! > max ? max + 1 : prev[lb]!;
}

const vocabCache = new WeakMap<SearchIndex, SearchVocab>();
function vocabOf(index: SearchIndex): SearchVocab {
  if (index.vocab) return index.vocab;
  let v = vocabCache.get(index);
  if (!v) {
    v = buildVocab(index.keys);
    vocabCache.set(index, v);
  }
  return v;
}

/** Kandidat kosakata untuk kata `w`: huruf pertama sama, atau dua huruf pertama tertukar. */
function* candidates(vocab: SearchVocab, w: string): Generator<string> {
  yield* vocab.byFirst.get(w[0]!) ?? [];
  if (w.length > 1 && w[1] !== w[0]) {
    for (const c of vocab.byFirst.get(w[1]!) ?? []) if (c[1] === w[0]) yield c;
  }
}

/** Berapa kali kata (atau kata yang diawali `t`, bila `t` belum lengkap diketik) muncul di kosakata. */
function termFreq(vocab: SearchVocab, t: string, memo: Map<string, number>): number {
  const known = vocab.count.get(t);
  if (known !== undefined) return known;
  let n = memo.get(t);
  if (n !== undefined) return n;
  n = 0;
  if (t.length >= 2 && !t.includes(' ')) for (const c of vocab.byFirst.get(t[0]!) ?? []) if (c.startsWith(t)) n += vocab.count.get(c)!;
  memo.set(t, n);
  return n;
}

/** Ambang koreksi: <= 1 huruf untuk kata 4–6 huruf, <= 2 untuk kata >= 7 huruf. */
function maxTypos(len: number): number {
  return len >= 7 ? 2 : len >= 4 ? 1 : 0;
}

/**
 * Cari ejaan yang dimaksud untuk satu kata query:
 * - kata tak dikenal (bukan kata kosakata, bukan awalan kata kosakata) -> kata terdekat;
 * - kata langka (<= 10 kali, mis. salah ketik di data seperti "chiken") -> kata dekat yang jauh lebih umum;
 * - kata gabungan tanpa spasi ("nasigoreng") -> dua kata kosakata ("nasi goreng");
 * - kata terakhir yang masih diketik ("nasi gorn") -> kata umum yang awalannya mirip ("goreng").
 */
function correctWord(vocab: SearchVocab, w: string, typing = false): string[] {
  const maxD = maxTypos(w.length);
  if (maxD === 0 || /\d/.test(w) || SYNONYMS[w] || FALLBACK_SYNONYMS[w]) return [];
  const own = vocab.count.get(w) ?? 0;
  const RARE = 10;
  if (own > RARE) return [];
  let isPrefix = false;
  let best: { w: string; d: number; n: number }[] = [];
  for (const c of candidates(vocab, w)) {
    if (c === w) continue;
    if (!isPrefix && own === 0 && c.length > w.length && c.startsWith(w)) isPrefix = true;
    if (Math.abs(c.length - w.length) > maxD) continue;
    const n = vocab.count.get(c)!;
    if (own > 0 && n < Math.max(30, own * 20)) continue; // kata langka hanya dikoreksi ke kata yang jauh lebih umum
    const d = editDistance(w, c, maxD);
    if (d > maxD) continue;
    best.push({ w: c, d, n });
  }
  // Kata yang masih diketik ("goren" -> "goreng") sudah cocok sebagai substring; jangan dikoreksi.
  if (isPrefix) return [];
  if (best.length) {
    const minD = Math.min(...best.map((x) => x.d));
    best = best.filter((x) => x.d === minD).sort((a, b) => b.n - a.n);
    const top = best[0]!.n;
    return best.filter((x, i) => i === 0 || (i < 2 && x.n * 4 >= top)).map((x) => x.w);
  }
  if (own === 0 && w.length >= 6) {
    let split: { s: string; n: number } | null = null;
    for (let i = 3; i <= w.length - 3; i += 1) {
      const n = Math.min(vocab.count.get(w.slice(0, i)) ?? 0, vocab.count.get(w.slice(i)) ?? 0);
      if (n >= 20 && (!split || n > split.n)) split = { s: `${w.slice(0, i)} ${w.slice(i)}`, n };
    }
    if (split) return [split.s];
  }
  if (typing && own === 0) {
    // awalan yang salah ketik: bandingkan dengan awalan kandidat sepanjang |w|-1 .. |w|+1
    const pre: { w: string; n: number }[] = [];
    for (const c of candidates(vocab, w)) {
      if (c.length < w.length) continue;
      const L = w.length;
      if (
        editDistance(w, c.slice(0, L), 1) <= 1 ||
        editDistance(w, c.slice(0, L + 1), 1) <= 1 ||
        editDistance(w, c.slice(0, L - 1), 1) <= 1
      ) pre.push({ w: c, n: vocab.count.get(c)! });
    }
    pre.sort((a, b) => b.n - a.n);
    if (pre[0] && pre[0].n >= 20) return [pre[0].w];
  }
  return [];
}

/** Kata yang tidak wajib cocok di pencarian longgar (tetap menambah skor bila cocok). */
const LOOSE_OPTIONAL = new Set([
  'dan', 'dengan', 'pakai', 'pake', 'yang', 'rasa', 'ukuran', 'size', 'pcs', 'buah', 'biji', 'porsi',
  'bungkus', 'gram', 'isi', 'ekstra', 'extra', 'tambah', 'plus', 'varian', 'level', 'the', 'and', 'with',
]);

/** Pencarian longgar/koreksi ejaan baru dipakai bila hasil persis kurang dari angka ini. */
export const FUZZY_MIN_RESULTS = 8;

export interface SearchOptions {
  /** Koreksi salah ketik ("nasi gorng" -> "nasi goreng"). Default true. */
  typo?: boolean;
  /** Hasil longgar: cocok dengan >= 60% kata penting, termasuk kata terpanjang/terlangka. Default true. */
  partial?: boolean;
}

export interface SearchResult {
  items: Food[];
  /** Jumlah item di awal `items` yang cocok dengan semua kata persis (urutan sama seperti sebelumnya). */
  exact: number;
  /** Jumlah item berikutnya yang cocok dengan semua kata setelah koreksi ejaan / padanan Inggris–Indonesia. */
  corrected: number;
  /** Jumlah item longgar (hanya sebagian kata cocok) di akhir `items`. */
  partial: number;
  /** Koreksi ejaan yang dipakai, mis. [{ from: 'gorng', to: 'goreng' }]. */
  corrections: { from: string; to: string }[];
}

function hitScore(name: string, hit: string): number {
  // kata utuh di awal nama lebih bernilai
  if (name.startsWith(hit)) return 6;
  if (name.includes(` ${hit}`)) return 4;
  return 1;
}

/** Bonus kualitas item (bilangan bulat; pengurangan panjang nama dilakukan terpisah). */
function itemBonus(f: Food, name: string, nq: string, recent: Set<string>): number {
  let s = 0;
  if (name === nq) s += 20;
  if (f.kcal !== null) s += 5;
  if (f.conf === 'A') s += 2;
  if (f.core) s += 4;
  if (f.custom) s += 6;
  if (!f.m) s += 3; // versi umum (warung/rumahan) di atas versi gerai
  if (recent.has(f.id)) s += 8;
  if (f.src === 'usda') s -= 12; // referensi bahan mentah AS di bawah menu lokal
  return s;
}

export function search(index: SearchIndex, query: string, limit = 40, recentIds: string[] = [], opts: SearchOptions = {}): Food[] {
  return searchDetailed(index, query, limit, recentIds, opts).items;
}

/**
 * Pencarian bertahap:
 * 1. Persis — semua kata query (atau sinonimnya) ada di kunci item. Skor & urutan sama seperti versi lama.
 * 2. Bila hasil persis < FUZZY_MIN_RESULTS: (a) semua kata cocok setelah koreksi salah ketik atau padanan
 *    Inggris–Indonesia, lalu (b) hasil longgar: >= 60% kata penting cocok, termasuk kata terpanjang atau
 *    terlangka. Hasil tahap 2 selalu diletakkan sesudah hasil persis, jadi urutan query normal tidak berubah.
 */
export function searchDetailed(
  index: SearchIndex,
  query: string,
  limit = 40,
  recentIds: string[] = [],
  opts: SearchOptions = {},
): SearchResult {
  const empty: SearchResult = { items: [], exact: 0, corrected: 0, partial: 0, corrections: [] };
  const groups = expandTerms(query);
  if (groups.length === 0) return empty;
  const recent = new Set(recentIds);
  const nq = normalize(query);

  // ---- Tahap 1: persis ----
  const scored: { i: number; s: number }[] = [];
  for (let i = 0; i < index.foods.length; i += 1) {
    const key = index.keys[i]!;
    const name = index.names[i]!;
    let s = 0;
    let ok = true;
    for (const g of groups) {
      const hit = g.find((t) => key.includes(t));
      if (!hit) {
        ok = false;
        break;
      }
      s += hitScore(name, hit);
    }
    if (!ok) continue;
    s += itemBonus(index.foods[i]!, name, nq, recent);
    s -= name.length / 40; // nama pendek = lebih generik
    scored.push({ i, s });
  }
  scored.sort((a, b) => b.s - a.s);
  const exact = scored.slice(0, limit).map((x) => index.foods[x.i]!);
  const wantTypo = opts.typo !== false;
  const wantPartial = opts.partial !== false;
  if (scored.length >= FUZZY_MIN_RESULTS || exact.length >= limit || (!wantTypo && !wantPartial)) {
    return { ...empty, items: exact, exact: exact.length };
  }

  // ---- Tahap 2: koreksi ejaan + longgar ----
  const words = nq.split(' ').slice(0, 12);
  const G = words.length;
  // kata terakhir dianggap masih diketik bila query tidak diakhiri spasi
  const typingLast = G === groups.length && !/\s$/.test(query);
  const vocab = vocabOf(index);
  const corrections: { from: string; to: string }[] = [];
  const terms: string[][] = [];
  const nOrig: number[] = [];
  for (let gi = 0; gi < G; gi += 1) {
    const g = [...groups[gi]!];
    nOrig.push(g.length);
    for (const t of FALLBACK_SYNONYMS[words[gi]!] ?? []) if (!g.includes(t)) g.push(t);
    if (wantTypo) {
      for (const c of correctWord(vocab, words[gi]!, typingLast && gi === G - 1)) {
        corrections.push({ from: words[gi]!, to: c });
        for (const t of [c, ...(SYNONYMS[c] ?? []), ...(FALLBACK_SYNONYMS[c] ?? [])]) if (!g.includes(t)) g.push(t);
      }
    }
    terms.push(g);
  }
  // Kata penting: >= 3 huruf, bukan angka/kata pelengkap, dan dikenal di database
  // (kata yang tidak ada sama sekali tidak mungkin cocok, jadi tidak ikut dihitung di ambang 60%).
  const memo = new Map<string, number>();
  const freq = terms.map((g) => g.reduce((n, t) => n + termFreq(vocab, t, memo), 0));
  const sig = words.map((w, gi) => w.length >= 3 && !/^\d/.test(w) && !LOOSE_OPTIONAL.has(w) && freq[gi]! > 0);
  const sigIdx = sig.flatMap((x, gi) => (x ? [gi] : []));
  if (sigIdx.length === 0 && corrections.length === 0) return { ...empty, items: exact, exact: exact.length };

  // Kata jangkar: terpanjang dan terlangka (paling khas). Hasil longgar wajib memuat salah satunya.
  const anchors = new Set<number>();
  if (sigIdx.length) {
    let longest = sigIdx[0]!;
    let rarest = sigIdx[0]!;
    for (const gi of sigIdx) {
      const w = words[gi]!;
      const lw = words[longest]!;
      if (w.length > lw.length || (w.length === lw.length && freq[gi]! < freq[longest]!)) longest = gi;
      if (freq[gi]! < freq[rarest]!) rarest = gi;
    }
    anchors.add(longest).add(rarest);
  }
  const required = Math.max(1, Math.ceil(sigIdx.length * 0.6));
  const idf = freq.map((n) => Math.log((vocab.count.size + 1) / (n + 1)));
  const idfTotal = sigIdx.reduce((s, gi) => s + idf[gi]!, 0) || 1;
  const exactSet = new Set(scored.map((x) => x.i));

  const scan = (anchorList: number[]) => {
    const fixedHits: { i: number; s: number }[] = [];
    const looseHits: { i: number; s: number }[] = [];
    for (let i = 0; i < index.foods.length; i += 1) {
      const key = index.keys[i]!;
      // saring cepat: item harus memuat minimal satu kata jangkar
      if (anchorList.length) {
        let any = false;
        for (const gi of anchorList) if (terms[gi]!.some((t) => key.includes(t))) { any = true; break; }
        if (!any) continue;
      }
      if (exactSet.has(i)) continue;
      const name = index.names[i]!;
      let pos = 0;
      let matched = 0;
      let sigMatched = 0;
      let optMatched = 0;
      let fixedGroups = 0;
      let w = 0;
      for (let gi = 0; gi < G; gi += 1) {
        const g = terms[gi]!;
        let t = -1;
        for (let k = 0; k < g.length; k += 1) if (key.includes(g[k]!)) { t = k; break; }
        if (t < 0) continue;
        matched += 1;
        if (t >= nOrig[gi]!) fixedGroups += 1;
        pos += hitScore(name, g[t]!);
        if (sig[gi]) {
          sigMatched += 1;
          w += idf[gi]!;
        } else optMatched += 1;
      }
      const f = index.foods[i]!;
      if (matched === G) {
        // semua kata cocok setelah koreksi ejaan / padanan bahasa
        let s = pos + itemBonus(f, name, nq, recent) - 2 * fixedGroups;
        s -= name.length / 40;
        fixedHits.push({ i, s });
      } else if (wantPartial && sigMatched >= required && sigIdx.length > 0) {
        let s = 12 * sigMatched + 2 * optMatched + pos + itemBonus(f, name, nq, recent) - 2 * fixedGroups;
        s += (6 * w) / idfTotal;
        s -= name.length / 40;
        looseHits.push({ i, s });
      }
    }
    return { fixedHits, looseHits };
  };

  let { fixedHits, looseHits } = scan([...anchors]);
  // Bila kata terpanjang = kata terlangka, jangkarnya tinggal satu kata. Kalau hasilnya jadi terlalu sedikit
  // ("ayam bakar madu pedas": tidak ada "ayam bakar madu" yang memuat "pedas" → 0 hasil), pindai ulang dengan
  // kata terlangka kedua sebagai jangkar alternatif. Hasil yang sudah cukup tidak berubah.
  if (anchors.size === 1 && sigIdx.length >= 3 && fixedHits.length + looseHits.length < FUZZY_MIN_RESULTS) {
    const only = [...anchors][0]!;
    const second = sigIdx.filter((gi) => gi !== only).sort((a, b) => freq[a]! - freq[b]!)[0];
    if (second !== undefined) ({ fixedHits, looseHits } = scan([only, second]));
  }
  fixedHits.sort((a, b) => b.s - a.s);
  looseHits.sort((a, b) => b.s - a.s);
  const room1 = limit - exact.length;
  const fixed = fixedHits.slice(0, room1).map((x) => index.foods[x.i]!);
  const loose = looseHits.slice(0, room1 - fixed.length).map((x) => index.foods[x.i]!);
  return {
    items: [...exact, ...fixed, ...loose],
    exact: exact.length,
    corrected: fixed.length,
    partial: loose.length,
    corrections: fixed.length || loose.length ? corrections : [],
  };
}

// ---------- Tambahan yang sering lupa dicatat ----------

export interface Extra {
  id: string;
  label: string;
  unit: string;
  grams: number;
  per100: Nutrients;
}

/** Per 100 g. USDA SR Legacy / label umum. */
export const EXTRAS: Extra[] = [
  { id: 'minyak', label: 'Minyak goreng', unit: 'sdm', grams: 13.5, per100: { kcal: 884, p: 0, c: 0, f: 100 } },
  { id: 'gula', label: 'Gula pasir', unit: 'sdt', grams: 4, per100: { kcal: 387, p: 0, c: 100, f: 0 } },
  { id: 'kecap', label: 'Kecap manis', unit: 'sdm', grams: 18, per100: { kcal: 260, p: 3, c: 62, f: 0 } },
  { id: 'skm', label: 'Susu kental manis', unit: 'sdm', grams: 20, per100: { kcal: 321, p: 7.9, c: 54.4, f: 8.7 } },
  { id: 'mayo', label: 'Mayones', unit: 'sdm', grams: 14, per100: { kcal: 680, p: 1, c: 0.6, f: 75 } },
  { id: 'santan', label: 'Santan kental', unit: 'sdm', grams: 15, per100: { kcal: 230, p: 2.3, c: 5.5, f: 24 } },
  { id: 'nasi', label: 'Nasi putih tambahan', unit: 'centong', grams: 100, per100: { kcal: 130, p: 2.7, c: 28.2, f: 0.3 } },
  { id: 'kerupuk', label: 'Kerupuk', unit: 'keping', grams: 10, per100: { kcal: 520, p: 2, c: 64, f: 28 } },
];

export function extraNutrients(id: string, qty: number): Nutrients {
  const e = EXTRAS.find((x) => x.id === id);
  if (!e || qty <= 0) return ZERO;
  const k = (e.grams * qty) / 100;
  return { kcal: e.per100.kcal * k, p: e.per100.p * k, c: e.per100.c * k, f: e.per100.f * k };
}

/** Kata kunci menu non-halal (penyaring sederhana berbasis nama). */
const NON_HALAL = /\b(babi|pork|bacon|ham|samcan|siobak|char siu|chasiu|lard|beer|bir|wine|sake|soju|rum|whisky|vodka|cocktail|lapchiong|bak kut teh)\b/;
export function looksNonHalal(f: Food): boolean {
  return NON_HALAL.test(normalize(`${f.n} ${f.a.join(' ')}`));
}

let cache: Promise<Food[]> | null = null;
/** Pulihkan field yang dibuang saat database diringkas (lihat build-foods.mjs). */
export function hydrate(x: Partial<Food>): Food {
  return { m: null, a: [], s: [], rec: 0, d: 0, ...x } as Food;
}

export function loadFoods(): Promise<Food[]> {
  if (!cache) {
    cache = fetch('/foods.json')
      .then((r) => {
        if (!r.ok) throw new Error(`Gagal memuat database makanan (${r.status})`);
        return r.json() as Promise<{ items: Food[] }>;
      })
      .then((d) => d.items.map(hydrate))
      .catch((err) => { cache = null; throw err; });
  }
  return cache;
}
