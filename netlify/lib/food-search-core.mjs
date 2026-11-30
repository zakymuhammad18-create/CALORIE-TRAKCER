/**
 * Logika murni untuk pencarian menu di web (netlify/functions/food-search.mjs) dan
 * validasi angka gizi hasil AI (juga dipakai ai-estimate.mjs). Tanpa I/O supaya mudah dites
 * dengan Vitest (lihat src/lib/food-search.test.ts).
 */

export const MIN_QUERY = 2;
export const MAX_QUERY = 80;
export const MAX_ITEMS = 8;
export const MAX_KCAL = 3000;
/** Selisih energi absolut yang selalu dianggap wajar (minuman/makanan sangat rendah kalori). */
export const ATWATER_ABS_TOL = 10;
const CONF = ['tinggi', 'sedang', 'rendah'];

export const round1 = (x) => Math.round(x * 10) / 10;

/** Rapikan kata kunci: buang karakter kontrol/kutip, rapatkan spasi. null bila di luar 2..80 huruf. */
export function cleanQuery(q) {
  if (typeof q !== 'string') return null;
  const s = q.replace(/[\u0000-\u001f\u007f"`<>{}\\]/g, ' ').replace(/\s+/g, ' ').trim();
  if (s.length < MIN_QUERY || s.length > MAX_QUERY) return null;
  return s;
}

/**
 * Angka dari jawaban model. Nilai tak valid = null (BUKAN 0), supaya item rusak dibuang,
 * bukan disimpan dengan angka 0 palsu. Menerima "12,5" atau "350 kkal".
 */
export function toNum(x) {
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  if (typeof x === 'string') {
    const m = x.trim().match(/^(-?\d+(?:[.,]\d+)?)\s*(?:kkal|kcal|kal|cal|gram|gr|g|ml)?$/i);
    if (m) return Number(m[1].replace(',', '.'));
  }
  return null;
}

/**
 * Simpangan relatif energi terhadap Atwater 4-4-9, dihitung dari kcal yang disebut.
 * 0 bila selisih absolut <= ATWATER_ABS_TOL kkal (angka kecil sangat sensitif pembulatan).
 */
export function atwaterDeviation(kcal, p, c, f) {
  const est = 4 * p + 4 * c + 9 * f;
  const diff = Math.abs(est - kcal);
  if (diff <= ATWATER_ABS_TOL) return 0;
  return kcal > 0 ? diff / kcal : Infinity;
}

/** Kunci pembanding nama: huruf kecil, tanpa aksen, hanya huruf/angka. Sama dengan src/lib/websearch.ts. */
export function normKey(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tryParse(s) {
  try {
    const v = JSON.parse(s);
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}

/** Buang koma ekor sebelum } atau ] di luar string (kesalahan JSON yang sering dibuat model). */
function stripTrailingCommas(s) {
  let out = '';
  let inStr = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      out += ch;
      if (ch === '\\') { out += s[i + 1] ?? ''; i++; } else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; out += ch; continue; }
    if (ch === ',') {
      let j = i + 1;
      while (j < s.length && /\s/.test(s[j])) j++;
      if (s[j] === '}' || s[j] === ']') continue;
    }
    out += ch;
  }
  return out;
}

function lenient(s) {
  return tryParse(s) ?? tryParse(stripTrailingCommas(s));
}

/** Semua blok seimbang {..} atau [..] (sadar string), dimulai dari tiap posisi pembuka. */
function* balancedBlocks(text, open, close) {
  for (let start = text.indexOf(open); start !== -1; start = text.indexOf(open, start + 1)) {
    let depth = 0;
    let inStr = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inStr) {
        if (ch === '\\') i++;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === open) depth++;
      else if (ch === close && --depth === 0) {
        yield text.slice(start, i + 1);
        break;
      }
    }
  }
}

/**
 * Parser JSON toleran untuk jawaban model yang memakai Google Search grounding (tidak bisa
 * memakai responseSchema): JSON murni, blok ```json```, atau objek {...} / array [...] pertama
 * yang valid di tengah teks. Array dibungkus menjadi { items: [...] }. null bila gagal.
 */
export function parseModelJson(text) {
  if (typeof text !== 'string') return null;
  const t = text.replace(/^﻿/, '').trim();
  if (!t) return null;
  const wrap = (v) => (Array.isArray(v) ? { items: v } : v);
  let v = lenient(t);
  if (v) return wrap(v);
  for (const m of t.matchAll(/```[a-zA-Z]*\s*([\s\S]*?)```/g)) {
    const inner = m[1].trim();
    v = lenient(inner);
    if (!v) for (const b of balancedBlocks(inner, '{', '}')) if ((v = lenient(b))) break;
    if (v) return wrap(v);
  }
  for (const b of balancedBlocks(t, '{', '}')) {
    v = lenient(b);
    if (v && !Array.isArray(v)) return v;
  }
  for (const b of balancedBlocks(t, '[', ']')) {
    v = lenient(b);
    if (Array.isArray(v) && v.some((x) => x && typeof x === 'object')) return { items: v };
  }
  return null;
}

/** Teks jawaban Gemini (bagian "thought" diabaikan). */
export function extractText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.filter((p) => p && !p.thought).map((p) => (typeof p.text === 'string' ? p.text : '')).join('');
}

export function hostOf(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

const DOMAIN_RE = /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i;
const REDIRECT_HOST = /(^|\.)vertexaisearch\.cloud\.google\.com$/;
/** Host yang hanya akhiran publik ("co.id", "com", "id") — tidak boleh dipakai untuk mencocokkan domain sumber. */
const PUBLIC_SUFFIX_2 = /^(?:co|com|net|org|or|ac|go|gov|edu|web|my|sch|biz|mil|ne|ltd|plc)\.[a-z]{2}$/;
const bareSuffix = (host) => !host.includes('.') || PUBLIC_SUFFIX_2.test(host);

/**
 * Domain yang BUKAN sumber resmi (prioritas 1–2 di prompt): basis data gizi komunitas, aplikasi pesan-antar,
 * marketplace, media sosial, blog, ensiklopedia. Angka dari sini selalu "estimate" walau model menulis "official".
 */
const NON_OFFICIAL_HOST =
  /(^|\.)(fatsecret|myfitnesspal|nutritionix|cronometer|eatthismuch|carbmanager|calorieking|nutracheck|lifesum|yazio|fitia|mynetdiary|loseit|fddb|fitbit|gofood|gojek|grab|shopeefood|shopee|tokopedia|traveloka|tiktok|instagram|facebook|youtube|twitter|x|threads|reddit|quora|pinterest|kaskus|wikipedia|blogspot|wordpress|medium|tumblr)\.[a-z.]+$/i;

/** true bila domain sumber termasuk NON_OFFICIAL_HOST (mis. "fatsecret.co.id"). */
export function isNonOfficialDomain(domain) {
  return typeof domain === 'string' && NON_OFFICIAL_HOST.test(domain.toLowerCase());
}

/**
 * Sumber dari groundingMetadata.groundingChunks[].web: { uri, title, domain }.
 * uri biasanya tautan pengalihan vertexaisearch; title biasanya domain asli (mis. "kfc.co.id").
 */
export function groundingSources(meta) {
  const chunks = Array.isArray(meta?.groundingChunks) ? meta.groundingChunks : [];
  const out = [];
  const seen = new Set();
  for (const ch of chunks) {
    const uri = ch?.web?.uri;
    if (typeof uri !== 'string' || !hostOf(uri) || seen.has(uri)) continue;
    seen.add(uri);
    const title = typeof ch.web.title === 'string' ? ch.web.title.trim().slice(0, 120) : '';
    const rawDomain = typeof ch.web.domain === 'string' ? ch.web.domain : DOMAIN_RE.test(title) ? title : null;
    const host = hostOf(uri);
    const domain = rawDomain ? rawDomain.toLowerCase().replace(/^www\./, '') : host && !REDIRECT_HOST.test(host) ? host : null;
    out.push({ uri, title: title || domain || '', domain });
    if (out.length >= 10) break;
  }
  return out;
}

/**
 * Cocokkan URL sumber yang ditulis model dengan sumber Google Search yang benar-benar dipakai.
 * Mengembalikan domain sumber, atau null bila URL tidak terbukti berasal dari hasil pencarian
 * (mencegah URL/angka "resmi" karangan model).
 */
export function matchSource(url, sources) {
  const host = hostOf(url);
  if (!host || !Array.isArray(sources)) return null;
  for (const s of sources) if (s.uri === url) return s.domain || s.title || host;
  if (REDIRECT_HOST.test(host)) return null;
  if (bareSuffix(host)) return null; // "https://co.id/..." karangan tidak boleh cocok dengan semua domain .co.id
  for (const s of sources) {
    const d = s.domain;
    if (!d || bareSuffix(d)) continue;
    if (host === d || host.endsWith(`.${d}`) || d.endsWith(`.${host}`)) return d;
  }
  return null;
}

function str(x, max) {
  if (typeof x !== 'string') return '';
  return x.replace(/\s+/g, ' ').trim().slice(0, max);
}

function cleanBrand(x) {
  const s = str(x, 60);
  return !s || /^(null|none|tidak ada|umum|-|n\/a)$/i.test(s) ? null : s;
}

/**
 * Validasi & rapikan item dari model. Aturan:
 * - kcal/p/c/f wajib angka valid (tak ada 0 palsu); kcal 0 < x <= 3000, makro tidak negatif.
 * - Atwater 4P+4K+9L: menyimpang >25% → confidence 'rendah' + catatan; >40% → item dibuang.
 * - 'official' hanya untuk hasil grounded yang source_url-nya cocok dengan sumber Google Search.
 * - 'estimate' paling tinggi berkeyakinan 'sedang'.
 * - Duplikat (merek + nama ternormalisasi) dibuang; maks 8 item; dibulatkan 1 desimal.
 */
export function sanitizeItems(rawItems, opts = {}) {
  const grounded = !!opts.grounded;
  const sources = Array.isArray(opts.sources) ? opts.sources : [];
  const out = [];
  const seen = new Set();
  for (const it of Array.isArray(rawItems) ? rawItems : []) {
    if (!it || typeof it !== 'object') continue;
    const name = str(it.name, 80);
    if (name.length < 2) continue;
    const kcal = toNum(it.kcal);
    const p = toNum(it.p);
    const c = toNum(it.c);
    const f = toNum(it.f);
    if (kcal === null || p === null || c === null || f === null) continue;
    if (!(kcal > 0) || kcal > MAX_KCAL || p < 0 || c < 0 || f < 0) continue;
    const dev = atwaterDeviation(kcal, p, c, f);
    if (dev > 0.4) continue;

    let confidence = CONF.includes(it.confidence) ? it.confidence : 'sedang';
    const notes = [];
    const note = str(it.note, 200);
    if (note) notes.push(note);
    if (dev > 0.25) {
      confidence = 'rendah';
      notes.push(`Energi tidak cocok dengan makro (selisih ${Math.round(dev * 100)}% dari 4P+4K+9L).`);
    }

    const unit = it.unit === 'ml' ? 'ml' : 'g';
    let grams = toNum(it.portion_grams);
    if (grams !== null && !(grams > 0 && grams <= 3000)) grams = null;
    // Batas fisik: makro tidak mungkin melebihi berat porsi, energi maks ±9 kkal/g.
    if (grams !== null && (p + c + f > grams * 1.05 || kcal > grams * 9.2)) {
      grams = null;
      confidence = 'rendah';
      notes.push('Berat porsi tidak konsisten dengan gizinya.');
    }

    let source = grounded && it.source === 'official' ? 'official' : 'estimate';
    let source_url = null;
    let source_name = null;
    if (grounded && typeof it.source_url === 'string') {
      const url = it.source_url.trim();
      const dom = matchSource(url, sources);
      if (dom) {
        source_url = url.slice(0, 500);
        source_name = dom;
      }
    }
    if (source === 'official' && !source_url) {
      source = 'estimate';
      notes.push('Sumber resmi tidak terverifikasi, dianggap estimasi.');
    } else if (source === 'official' && isNonOfficialDomain(source_name)) {
      source = 'estimate';
      notes.push(`${source_name} bukan sumber resmi brand, dianggap estimasi.`);
    }
    if (source === 'estimate' && confidence === 'tinggi') confidence = 'sedang';

    const brand = cleanBrand(it.brand);
    const key = `${normKey(brand)}|${normKey(name)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    out.push({
      name,
      brand,
      portion_label: str(it.portion_label, 60) || (grams !== null ? `1 porsi (±${Math.round(grams)} ${unit})` : '1 porsi'),
      portion_grams: grams === null ? null : round1(grams),
      unit,
      kcal: round1(kcal),
      p: round1(p),
      c: round1(c),
      f: round1(f),
      source,
      source_url,
      source_name,
      confidence,
      note: notes.join(' ').slice(0, 240),
      grounded,
    });
    if (out.length >= MAX_ITEMS) break;
  }
  return out;
}

/**
 * Validasi komponen AI Log (netlify/functions/ai-estimate.mjs). Aturan:
 * - grams/kcal/p/c/f wajib angka valid; angka hilang/rusak = komponen dibuang (bukan diisi 0 palsu).
 * - 0 < grams <= 5000 (dibulatkan, minimal 1 supaya gizi per 100 g di klien tidak tak hingga), 0 <= kcal <= 5000.
 * - kcal 0 padahal makro bernilai (selisih Atwater tak hingga) = 0 palsu → dibuang.
 * - Selisih Atwater 4P+4K+9L > 20% → keyakinan "rendah" + catatan (tetap ditampilkan: bisa karena alkohol/serat).
 */
export function sanitizeAiComponents(rawItems, max = 15) {
  const items = [];
  for (const it of (Array.isArray(rawItems) ? rawItems : []).slice(0, max)) {
    if (!it || typeof it !== 'object') continue;
    const grams = toNum(it.grams);
    const kcal = toNum(it.kcal);
    const p = toNum(it.p);
    const c = toNum(it.c);
    const f = toNum(it.f);
    if (grams === null || kcal === null || p === null || c === null || f === null) continue;
    if (!(grams > 0) || grams > 5000 || kcal < 0 || kcal > 5000 || p < 0 || c < 0 || f < 0) continue;
    const dev = atwaterDeviation(kcal, p, c, f);
    if (dev === Infinity) continue;
    let confidence = CONF.includes(it.confidence) ? it.confidence : 'sedang';
    let note = typeof it.note === 'string' ? it.note.slice(0, 160) : '';
    if (dev > 0.2) {
      confidence = 'rendah';
      note = `${note ? `${note} ` : ''}Energi tidak cocok dengan makro (selisih ${Math.round(dev * 100)}%).`;
    }
    items.push({
      name: String(it.name ?? 'Makanan').slice(0, 80),
      query: String(it.query ?? it.name ?? '').slice(0, 60),
      grams: Math.max(1, round1(grams)),
      unit: it.unit === 'ml' ? 'ml' : 'g',
      kcal: round1(kcal),
      p: round1(p),
      c: round1(c),
      f: round1(f),
      confidence,
      note: note ? note.slice(0, 200) : undefined,
    });
  }
  return items;
}

const RULES = `Aturan:
- Kembalikan 1–8 item yang paling relevan dengan pencarian (varian ukuran, level, rasa, atau isi paket bila ada).
  Nama tiap item harus unik dan menyebut variannya, mis. "Mie Gacoan Level 2" atau "Kopi Kenangan Mantan (Regular)".
- Gizi untuk SATU porsi sesuai portion_label (bukan per 100 g). Pakai porsi standar gerai tersebut, atau porsi khas Indonesia
  (warteg, kaki lima, Padang, gerai cepat saji lokal) untuk makanan umum.
- Angka 0 hanya bila memang nol secara ilmiah (mis. lemak pada teh tawar). Jangan pernah mengisi angka yang tidak diketahui dengan 0.
- kcal harus konsisten dengan 4*p + 4*c + 9*f (p = protein, c = karbohidrat, f = lemak, semuanya gram).
- brand = nama brand/gerai, atau null untuk makanan umum (mis. seblak, nasi goreng gerobak).
- unit "ml" untuk minuman, "g" untuk makanan. portion_grams = berat/volume satu porsi (angka), atau null bila tidak diketahui.
- note: asumsi singkat (berat porsi, cara masak, gula/minyak) dalam bahasa Indonesia.
- Jika teks pencarian bukan makanan/minuman, kembalikan {"items": [], "not_food": true}.`;

const DECOMPOSE = `dekomposisi bahan: bahan utama (berat mentah → matang/cooking yield), tepung/batter/kulit,
minyak terserap sesuai cara masak, gula/sirup, saus/topping/sambal, susu/krim/santan; lalu jumlahkan
(referensi TKPI, USDA FoodData Central)`;

/** Prompt panggilan dengan Google Search grounding (jawaban JSON di teks, tanpa responseSchema). */
export function buildGroundedPrompt(q) {
  return `Kamu ahli gizi Indonesia. Pengguna aplikasi pencatat kalori mencari: "${q}".
Gunakan Google Search untuk menemukan informasi gizi menu/makanan/minuman tersebut.
Urutan prioritas sumber:
1) situs/aplikasi resmi brand atau gerai, tabel/brosur gizi resmi, label kemasan;
2) basis data gizi resmi (TKPI Kemenkes, USDA FoodData Central);
3) basis data komunitas (FatSecret, MyFitnessPal, Nutritionix) atau aplikasi pesan-antar.

- source "official" HANYA jika angka diambil langsung dari sumber prioritas 1 atau 2 yang benar-benar kamu temukan;
  isi source_url dengan URL halaman itu persis (jangan mengarang URL).
- Jika angka resmi tidak ditemukan, JANGAN mengarang angka resmi. Pakai sumber prioritas 3 bila ada, atau perkirakan dengan
  ${DECOMPOSE}. Tandai source "estimate"; source_url = URL sumber prioritas 3 yang dipakai, atau null.
- confidence: "tinggi" = angka resmi persis; "sedang" = dari basis data atau porsi jelas; "rendah" = tebakan porsi/komposisi.
${RULES}

Jawab HANYA dengan satu objek JSON tanpa teks lain, dengan bentuk seperti contoh ini (contoh bentuk, bukan data):
{"items":[{"name":"Nama menu (varian)","brand":"Nama brand","portion_label":"1 porsi (±350 g)","portion_grams":350,"unit":"g","kcal":520,"p":14.5,"c":68,"f":21,"source":"estimate","source_url":null,"confidence":"sedang","note":"Asumsi: mie matang 250 g, minyak terserap 10 g."}]}`;
}

/** Prompt cadangan tanpa internet (dengan responseSchema): estimasi dekomposisi bahan. */
export function buildFallbackPrompt(q) {
  return `Kamu ahli gizi Indonesia. Pengguna aplikasi pencatat kalori mencari: "${q}".
Kamu tidak sedang terhubung ke internet, jadi JANGAN mengaku memakai angka resmi. Perkirakan gizinya dengan
${DECOMPOSE}.
- confidence: "sedang" bila komposisi & porsi menu itu umum diketahui, "rendah" bila porsi/komposisi ditebak.
${RULES}
Jawab dalam bahasa Indonesia.`;
}

export const FALLBACK_SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          brand: { type: 'STRING', nullable: true },
          portion_label: { type: 'STRING' },
          portion_grams: { type: 'NUMBER', nullable: true },
          unit: { type: 'STRING', enum: ['g', 'ml'] },
          kcal: { type: 'NUMBER' },
          p: { type: 'NUMBER' },
          c: { type: 'NUMBER' },
          f: { type: 'NUMBER' },
          confidence: { type: 'STRING', enum: ['sedang', 'rendah'] },
          note: { type: 'STRING' },
        },
        required: ['name', 'portion_label', 'unit', 'kcal', 'p', 'c', 'f', 'confidence'],
      },
    },
    not_food: { type: 'BOOLEAN' },
  },
  required: ['items'],
};
