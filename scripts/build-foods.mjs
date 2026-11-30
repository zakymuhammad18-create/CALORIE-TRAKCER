/**
 * Mengubah ekspor katalog NOURISH V26 menjadi database makanan ringkas
 * (public/foods.json) untuk aplikasi ini.
 *
 *   node scripts/build-foods.mjs [data/nourish-v26-export.json]
 *
 * Yang ditambahkan dibanding NOURISH:
 *  - porsi umum untuk makanan per-gram yang belum punya berat porsi;
 *  - tag waktu makan (sarapan / snack / utama) dan tempat beli
 *    (kaki lima, warteg, padang, merchant mall/restoran, kemasan, masak);
 *  - estimasi berbasis kemiripan nama untuk item yang gizinya kosong,
 *    diberi label tingkat keyakinan "E" dan tidak masuk rekomendasi;
 *  - estimasi AI (data/ai-estimates-*.tsv) untuk sisa item kosong, label "AI";
 *  - makanan inti harian dengan satuan rumah tangga (lihat core-foods.mjs).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CORE_FOODS } from './core-foods.mjs';
import { loadExtraFoods } from './extra-foods.mjs';
import { loadUsdaFoods } from './usda-foods.mjs';
import { composedFoods } from './composed-foods.mjs';
import { loadBlsFoods, loadIfctFoods } from './open-datasets.mjs';
import { loadCorrections, loadGeneratedFoods } from './sources-extra.mjs';

const input = process.argv[2] ?? 'data/nourish-v26-export.json';
const rows = JSON.parse(readFileSync(input, 'utf8'));

const val = (n) => (n && n.kind === 'known' && Number.isFinite(n.value) ? n.value : null);
const r1 = (x) => (x === null ? null : Math.round(x * 10) / 10);
const shortId = (s) => createHash('sha1').update(s).digest('base64url').slice(0, 9);

const norm = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['dan', 'dengan', 'the', 'of', 'a', 'pcs', 'ml', 'g', 'gr', 'indonesia', 'menu', 'restoran', 'minuman']);
const tokens = (s) => new Set(norm(s).split(' ').filter((t) => (t.length > 1 || /\d/.test(t)) && !STOP.has(t)));

function cleanName(row) {
  let n = row.name;
  const m = row.merchant;
  if (m) {
    // "Chicken Muffin · McDonald's Indonesia" / "Fore Coffee · Iced Latte" -> nama tanpa merek
    n = n.split(' · ').filter((p) => norm(p) !== norm(m)).join(' · ') || n;
  }
  return n.trim();
}

const KNOWN_MERCHANTS = new Set(rows.map((r) => r.merchant).filter(Boolean).map((m) => m.trim().toLowerCase()));
function merchantOf(row) {
  if (row.merchant) return row.merchant.trim();
  const first = row.name.split(' · ')[0];
  if (row.name.includes(' · ') && KNOWN_MERCHANTS.has(first.trim().toLowerCase())) return first.trim();
  // "Fore Coffee · Iced Americano" tanpa field merchant
  const parts = row.name.split(' · ');
  if (parts.length === 2 && /^(fore coffee|point coffee|mcdonald|kfc|ikea|janji jiwa|kopi kenangan|chatime|starbucks|warteg)/i.test(parts[0])) {
    return parts[0].replace(/^Warteg$/i, '').trim() || null;
  }
  return null;
}

const DRINK_RX = /(minuman|kopi|coffee|teh|tea|jus|juice|susu|milk|latte|frappe|smoothie|es |soda|cola|sirup|boba|americano|espresso|cappuccino|matcha|chocolate drink|air mineral|yakult|wedang|bajigur|bandrek|cendol|dawet|thai tea|lemon|squash|float)/i;

function isDrink(row, name) {
  if (row.unit === 'ml') return true;
  if (/(es krim|ice cream|sundae|mcflurry|cone)/i.test(name)) return false;
  if (/^(iced?|hot) |\b(milo|frappe|frappuccino|latte|americano|espresso|cappuccino|macchiato|mocha|milk ?tea|thai tea|green tea|lemon tea|iced tea|teh|kopi|coffee|juice|jus|smoothie|soda|coca.cola|coke|sprite|fanta|float|mineral water|air mineral|boba|squash|lemonade|yakult|milkshake|shake)\b/i.test(name)) return true;
  const hay = `${name} ${row.category}`;
  if (/^(es |minuman)/i.test(name)) return true;
  return /^(minuman|kopi|teh|jus)/i.test(row.category) || (DRINK_RX.test(hay) && /minuman|coffee|chatime|boost|tea|kopi/i.test(row.category));
}

function venueOf(row, merchant) {
  const cat = `${row.category} ${row.cuisine}`.toLowerCase();
  if (row.kind === 'produk' || row.channel === 'kemasan') return 'kemasan';
  if (row.kind === 'bahan' || row.channel === 'masak') return 'masak';
  if (/warteg/.test(cat)) return 'warteg';
  if (/padang|minang/.test(cat)) return 'padang';
  if (/gorengan|jajanan|kaki lima|pasar|food atlas|angkringan|street/.test(cat)) return 'kakilima';
  if (merchant || /^(restoran|menu) ·/.test(row.category.toLowerCase())) return 'merchant';
  return 'umum';
}

const BREAKFAST = /(bubur|nasi uduk|lontong sayur|lontong opor|ketupat sayur|kupat tahu|roti|toast|oat|sereal|cereal|^telur|^egg|scramble|omelet|nasi kuning|susu|sandwich|muffin|pancake|croissant|serabi|surabi|lemper|arem|nasi pecel|pecel sayur|nasi kucing|bacang|bakpao|yogurt|granola|smoothie|nasi liwet|lontong kari|kue putu|ketan)/;
const SNACK = /(kue|cake|gorengan|bakwan|tahu goreng|tempe goreng|tempe mendoan|risol|pisang|buah|apel|jeruk|pepaya|semangka|melon|yogurt|keripik|kerupuk|camilan|cookie|donat|donut|martabak manis|terang bulan|klepon|onde|lapis|bolu|pastel|lumpia|cireng|cilok|siomay|batagor|seblak|es krim|ice cream|puding|pudding|jelly|kacang|almond|biskuit|wafer|cokelat|chocolate|brownies|cendol|dawet|kolak|bubur kacang|roti bakar|pisang goreng|crepes|waffle|churros|mochi|dimsum|dim sum|takoyaki|cimol|telur gulung|sosis|nugget)/;
const MAIN = /(nasi|rice|mie|mi |bakmi|noodle|kwetiau|bihun|soto|sop|sup|bakso|ayam|chicken|ikan|fish|daging|beef|sapi|kambing|rendang|sate|satay|gado|pecel|ketoprak|karedok|rawon|gulai|opor|pizza|burger|udon|ramen|steak|paket|bento|donburi|katsu|teriyaki|spaghetti|pasta|lasagna|curry|kari|tongseng|iga|bebek|lele|nila|gurame|cumi|udang|seafood|capcay|fuyunghai|pempek|lontong|ketupat|tahu tek|tahu campur|tumis|sayur|pepes|garang asem|sushi|rice bowl|wrap|kebab|shawarma)/;

function slotsOf(name, row, drink) {
  const n = norm(`${name} ${row.category}`);
  const s = new Set();
  if (drink) {
    s.add('snack');
    if (/kopi|coffee|teh|tea|susu|milk|latte|americano|espresso|cappuccino/.test(n)) s.add('sarapan');
    return [...s];
  }
  if (BREAKFAST.test(n)) s.add('sarapan');
  if (SNACK.test(n) || /camilan|kue|jajanan|gorengan|roti|bakery|dessert/.test(norm(row.category))) s.add('snack');
  if (MAIN.test(n)) s.add('utama');
  if (s.size === 0) s.add(row.kind === 'bahan' ? 'utama' : 'utama');
  return [...s];
}

/** Porsi umum (gram) untuk makanan per-gram yang belum punya berat porsi. */
function defaultServing(name, row, drink, merchant) {
  if (row.unit === 'ml' || drink) {
    if (/chatime|boost|fore|point coffee|janji jiwa|kenangan|starbucks|tuku|mixue|haus|teguk|chagee|gong cha/i.test(`${merchant ?? ''} ${row.category} ${name}`)) {
      return { g: 400, label: 'Gelas reguler gerai (±400 ml)', est: true };
    }
    return { g: 250, label: '1 gelas (250 ml)', est: true };
  }
  const n = norm(name);
  if (/warteg/i.test(row.category) && !/(nasi|sayur|sop|sup|soto|gulai|lodeh|asem|bening)/.test(n)) {
    if (/(telur|tahu|tempe|perkedel|bakwan|mendoan)/.test(n)) return { g: 60, label: '1 potong/butir lauk (±60 g, perkiraan)', est: true };
    return { g: 100, label: '1 porsi lauk (±100 g, perkiraan)', est: true };
  }
  const rules = [
    [/^(nasi goreng|mie goreng|mi goreng|kwetiau|bihun goreng|nasi uduk|nasi kuning|nasi campur|nasi rames|nasi padang|nasi bungkus|nasi liwet)/, 350, '1 piring'],
    [/(soto|bakso|rawon|sop |sup |mie ayam|mi ayam|bakmi|ramen|udon|pho|laksa|tongseng|gulai)/, 400, '1 mangkuk'],
    [/(bubur)/, 300, '1 mangkuk'],
    [/(gado|pecel|ketoprak|karedok|lotek|tahu tek|lontong|ketupat)/, 350, '1 piring'],
    [/(sate|satay)/, 150, '10 tusuk'],
    [/(martabak manis|terang bulan)/, 100, '1 potong besar'],
    [/(martabak telur)/, 150, '2 potong'],
    [/(pizza)/, 110, '1 slice'],
    [/(burger|sandwich|kebab)/, 200, '1 buah'],
    [/(gorengan|bakwan|tahu goreng|tempe goreng|mendoan|risol|pastel|lumpia|cireng|perkedel|pisang goreng|kroket)/, 50, '1 buah'],
    [/(kue|klepon|onde|lemper|lapis|bolu|serabi|surabi|dadar gulung|putu|apem|nagasari|getuk|lupis|cucur|wajik|dodol|bika)/, 50, '1 buah'],
    [/(siomay|batagor|pempek|cilok|cimol|dimsum|dim sum)/, 200, '1 porsi'],
    [/(roti|bread|toast|croissant|donat|donut|muffin)/, 60, '1 buah'],
    [/(keripik|kerupuk|emping|rempeyek|peyek|chips|biskuit|wafer|cookie)/, 30, '1 bungkus kecil / segenggam'],
    [/(ayam goreng|ayam bakar|ayam penyet|ayam geprek)/, 120, '1 potong + sambal'],
    [/(ikan|lele|nila|gurame|bandeng|tongkol|cumi|udang)/, 100, '1 potong / porsi lauk'],
    [/(rendang|daging|empal|semur)/, 80, '1 potong'],
    [/(tahu|tempe)/, 50, '1 potong'],
    [/(sayur|tumis|capcay|urap|lalap)/, 100, '1 porsi sayur'],
    [/(es krim|ice cream|puding|pudding|jelly|agar)/, 100, '1 cup'],
    [/(buah|apel|jeruk|pisang|pepaya|semangka|melon|mangga|salak|anggur)/, 100, '1 porsi buah'],
    [/(nasi)/, 300, '1 piring'],
  ];
  for (const [rx, g, label] of rules) if (rx.test(n)) return { g, label: `${label} (±${g} g, perkiraan)`, est: true };
  if (row.kind === 'bahan') return { g: 100, label: '100 g', est: false };
  return { g: 250, label: '1 porsi (±250 g, perkiraan)', est: true };
}

function confidence(row) {
  const c = (row.conf ?? '').toLowerCase();
  const src = (row.src ?? '').toLowerCase();
  if (c.includes('ditahan')) return 'C';
  if (row.rest?.ev === 'OFFICIAL_NUTRITION' || row.kind === 'produk' || src.includes('usda') || src.includes('openfoodfacts')) return 'A';
  if (c.includes('resmi')) return 'A';
  if (c.includes('dihitung') || c.includes('resep') || c === '') return 'B';
  return 'C';
}

const out = [];
const seen = new Map();
for (const row of rows) {
  const merchant = merchantOf(row);
  const name = cleanName({ ...row, merchant });
  const drink = isDrink(row, name);
  const basis = row.unit === 'porsi' ? 'porsi' : row.unit;
  const p = row.per100g ?? {};
  const kcal = val(p.energy);
  const item = {
    id: shortId(row.id),
    n: name,
    m: merchant,
    cat: row.category,
    b: basis,
    kcal: r1(kcal),
    p: r1(val(p.proteinG)),
    c: r1(val(p.carbG)),
    f: r1(val(p.fatG)),
    conf: kcal === null ? null : confidence(row),
    v: venueOf(row, merchant),
    s: slotsOf(name, row, drink),
    d: drink ? 1 : 0,
    a: [...new Set((row.aliases ?? []).filter((x) => !/::|^review:/.test(x) && norm(x) !== norm(name) && norm(x) !== norm(merchant ?? '')))].slice(0, 4),
    rec: row.rec && kcal !== null && row.conf !== 'Ditahan QA' ? 1 : 0,
  };
  if (basis !== 'porsi') {
    let sg = row.servingGrams;
    let label = null;
    let est = false;
    if (row.prod?.ss && /^(g|ml)$/i.test(row.prod.su ?? '')) {
      sg = row.prod.ss;
      label = `1 sajian label (${row.prod.ss} ${row.prod.su})`;
    }
    if (!sg) {
      const d = defaultServing(name, row, drink, merchant);
      sg = d.g;
      label = d.label;
      est = d.est;
    }
    item.sg = sg;
    item.sl = label ?? `1 porsi (${sg} ${basis})`;
    if (est) item.se = 1;
    if (row.prod?.ps && /^(g|ml)$/i.test(row.prod.pu ?? '') && row.prod.ps !== sg) {
      item.pk = row.prod.ps; // isi satu kemasan
    }
  } else {
    item.sl = row.portion && !/sesuai sajian/i.test(row.portion) ? row.portion : '1 porsi sajian gerai';
    if (row.rest?.g) item.sg = row.rest.g;
  }
  // de-dupe identik (nama+merek+basis+kcal)
  const key = `${norm(item.n)}|${norm(item.m ?? '')}|${item.b}|${item.kcal}`;
  if (seen.has(key)) continue;
  seen.set(key, item);
  out.push(item);
}

// ---- Estimasi kemiripan untuk item tanpa gizi ----
const known = out.filter((x) => x.kcal !== null && x.p !== null && x.c !== null && x.f !== null);
const tokIndex = new Map();
for (const k of known) {
  k._t = tokens(k.n);
  for (const t of k._t) {
    if (!tokIndex.has(t)) tokIndex.set(t, []);
    tokIndex.get(t).push(k);
  }
}
const FOOD_WORD = /^(bakmi|mie|mi|nasi|rice|roti|kopi|coffee|tea|teh|sushi|ayam|chicken|pizza|burger|donuts?|udon|ramen|steak|bakso|soto|sate)$/;
const NOISE = ['estimasi', 'model', 'promo', 'new', 'baru', 'ori', 'original', 'crackers', 'cracker'];
const SIZE_WORDS = new Set(['whole', 'family', 'bucket', 'paket', 'combo', 'jumbo', 'large', 'double', 'triple', 'gede', 'banget', 'besar', 'kecil', 'mini', 'big', 'super', 'mega', 'box', 'party', 'set', 'meal', 'pamer', 'panas', 'pahe', 'hemat', 'duo', 'trio', 'sharing', 'platter', 'sultan', 'xl', 'liter', 'botol', 'reguler', 'regular', 'medium', 'small', 'sedang', 'porsi', 'half', 'ekstra', 'extra']);
// buang item tanpa gizi yang namanya identik dengan item bergizi (duplikat)
const knownKeys = new Set(known.map((k) => `${norm(k.n)}|${norm(k.m ?? '')}`));
for (let i = out.length - 1; i >= 0; i -= 1) {
  const x = out[i];
  if (x.kcal === null && knownKeys.has(`${norm(x.n)}|${norm(x.m ?? '')}`)) out.splice(i, 1);
}
let estimated = 0;
for (const x of out) {
  if (x.kcal !== null) continue;
  const t = tokens(x.n);
  if (t.size === 0) continue;
  const cand = new Set();
  for (const tok of t) for (const k of tokIndex.get(tok) ?? []) cand.add(k);
  let best = null;
  let bestScore = 0;
  const nums = (set) => [...set].filter((z) => /\d/.test(z)).sort().join(',');
  for (const k of cand) {
    if (k.b !== x.b || k.d !== x.d) continue;
    if (nums(t) !== nums(k._t)) continue; // "PaMer 7" != "PaMer 5"
    let inter = 0;
    const diff = [];
    for (const tok of t) if (k._t.has(tok)) inter += 1; else diff.push(tok);
    for (const tok of k._t) if (!t.has(tok)) diff.push(tok);
    if ((x.m ?? '') !== (k.m ?? '')) continue; // hanya dari merek yang sama
    // Beda kata hanya boleh kata "noise" (merek, label estimasi). Beda bahan/ukuran
    // ("Nasi Ayam Goreng" vs "Ayam Goreng", "Small" vs "Reguler") = tolak.
    const noise = new Set([...[...tokens(x.m ?? '')].filter((z) => !FOOD_WORD.test(z)), ...NOISE]);
    if (diff.some((z) => !noise.has(z) || SIZE_WORDS.has(z))) continue;
    const score = inter / (t.size + k._t.size - inter);
    if (score > bestScore) {
      bestScore = score;
      best = k;
    }
  }
  if (best && bestScore >= 0.5) {
    x.kcal = best.kcal;
    x.p = best.p;
    x.c = best.c;
    x.f = best.f;
    x.conf = 'E';
    x.ref = best.m ? `${best.n} (${best.m})` : best.n;
    estimated += 1;
  }
}
for (const k of known) delete k._t;

// ---- Estimasi AI untuk sisa item tanpa gizi (data/ai-estimates-*.tsv) ----
// Format: id \t kcal \t protein \t karbo \t lemak [\t berat_sajian \t label_sajian]
// Nilai per porsi untuk basis "porsi", per 100 g/ml untuk basis g/ml.
const aiRows = new Map();
for (const file of readdirSync('data').filter((f) => /^ai-estimates-\d+\.tsv$/.test(f)).sort()) {
  for (const line of readFileSync(`data/${file}`, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [id, kcal, p, c, f, sg, sl] = line.split('\t');
    aiRows.set(id, { kcal: +kcal, p: +p, c: +c, f: +f, sg: sg ? +sg : null, sl: sl || null });
  }
}
let aiFilled = 0;
const atwaterWarn = [];
for (const x of out) {
  if (x.kcal !== null) continue;
  const e = aiRows.get(x.id);
  if (!e) continue;
  if (![e.kcal, e.p, e.c, e.f].every(Number.isFinite)) throw new Error(`Estimasi AI tidak valid: ${x.id}`);
  const atw = 4 * e.p + 4 * e.c + 9 * e.f;
  if (e.kcal > 20 && Math.abs(atw - e.kcal) / e.kcal > 0.2) atwaterWarn.push(`${x.id} ${x.n}: ${e.kcal} vs ${atw}`);
  Object.assign(x, { kcal: e.kcal, p: e.p, c: e.c, f: e.f, conf: 'AI', rec: 0 });
  if (x.b !== 'porsi' && e.sg) {
    x.sg = e.sg;
    x.sl = e.sl ?? `1 porsi (${e.sg} ${x.b})`;
    delete x.se;
  }
  aiFilled += 1;
}
// ---- Makro yang kosong: lengkapi dari sisa energi (Atwater) ----
// Satu makro kosong -> sisa kalori dibagi 4 atau 9. Beberapa kosong -> sisa energi
// dibagi dengan pola umum (minuman: karbo; makanan: P 15% / K 50% / L 35%).
let macroFilled = 0;
for (const x of out) {
  const keys = ['p', 'c', 'f'].filter((k) => x[k] === null || x[k] === undefined);
  if (!keys.length || x.kcal === null) continue;
  const used = (x.p ?? 0) * 4 + (x.c ?? 0) * 4 + (x.f ?? 0) * 9;
  const rest = Math.max(0, x.kcal - used);
  const share = x.d ? { p: 0.02, c: 0.9, f: 0.08 } : { p: 0.15, c: 0.5, f: 0.35 };
  const tot = keys.reduce((a, k) => a + share[k], 0);
  for (const k of keys) x[k] = r1((rest * share[k]) / tot / (k === 'f' ? 9 : 4));
  x.mx = 1; // makro sebagian dihitung otomatis
  macroFilled += 1;
}
if (atwaterWarn.length) console.warn('Atwater menyimpang >20%:\n' + atwaterWarn.join('\n'));

// ---- Makanan inti harian (satuan rumah tangga, gizi per 100 g) ----
for (const cf of CORE_FOODS) out.unshift({ ...cf, core: 1 });

// ---- Menu Indonesia tambahan + USDA SR Legacy ----
const keyOf = (x) => `${norm(x.n)}|${norm(x.m ?? '')}`;
const have = new Set(out.map(keyOf));
let extraAdded = 0;
for (const x of loadExtraFoods()) {
  if (have.has(keyOf(x))) continue;
  have.add(keyOf(x));
  out.push(x);
  extraAdded += 1;
}
let composedAdded = 0;
for (const x of composedFoods()) {
  if (have.has(keyOf(x))) continue;
  have.add(keyOf(x));
  out.push(x);
  composedAdded += 1;
}
let usdaAdded = 0;
for (const x of loadUsdaFoods()) {
  const k = `usda|${norm(x.a[0] ?? x.n)}`;
  if (have.has(k)) continue;
  have.add(k);
  out.push(x);
  usdaAdded += 1;
}
let openAdded = 0;
for (const x of [...loadBlsFoods(), ...loadIfctFoods()]) {
  const k = `open|${norm(x.a[0] ?? x.n)}`;
  if (have.has(k)) continue;
  have.add(k);
  out.push(x);
  openAdded += 1;
}

let generatedAdded = 0;
for (const x of await loadGeneratedFoods()) {
  delete x._file;
  if (have.has(keyOf(x)) || out.some((y) => y.id === x.id)) continue;
  have.add(keyOf(x));
  out.push(x);
  generatedAdded += 1;
}
for (const [id, patch] of loadCorrections()) {
  const x = out.find((y) => y.id === id);
  if (x) Object.assign(x, patch);
}

const stats = {
  generated: generatedAdded,
  total: out.length,
  withNutrition: out.filter((x) => x.kcal !== null).length,
  estimatedBySimilarity: estimated,
  estimatedByAI: aiFilled,
  macrosCompleted: macroFilled,
  indonesianExtra: extraAdded,
  usda: usdaAdded,
  composed: composedAdded,
  blsIfct: openAdded,
  missingMacros: out.filter((x) => x.p === null || x.c === null || x.f === null).length,
  stillUnknown: out.filter((x) => x.kcal === null).length,
  recommendable: out.filter((x) => x.rec).length,
  byVenue: out.reduce((a, x) => ((a[x.v] = (a[x.v] ?? 0) + 1), a), {}),
};
// Ringkas: buang field kosong/bawaan (dipulihkan oleh loadFoods di aplikasi).
const compact = out.map((x) => {
  const y = { ...x };
  if (y.m === null) delete y.m;
  if (Array.isArray(y.a) && y.a.length === 0) delete y.a;
  if (Array.isArray(y.s) && y.s.length === 0) delete y.s;
  if (y.rec === 0) delete y.rec;
  if (y.d === 0) delete y.d;
  return y;
});
writeFileSync('public/foods.json', JSON.stringify({ version: 2, builtFrom: 'NOURISH V26 export + menu Indonesia tambahan + variasi per komponen + USDA SR Legacy + BLS 4.0 + IFCT 2017', stats, items: compact }));
console.log(JSON.stringify(stats, null, 1));
