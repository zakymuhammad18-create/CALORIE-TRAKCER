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
  AI: 'Estimasi AI (+buffer)',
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
  if (f.u) for (const [i, u] of f.u.entries()) out.push({ id: `u${i}`, label: u.l, amount: u.g });
  else if (f.sg) out.push({ id: 'sg', label: f.sl, amount: f.sg });
  if (f.pk && f.pk !== f.sg) out.push({ id: 'pk', label: `1 kemasan (${f.pk} ${f.b})`, amount: f.pk });
  if (!out.some((o) => o.amount === 100)) out.push({ id: '100', label: `100 ${f.b}`, amount: 100 });
  return out;
}

/** Gizi untuk sejumlah `amount` (gram/ml, atau porsi bila b = porsi). */
/**
 * Buffer pengaman untuk angka "Estimasi AI": porsi makan (>= 300 kkal) mendapat +75 s.d. +100 kkal,
 * camilan/minuman kecil mendapat +25% (mis. 100 kkal -> +25). Makro ikut dinaikkan proporsional.
 */
export function aiBuffer(kcal: number): number {
  if (!(kcal > 0)) return 0;
  if (kcal < 300) return Math.round(kcal * 0.25);
  return Math.round(Math.min(100, 75 + (kcal - 300) * 0.05));
}

export function withAiBuffer(n: Nutrients): Nutrients {
  const b = aiBuffer(n.kcal);
  if (!b) return n;
  const k = (n.kcal + b) / n.kcal;
  return { kcal: n.kcal + b, p: n.p * k, c: n.c * k, f: n.f * k };
}

export function nutrientsFor(f: Pick<Food, 'b' | 'kcal' | 'p' | 'c' | 'f'> & { conf?: Food['conf'] }, amount: number): Nutrients | null {
  if (f.kcal === null || !Number.isFinite(amount) || amount <= 0) return null;
  const k = f.b === 'porsi' ? amount : amount / 100;
  const n = {
    kcal: f.kcal * k,
    p: (f.p ?? 0) * k,
    c: (f.c ?? 0) * k,
    f: (f.f ?? 0) * k,
  };
  return f.conf === 'AI' ? withAiBuffer(n) : n;
}

export function addN(a: Nutrients, b: Nutrients): Nutrients {
  return { kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f };
}

export function formatAmount(f: Pick<Food, 'b'>, amount: number): string {
  if (f.b === 'porsi') return `${fmt(amount)} porsi`;
  return `${fmt(amount)} ${f.b}`;
}

export function fmt(x: number, digits = 1): string {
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

/** Ejaan/sebutan sehari-hari -> istilah di database. */
const SYNONYMS: Record<string, string[]> = {
  mekdi: ['mcdonald'],
  mcd: ['mcdonald'],
  kfc: ['kfc'],
  telor: ['telur'],
  indomi: ['indomie'],
  aqua: ['air mineral'],
  es: ['es', 'iced'],
  kopi: ['kopi', 'coffee'],
  ayam: ['ayam', 'chicken'],
  sapi: ['sapi', 'beef'],
  mie: ['mie', 'mi', 'noodle'],
  mi: ['mie', 'mi'],
  nasgor: ['nasi goreng'],
  migor: ['mie goreng'],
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

export interface SearchIndex {
  foods: Food[];
  keys: string[];
  names: string[];
}

export function buildIndex(foods: Food[]): SearchIndex {
  return {
    foods,
    keys: foods.map((f) => normalize(`${f.n} ${f.m ?? ''} ${f.a.join(' ')} ${f.cat}`)),
    names: foods.map((f) => normalize(f.n)),
  };
}

function expandTerms(q: string): string[][] {
  return normalize(q)
    .split(' ')
    .filter(Boolean)
    .map((t) => [t, ...(SYNONYMS[t] ?? [])]);
}

export function search(index: SearchIndex, query: string, limit = 40, recentIds: string[] = []): Food[] {
  const groups = expandTerms(query);
  if (groups.length === 0) return [];
  const recent = new Set(recentIds);
  const nq = normalize(query);
  const scored: { f: Food; s: number }[] = [];
  for (let i = 0; i < index.foods.length; i += 1) {
    const key = index.keys[i]!;
    const f = index.foods[i]!;
    let ok = true;
    let s = 0;
    for (const g of groups) {
      const hit = g.find((t) => key.includes(t));
      if (!hit) {
        ok = false;
        break;
      }
      // kata utuh di awal nama lebih bernilai
      const name = index.names[i]!;
      if (name.startsWith(hit)) s += 6;
      else if (name.includes(` ${hit}`)) s += 4;
      else s += 1;
    }
    if (!ok) continue;
    const name = index.names[i]!;
    if (name === nq) s += 20;
    if (f.kcal !== null) s += 5;
    if (f.conf === 'A') s += 2;
    if (f.core) s += 4;
    if (f.custom) s += 6;
    if (!f.m) s += 3; // versi umum (warung/rumahan) di atas versi gerai
    if (recent.has(f.id)) s += 8;
    if (f.src === 'usda') s -= 12; // referensi bahan mentah AS di bawah menu lokal
    s -= name.length / 40; // nama pendek = lebih generik
    scored.push({ f, s });
  }
  scored.sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map((x) => x.f);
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
      .then((d) => d.items.map(hydrate));
  }
  return cache;
}
