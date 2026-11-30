/**
 * F3 — Bakery: roti manis, roti tawar/sobek, pastry, donat, cake slice, bolu, lapis, kue kering
 * untuk toko roti generik dan chain nyata (Holland Bakery, Monami, BreadTalk, Majestyk, Roti Boy,
 * Tous les Jours, Paris Baguette, J.CO, Dunkin', Krispy Kreme, Sari Roti, Kartika Sari, The Harvest).
 *
 * Metode: dekomposisi adonan (komponen X di f3-common) + isian/topping dengan berat per buah realistis:
 * roti manis 70–90 g, roti unyil ±20 g, donat 50–70 g, croissant 55–70 g, cake slice 80–110 g.
 * Semua conf 'AI' (tebakan komposisi, dapat buffer) kecuali disebut lain.
 * Nama menu brand memakai nama generik yang lazim dijual; nilai = estimasi, bukan label resmi.
 */
import { piece, scale, dedupe } from './f3-common.mjs';
import { mk } from './lib.mjs';

const SELAI_KACANG = [588, 25, 20, 50];

// ---- isian roti manis (per roti reguler, ±60 g adonan) ----
const FILL = {
  'Cokelat': [['coklat_isi', 20]],
  'Keju': [['keju_olahan', 12], ['buttercream', 6]],
  'Cokelat Keju': [['coklat_isi', 14], ['keju_olahan', 10]],
  'Srikaya': [['srikaya', 22]],
  'Kacang Merah': [['pasta_kmerah', 28]],
  'Kacang Hijau': [['pasta_khijau', 28]],
  'Kelapa': [['unti', 22]],
  'Abon': [['abon', 12], ['mayones', 6]],
  'Abon Pedas': [['abon', 12], ['mayones', 6], ['saus_sambal', 4]],
  'Sosis': [['sosis_sapi', 30], ['mayones', 4], ['saus_tomat', 4]],
  'Sosis Keju': [['sosis_sapi', 30], ['keju_olahan', 8], ['mayones', 4]],
  'Daging Asap Keju': [['daging_asap', 15], ['keju_olahan', 10], ['mayones', 6]],
  'Pisang Cokelat': [['pisang', 30], ['coklat_isi', 12]],
  'Pisang Keju': [['pisang', 30], ['keju_olahan', 8], ['skm', 5]],
  'Kismis': [['kismis', 12], ['margarin', 4]],
  'Mocca': [['buttercream', 15]],
  'Pandan Srikaya': [['srikaya', 22]],
  'Durian': [['durian', 15], ['buttercream', 8]],
  'Blueberry': [['selai_buah', 22]],
  'Strawberry': [['selai_buah', 22]],
  'Nanas': [['selai_buah', 22]],
  'Custard': [['custard', 25]],
  'Meses': [['meses', 12], ['margarin', 6]],
  'Tuna Mayo': [['tuna_mayo', 25]],
  'Ayam Pedas': [['ayam_suwir', 25], ['saus_sambal', 4]],
  'Ragout Ayam': [['ragout', 30]],
  'Bakso': [['bakso_sapi', 25], ['saus_sambal', 4], ['mayones', 4]],
  'Kornet': [['kornet', 20], ['mayones', 4]],
  'Telur Mayo': [['telur', 30], ['mayones', 8]],
  'Cream Cheese': [['krim_keju', 25]],
  'Mentega Gula': [['margarin', 8], ['gula', 6]],
  'Cokelat Kacang': [['coklat_isi', 14], ['kacang_tanah', 8]],
  'Selai Kacang': [[SELAI_KACANG, 18]],
  'Ubi Ungu': [['ubi_rebus', 22], ['gula', 5], ['margarin', 3]],
  'Green Tea': [['custard', 22], ['matcha_bubuk', 1]],
  'Keju Susu': [['keju_olahan', 10], ['skm', 8]],
};
const SAVORY = new Set(['Abon', 'Abon Pedas', 'Sosis', 'Sosis Keju', 'Daging Asap Keju', 'Tuna Mayo', 'Ayam Pedas', 'Ragout Ayam', 'Bakso', 'Kornet', 'Telur Mayo']);
const slotRoti = (k) => (SAVORY.has(k) ? ['sarapan', 'snack'] : ['snack', 'sarapan']);

function roti(name, fillKey, { m = null, cat, v, dough = 60, k = 1, base = 'roti_manis', label = 'buah', a = [] } = {}) {
  const parts = [[base, dough], ...scale(FILL[fillKey], k)];
  const g = Math.round(parts.reduce((s, [, x]) => s + x, 0));
  return piece({ n: name, m, cat: cat ?? (m || 'Roti & Kue'), v: v ?? (m ? 'merchant' : 'umum'), s: slotRoti(fillKey), a, sl: `1 ${label} (±${g} g)` }, parts);
}

// ---- donat ----
const DTOP = {
  'Gula Halus': [['gula', 6]],
  'Meses': [['coating_cok', 6], ['meses', 8]],
  'Cokelat': [['coating_cok', 14]],
  'Cokelat Kacang': [['coating_cok', 12], ['kacang_tanah', 6]],
  'Keju': [['buttercream', 6], ['keju_olahan', 10]],
  'Keju Susu': [['keju_olahan', 8], ['skm', 8]],
  'Glaze': [['glaze', 12]],
  'Strawberry': [['coating_putih', 12], ['sprinkle', 2]],
  'Tiramisu': [['coating_putih', 12], ['cokelat_bubuk', 1]],
  'Green Tea': [['coating_putih', 12], ['matcha_bubuk', 1]],
  'Cokelat Putih': [['coating_putih', 14]],
  'Oreo': [['coating_putih', 10], ['oreo', 8]],
  'Kelapa': [['coating_putih', 8], ['kelapa_parut', 8]],
  'Almond': [['coating_cok', 12], ['almond', 6]],
  'Sprinkle Warna': [['coating_cok', 10], ['sprinkle', 5]],
};
function donat(name, top, { m = null, base = 'donat', dough = 45, k = 1, a = [], cat } = {}) {
  const parts = [[base, dough], ...scale(DTOP[top], k)];
  const g = Math.round(parts.reduce((s, [, x]) => s + x, 0));
  return piece({ n: name, m, cat: cat ?? (m || 'Donat'), v: m ? 'merchant' : 'umum', s: ['snack', 'sarapan'], a, sl: `1 pcs (±${g} g)` }, parts);
}
const BOMB = { 'Custard': [['custard', 25]], 'Cokelat': [['coklat_isi', 22]], 'Strawberry': [['selai_buah', 25]], 'Blueberry': [['selai_buah', 25]], 'Keju': [['krim_keju', 22]], 'Srikaya': [['srikaya', 25]] };

// ---- cake slice (berat per potong) ----
const CAKE = {
  'Black Forest': [['sponge', 50], ['whipped_cream', 30], ['selai_buah', 10], ['meses', 6]],
  'Tiramisu': [['sponge', 35], ['krim_keju', 40], ['whipped_cream', 15], ['cokelat_bubuk', 1]],
  'Cheesecake Panggang': [['cheesecake', 85], ['kulit_kue_kering', 15]],
  'Japanese Cheesecake': [['cheesecake', 45], ['sponge', 35]],
  'Blueberry Cheesecake': [['cheesecake', 75], ['kulit_kue_kering', 15], ['selai_buah', 15]],
  'Strawberry Cheesecake': [['cheesecake', 75], ['kulit_kue_kering', 15], ['selai_buah', 15]],
  'Red Velvet': [['bolu', 65], ['cc_frosting', 25]],
  'Opera Cake': [['bolu', 45], ['buttercream', 20], ['ganache', 15]],
  'Chocolate Fudge Cake': [['bolu', 60], ['ganache', 30]],
  'Rainbow Cake': [['bolu', 60], ['whipped_cream', 30]],
  'Mocca Cake': [['bolu', 60], ['buttercream', 25]],
  'Tart Buah': [['kulit_kue_kering', 40], ['custard', 35], ['mangga', 25], ['glaze', 5]],
  'Mille Crepes Original': [['kulit_dadar', 45], ['whipped_cream', 40]],
  'Mille Crepes Durian': [['kulit_dadar', 40], ['whipped_cream', 30], ['durian', 20]],
  'Carrot Cake': [['bolu', 70], ['wortel', 10], ['cc_frosting', 20]],
  'Banana Cake': [['bolu', 80], ['pisang', 20]],
  'Butter Cake': [['bolu', 80]],
  'Kue Tart Fresh Cream': [['sponge', 55], ['whipped_cream', 35], ['selai_buah', 5]],
  'Kue Tart Buttercream': [['bolu', 60], ['buttercream', 30]],
  'Castella Original': [['sponge', 80]],
  'Ogura Cake': [['chiffon', 80]],
  'Lava Cake Cokelat': [['brownies', 60], ['ganache', 20]],
  'Apple Pie': [['kulit_kue_kering', 45], [[60, 0.3, 15, 0.2], 35], ['gula', 8]],
};
const cake = (n, key, { m = null, cat, a = [], k = 1 } = {}) => {
  const parts = scale(CAKE[key], k);
  const g = Math.round(parts.reduce((s, [, x]) => s + x, 0));
  return piece({ n, m, cat: cat ?? (m || 'Cake & Bolu'), v: m ? 'merchant' : 'umum', s: ['snack'], a, sl: `1 potong (±${g} g)` }, parts);
};

// bolu / lapis per potong (sekitar 1/12–1/16 loyang)
const BOLU = {
  'Bolu Pandan': [['chiffon', 50]],
  'Bolu Marmer': [['bolu', 50]],
  'Bolu Ketan Hitam': [['bolu', 50]],
  'Bolu Gulung Keju': [['sponge', 40], ['buttercream', 10], ['keju_olahan', 8]],
  'Bolu Gulung Cokelat': [['sponge', 40], ['buttercream', 8], ['meses', 6]],
  'Bolu Gulung Srikaya': [['sponge', 40], ['srikaya', 15]],
  'Bolu Gulung Strawberry': [['sponge', 40], ['selai_buah', 15]],
  'Bolu Gulung Mocca': [['sponge', 40], ['buttercream', 15]],
  'Chiffon Pandan': [['chiffon', 45]],
  'Chiffon Cokelat': [['chiffon', 45]],
  'Chiffon Keju': [['chiffon', 40], ['keju_olahan', 5]],
  'Lapis Legit Original': [['lapis_legit', 30]],
  'Lapis Legit Prunes': [['lapis_legit', 28], [[240, 2.2, 64, 0.4], 5]],
  'Lapis Legit Keju': [['lapis_legit', 27], ['keju_cheddar', 4]],
  'Lapis Surabaya': [['lapis_sby', 45], ['selai_buah', 5]],
  'Brownies Panggang': [['brownies', 45]],
  'Brownies Kukus': [['brownies_kukus', 50]],
  'Brownies Keju': [['brownies', 40], ['keju_olahan', 6]],
  'Brownies Almond': [['brownies', 42], ['almond', 4]],
  'Cake Pisang': [['bolu', 45], ['pisang', 10]],
  'Bolu Kukus Pandan': [['sponge', 40], ['margarin', 2]],
};
const bolu = (n, key, { m = null, cat, a = [] } = {}) => {
  const parts = BOLU[key];
  const g = Math.round(parts.reduce((s, [, x]) => s + x, 0));
  return piece({ n, m, cat: cat ?? (m || 'Cake & Bolu'), v: m ? 'merchant' : 'umum', s: ['snack'], a, sl: `1 potong (±${g} g)` }, parts);
};

// pastry
const PASTRY = {
  'Croissant Butter': [['croissant', 60]],
  'Croissant Cokelat': [['croissant', 60], ['coklat_isi', 12]],
  'Croissant Keju': [['croissant', 60], ['keju_cheddar', 10]],
  'Croissant Almond': [['croissant', 60], ['almond', 10], ['buttercream', 10], ['gula', 3]],
  'Croissant Daging Asap Keju': [['croissant', 60], ['daging_asap', 15], ['keju_olahan', 10]],
  'Croissant Tuna': [['croissant', 60], ['tuna_mayo', 25]],
  'Pain au Chocolat': [['croissant', 60], ['dark_choc_55', 10]],
  'Danish Keju': [['danish', 60], ['krim_keju', 15], ['keju_olahan', 5]],
  'Danish Blueberry': [['danish', 60], ['selai_buah', 18]],
  'Danish Strawberry': [['danish', 60], ['selai_buah', 18]],
  'Danish Peach': [['danish', 60], [[54, 0.5, 14, 0.1], 25], ['custard', 10]],
  'Danish Cokelat': [['danish', 60], ['coklat_isi', 15]],
  'Danish Sosis': [['danish', 55], ['sosis_sapi', 30], ['saus_tomat', 4]],
  'Cheese Stick': [['puff', 30], ['keju_cheddar', 6]],
  'Pastry Sosis (Sausage Roll)': [['puff', 40], ['sosis_sapi', 30]],
  'Pastry Ayam': [['puff', 40], ['ragout', 30]],
  'Egg Tart': [['kulit_kue_kering', 25], [[150, 6, 15, 7], 35]],
  'Pie Susu': [['kulit_kue_kering', 25], [[200, 5, 28, 7.5], 20]],
  'Kue Sus Vla': [[[360, 9, 25, 25], 15], ['vla', 35]],
  'Kue Sus Cokelat': [[[360, 9, 25, 25], 15], ['vla', 30], ['coating_cok', 6]],
  'Pizza Roti Mini': [['roti_manis', 55], ['saus_tomat', 8], ['sosis_sapi', 15], ['keju_mozza', 12]],
  'Roti Burger Mini': [['roti_soft', 45], [[230, 15, 5, 16.5], 30], ['mayones', 5], ['sayur_daun', 5]],
  'Hot Dog Roti': [['roti_soft', 50], ['sosis_sapi', 40], ['mayones', 5], ['saus_tomat', 6]],
};
const pastry = (n, key, { m = null, cat, a = [] } = {}) => {
  const parts = PASTRY[key];
  const g = Math.round(parts.reduce((s, [, x]) => s + x, 0));
  const savory = /Sosis|Ayam|Tuna|Daging|Pizza|Burger|Hot Dog/.test(key);
  return piece({ n, m, cat: cat ?? (m || 'Roti & Kue'), v: m ? 'merchant' : 'umum', s: savory ? ['sarapan', 'snack'] : ['snack', 'sarapan'], a, sl: `1 pcs (±${g} g)` }, parts);
};

// kue kering per keping
const KERING = {
  'Nastar': [['kulit_kue_kering', 7], ['selai_buah', 3]],
  'Kastengel': [['kulit_kue_kering', 5], ['keju_cheddar', 2.5]],
  'Putri Salju': [['kulit_kue_kering', 6], ['gula', 1.5]],
  'Lidah Kucing': [['kulit_kue_kering', 4]],
  'Kue Semprit': [['kulit_kue_kering', 6]],
  'Kue Kacang': [['kulit_kue_kering', 4], ['kacang_tanah', 3]],
  'Cookies Choco Chip': [['kulit_kue_kering', 12], ['dark_choc_55', 3]],
  'Sagu Keju': [[[470, 3.5, 66, 21], 5], ['keju_cheddar', 1]],
  'Kue Bawang': [[[500, 7, 55, 28], 5]],
  'Almond Cookies': [['kulit_kue_kering', 6], ['almond', 2]],
  'Choco Mede': [['kulit_kue_kering', 6], ['coating_cok', 2], ['kacang_mete', 1.5]],
  'Kue Kenari': [['kulit_kue_kering', 5], ['almond', 2.5]],
};
const kering = (n, key, { m = null, cat, a = [] } = {}) => {
  const parts = KERING[key];
  const g = Math.round(parts.reduce((s, [, x]) => s + x, 0) * 10) / 10;
  return piece({ n, m, cat: cat ?? (m || 'Kue Kering'), v: m ? 'merchant' : 'umum', s: ['snack'], a, sl: `1 keping (±${g} g)` }, parts);
};

// ---- roti tawar & sobek generik ----
function rotiPolos() {
  const out = [];
  const tawar = [
    ['Roti tawar susu', 'roti_soft', 30], ['Roti tawar kupas', 'roti_tawar', 25], ['Roti tawar pandan', 'roti_manis', 30],
    ['Roti tawar cokelat', 'roti_manis', 30], ['Roti tawar kismis', 'roti_manis', 32], ['Roti tawar keju', 'roti_soft', 30],
    ['Roti tawar gandum utuh (whole wheat)', 'roti_gandum', 30], ['Roti tawar shokupan', 'roti_soft', 35],
  ];
  for (const [n, b, g] of tawar) out.push(piece({ n: `${n} (1 lembar)`, cat: 'Roti tawar', s: ['sarapan'], a: ['roti tawar', 'roti'], sl: `1 lembar (±${g} g)` }, [[b, g]]));
  const sobek = { 'Cokelat': 'Cokelat', 'Keju': 'Keju', 'Srikaya': 'Srikaya', 'Kacang': 'Cokelat Kacang', 'Cokelat Keju': 'Cokelat Keju', 'Pandan': 'Pandan Srikaya', 'Blueberry': 'Blueberry', 'Strawberry': 'Strawberry' };
  for (const [nm, fk] of Object.entries(sobek)) {
    out.push(roti(`Roti sobek ${nm.toLowerCase()} (1 sobekan)`, fk, { dough: 35, k: 0.5, label: 'sobekan', cat: 'Roti tawar', a: ['roti sobek'] }));
    out.push(roti(`Roti sobek ${nm.toLowerCase()} (1 bungkus isi 4)`, fk, { dough: 140, k: 2, label: 'bungkus', cat: 'Roti tawar', a: ['roti sobek'] }));
  }
  const etc = [
    ['Roti sisir mentega (1 potong)', [['roti_manis', 45], ['margarin', 6], ['gula', 4]], '1 potong'],
    ['Roti kasur (1 sobekan)', [['roti_soft', 35]], '1 sobekan'],
    ['Roti gambang Betawi', [['roti_manis', 70], ['gula_aren', 6], ['wijen', 2]], '1 buah'],
    ['Roti buaya (1 potong)', [['roti_manis', 60]], '1 potong'],
    ['Roti bluder Madiun original', [['roti_soft', 60], ['mentega', 5], ['telur', 5]], '1 buah'],
    ['Roti bluder keju', [['roti_soft', 60], ['mentega', 5], ['keju_cheddar', 8]], '1 buah'],
    ['Roti bluder cokelat', [['roti_soft', 60], ['mentega', 5], ['coklat_isi', 12]], '1 buah'],
    ['Roti kopi (Mexican bun)', [['roti_manis', 55], ['bolu', 12], ['mentega', 6]], '1 buah'],
    ['Roti bantal gula', [['donat', 50], ['gula', 6]], '1 buah'],
    ['Roti burger bun polos', [['roti_soft', 55], ['wijen', 1]], '1 buah'],
    ['Roti hot dog polos', [['roti_soft', 50]], '1 buah'],
    ['Bagel polos', [[[257, 10, 50, 1.6], 95]], '1 buah'],
    ['Baguette (1 potong 10 cm)', [['baguette', 50]], '1 potong'],
    ['Roti kukus srikaya', [['roti_manis', 50], ['srikaya', 20]], '1 buah'],
    ['Roti boy / kopi bun (generik)', [['roti_manis', 55], ['bolu', 12], ['mentega', 8]], '1 buah'],
    ['Roti maryam cokelat keju', [[[330, 6.5, 45, 14], 80], ['coklat_isi', 12], ['keju_olahan', 10]], '1 lembar'],
    ['Roti canai kari (1 lembar + kuah)', [[[330, 6.5, 45, 14], 80], ['kuah_kari_santan', 80]], '1 porsi'],
  ];
  for (const [n, parts, u] of etc) {
    const g = Math.round(parts.reduce((s, [, x]) => s + x, 0));
    out.push(piece({ n, cat: 'Roti & Kue', s: ['sarapan', 'snack'], sl: `${u} (±${g} g)` }, parts));
  }
  return out;
}

function generik() {
  const out = [];
  for (const fk of Object.keys(FILL)) {
    const low = fk.toLowerCase();
    out.push(roti(`Roti isi ${low}`, fk, { dough: 60, a: ['roti manis'] }));
    out.push(roti(`Roti unyil ${low}`, fk, { dough: 16, k: 0.3, a: ['roti unyil', 'roti mini'] }));
    out.push(roti(`Roti isi ${low} jumbo`, fk, { dough: 90, k: 1.5, a: ['roti manis besar'] }));
  }
  for (const t of Object.keys(DTOP)) {
    out.push(donat(`Donat ${t.toLowerCase()}`, t, { a: ['donut'] }));
    out.push(donat(`Donat kentang ${t.toLowerCase()}`, t, { base: 'donat_kentang', dough: 50, a: ['donut kentang'] }));
    out.push(donat(`Donat mini ${t.toLowerCase()}`, t, { dough: 18, k: 0.4, a: ['donut mini'] }));
  }
  for (const [nm, parts] of Object.entries(BOMB)) {
    const p = [['donat', 45], ...parts, ['gula', 3]];
    const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
    out.push(piece({ n: `Bomboloni ${nm.toLowerCase()}`, cat: 'Donat', s: ['snack'], a: ['donat isi'], sl: `1 pcs (±${g} g)` }, p));
  }
  for (const k of Object.keys(CAKE)) out.push(cake(`${k} (1 potong)`, k));
  for (const k of Object.keys(BOLU)) out.push(bolu(`${k} (1 potong)`, k));
  for (const k of Object.keys(PASTRY)) out.push(pastry(k, k));
  for (const k of Object.keys(KERING)) out.push(kering(`${k} (1 keping)`, k));
  // muffin & cupcake
  const MUF = { 'Muffin cokelat': [['bolu', 80], ['dark_choc_55', 8]], 'Muffin blueberry': [['bolu', 80], ['selai_buah', 10]], 'Muffin keju': [['bolu', 80], ['keju_cheddar', 8]], 'Muffin pisang': [['bolu', 75], ['pisang', 15]], 'Cupcake buttercream': [['bolu', 45], ['buttercream', 20]], 'Cupcake red velvet': [['bolu', 45], ['cc_frosting', 20]] };
  for (const [n, p] of Object.entries(MUF)) {
    const g = Math.round(p.reduce((s, [, x]) => s + x, 0));
    out.push(piece({ n, cat: 'Cake & Bolu', s: ['snack', 'sarapan'], sl: `1 pcs (±${g} g)` }, p));
  }
  return out;
}

// ---- brand ----
function brandRoti(m, fills, opt) { return fills.map((fk) => roti(`Roti ${fk}`, fk, { m, ...opt })); }

function holland() {
  const m = 'Holland Bakery';
  const o = [];
  o.push(...brandRoti(m, ['Keju', 'Cokelat Keju', 'Srikaya', 'Kacang Merah', 'Kacang Hijau', 'Kelapa', 'Sosis', 'Sosis Keju', 'Daging Asap Keju', 'Pisang Cokelat', 'Pisang Keju', 'Kismis', 'Mocca', 'Pandan Srikaya', 'Durian', 'Blueberry', 'Strawberry', 'Nanas', 'Custard', 'Meses', 'Tuna Mayo', 'Ayam Pedas', 'Ragout Ayam', 'Kornet', 'Cream Cheese', 'Mentega Gula', 'Cokelat Kacang', 'Keju Susu', 'Green Tea', 'Ubi Ungu'], { dough: 65, a: ['holland', 'hb'] }));
  o.push(roti('Roti Kadet Cokelat', 'Cokelat', { m, dough: 50, k: 0.8, a: ['holland', 'kadet'] }));
  o.push(roti('Roti Kadet Keju', 'Keju', { m, dough: 50, k: 0.8, a: ['holland', 'kadet'] }));
  o.push(roti('Roti Kadet Kismis', 'Kismis', { m, dough: 50, k: 0.8, a: ['holland', 'kadet'] }));
  o.push(piece({ n: 'Roti Sisir Mentega (1 potong)', m, cat: m, v: 'merchant', s: ['sarapan', 'snack'], a: ['holland', 'roti sisir'], sl: '1 potong (±55 g)' }, [['roti_manis', 45], ['margarin', 6], ['gula', 4]]));
  o.push(piece({ n: 'Roti Tawar Kupas (1 lembar)', m, cat: m, v: 'merchant', s: ['sarapan'], a: ['holland'], sl: '1 lembar (±25 g)' }, [['roti_tawar', 25]]));
  o.push(piece({ n: 'Roti Tawar Gandum (1 lembar)', m, cat: m, v: 'merchant', s: ['sarapan'], a: ['holland'], sl: '1 lembar (±30 g)' }, [['roti_gandum', 30]]));
  o.push(piece({ n: 'Roti Tawar Susu (1 lembar)', m, cat: m, v: 'merchant', s: ['sarapan'], a: ['holland'], sl: '1 lembar (±30 g)' }, [['roti_soft', 30]]));
  for (const t of ['Gula Halus', 'Meses', 'Cokelat', 'Keju', 'Glaze', 'Strawberry', 'Tiramisu', 'Green Tea', 'Cokelat Kacang']) o.push(donat(`Donat ${t}`, t, { m, dough: 45, a: ['holland'] }));
  for (const k of ['Black Forest', 'Tiramisu', 'Cheesecake Panggang', 'Blueberry Cheesecake', 'Red Velvet', 'Opera Cake', 'Chocolate Fudge Cake', 'Rainbow Cake', 'Mocca Cake', 'Tart Buah', 'Kue Tart Fresh Cream', 'Kue Tart Buttercream', 'Banana Cake', 'Carrot Cake']) o.push(cake(`${k} Slice`, k, { m, a: ['holland', 'cake'] }));
  for (const k of Object.keys(BOLU)) o.push(bolu(`${k} (1 potong)`, k, { m, a: ['holland'] }));
  for (const k of ['Croissant Butter', 'Croissant Cokelat', 'Croissant Keju', 'Danish Keju', 'Danish Blueberry', 'Danish Peach', 'Danish Cokelat', 'Danish Sosis', 'Cheese Stick', 'Pastry Sosis (Sausage Roll)', 'Pastry Ayam', 'Egg Tart', 'Pie Susu', 'Kue Sus Vla', 'Kue Sus Cokelat', 'Pizza Roti Mini', 'Roti Burger Mini', 'Hot Dog Roti']) o.push(pastry(k, k, { m, a: ['holland'] }));
  for (const k of ['Nastar', 'Kastengel', 'Putri Salju', 'Lidah Kucing', 'Kue Semprit', 'Kue Kacang', 'Cookies Choco Chip', 'Sagu Keju', 'Almond Cookies', 'Choco Mede']) o.push(kering(`${k} (1 keping)`, k, { m, a: ['holland', 'kue lebaran'] }));
  return o;
}

function monami() {
  const m = 'Monami Bakery';
  const o = brandRoti(m, ['Cokelat', 'Keju', 'Cokelat Keju', 'Srikaya', 'Kacang Merah', 'Kacang Hijau', 'Kelapa', 'Abon', 'Sosis', 'Daging Asap Keju', 'Pisang Cokelat', 'Kismis', 'Mocca', 'Pandan Srikaya', 'Durian', 'Custard', 'Meses', 'Tuna Mayo', 'Ragout Ayam', 'Kornet', 'Mentega Gula'], { dough: 60, a: ['monami'] });
  for (const k of ['Black Forest', 'Tiramisu', 'Cheesecake Panggang', 'Mocca Cake', 'Kue Tart Fresh Cream', 'Butter Cake', 'Banana Cake', 'Tart Buah']) o.push(cake(`${k} Slice`, k, { m, a: ['monami'] }));
  for (const k of ['Bolu Pandan', 'Bolu Marmer', 'Bolu Ketan Hitam', 'Bolu Gulung Keju', 'Bolu Gulung Cokelat', 'Bolu Gulung Srikaya', 'Chiffon Pandan', 'Lapis Legit Original', 'Lapis Legit Prunes', 'Lapis Surabaya', 'Brownies Panggang', 'Brownies Kukus', 'Cake Pisang']) o.push(bolu(`${k} (1 potong)`, k, { m, a: ['monami'] }));
  for (const k of ['Croissant Butter', 'Croissant Cokelat', 'Danish Keju', 'Danish Blueberry', 'Pastry Sosis (Sausage Roll)', 'Pastry Ayam', 'Egg Tart', 'Pie Susu', 'Kue Sus Vla', 'Pizza Roti Mini', 'Hot Dog Roti']) o.push(pastry(k, k, { m, a: ['monami'] }));
  for (const t of ['Gula Halus', 'Meses', 'Cokelat', 'Keju']) o.push(donat(`Donat ${t}`, t, { m, a: ['monami'] }));
  for (const k of ['Nastar', 'Kastengel', 'Putri Salju', 'Lidah Kucing', 'Kue Kacang']) o.push(kering(`${k} (1 keping)`, k, { m, a: ['monami'] }));
  return o;
}

function majestyk() {
  const m = 'Majestyk Bakery';
  const o = brandRoti(m, ['Cokelat', 'Keju', 'Cokelat Keju', 'Srikaya', 'Kacang Merah', 'Kelapa', 'Abon', 'Sosis', 'Pisang Cokelat', 'Kismis', 'Mocca', 'Meses', 'Daging Asap Keju', 'Mentega Gula'], { dough: 60, a: ['majestyk'] });
  for (const [n, b, g] of [['Roti Tawar Majestyk (1 lembar)', 'roti_tawar', 28], ['Roti Tawar Gandum (1 lembar)', 'roti_gandum', 30], ['Roti Tawar Kismis (1 lembar)', 'roti_manis', 32]]) o.push(piece({ n, m, cat: m, v: 'merchant', s: ['sarapan'], a: ['majestyk'], sl: `1 lembar (±${g} g)` }, [[b, g]]));
  for (const k of ['Bolu Pandan', 'Bolu Marmer', 'Bolu Gulung Keju', 'Brownies Panggang', 'Lapis Surabaya']) o.push(bolu(`${k} (1 potong)`, k, { m, a: ['majestyk'] }));
  return o;
}

function breadtalk() {
  const m = 'BreadTalk';
  const a = ['breadtalk', 'bread talk'];
  const L = [
    ['Flosss Original', [['roti_soft', 55], ['abon', 14], ['mayones', 10]]],
    ['Fire Flosss', [['roti_soft', 55], ['abon', 14], ['mayones', 10], ['saus_sambal', 4]]],
    ['Cheese Flosss', [['roti_soft', 55], ['abon', 12], ['mayones', 8], ['keju_olahan', 8]]],
    ['Ham & Cheese Delight', [['roti_soft', 60], ['daging_asap', 15], ['keju_olahan', 10], ['mayones', 5]]],
    ['Chicken Sausage Bun', [['roti_soft', 55], ['sosis_ayam', 35], ['mayones', 5], ['saus_tomat', 4]]],
    ['Cheese Sausage Bun', [['roti_soft', 55], ['sosis_sapi', 30], ['keju_olahan', 8], ['mayones', 4]]],
    ['Tuna Bun', [['roti_soft', 60], ['tuna_mayo', 25]]],
    ['Chicken Mayo Bun', [['roti_soft', 60], ['ayam_suwir', 20], ['mayones', 8]]],
    ['Mushroom Chicken Bun', [['roti_soft', 60], ['ragout', 35], ['keju_mozza', 5]]],
    ['Corn Cheese Bun', [['roti_soft', 60], ['jagung_rebus', 15], ['mayones', 8], ['keju_olahan', 6]]],
    ['Cheese Bun', [['roti_soft', 60], ['keju_olahan', 12], ['buttercream', 6]]],
    ['Cream Cheese Bun', [['roti_soft', 60], ['krim_keju', 25]]],
    ['Garlic Cheese Bun', [['roti_soft', 60], ['krim_keju', 20], ['mentega', 6]]],
    ['Coffee Bun', [['roti_soft', 55], ['bolu', 12], ['mentega', 8]]],
    ['Chocolate Bun', [['roti_soft', 60], ['coklat_isi', 20]]],
    ['Choco Cheese Bun', [['roti_soft', 60], ['coklat_isi', 14], ['keju_olahan', 10]]],
    ['Red Bean Bun', [['roti_soft', 60], ['pasta_kmerah', 28]]],
    ['Pandan Kaya Bun', [['roti_soft', 60], ['srikaya', 22]]],
    ['Custard Bun', [['roti_soft', 60], ['custard', 25]]],
    ['Durian Bun', [['roti_soft', 60], ['durian', 15], ['buttercream', 8]]],
    ['Peanut Butter Bun', [['roti_soft', 60], [SELAI_KACANG, 18]]],
    ['Matcha Red Bean Bun', [['roti_soft', 60], ['pasta_kmerah', 22], ['matcha_bubuk', 1]]],
    ['Mochi Cheese Bun', [['roti_soft', 55], ['mochi', 20], ['keju_olahan', 8]]],
    ['Butter Sugar Toast (1 potong)', [['roti_soft', 50], ['mentega', 8], ['gula', 5]]],
    ['Milk Toast (1 lembar)', [['roti_soft', 35]]],
    ['Croissant BreadTalk', [['croissant', 60]]],
    ['Chocolate Croissant BreadTalk', [['croissant', 60], ['coklat_isi', 12]]],
    ['Egg Tart BreadTalk', [['kulit_kue_kering', 25], [[150, 6, 15, 7], 35]]],
    ['Cheese Cake Slice BreadTalk', [['cheesecake', 85], ['kulit_kue_kering', 15]]],
    ['Chocolate Roll Cake (1 potong)', [['sponge', 40], ['buttercream', 8], ['meses', 6]]],
  ];
  return L.map(([n, p]) => { const g = Math.round(p.reduce((s, [, x]) => s + x, 0)); return piece({ n, m, cat: m, v: 'merchant', s: ['snack', 'sarapan'], a, sl: `1 pcs (±${g} g)` }, p); });
}

function koreanBakery(m, a, extra) {
  const L = [
    ['Soboro Bread', [['roti_soft', 55], [[480, 8, 55, 25], 20]]],
    ['Red Bean Bread', [['roti_soft', 55], ['pasta_kmerah', 35]]],
    ['Cream Cheese Bread', [['roti_soft', 60], ['krim_keju', 30]]],
    ['Garlic Cream Cheese Bread', [['roti_soft', 70], ['krim_keju', 30], ['mentega', 10]]],
    ['Milk Bread (1 lembar)', [['roti_soft', 35]]],
    ['Sweet Potato Bread', [['roti_soft', 60], ['ubi_rebus', 30], ['gula', 4]]],
    ['Sausage Bread', [['roti_soft', 55], ['sosis_sapi', 35], ['mayones', 5], ['saus_tomat', 5]]],
    ['Pizza Bread', [['roti_soft', 60], ['saus_tomat', 10], ['sosis_sapi', 15], ['keju_mozza', 15]]],
    ['Croquette (Korean)', [['roti_soft', 55], ['minyak', 8], ['tepung_roti', 8], ['ragout', 30]]],
    ['Castella (1 potong)', [['sponge', 70]]],
    ['Mochi Bread', [['mochi', 60], ['roti_soft', 20]]],
    ['Chestnut Bread', [['roti_soft', 60], [[245, 3.2, 53, 2.2], 25]]],
    ['Butter Croissant', [['croissant', 60]]],
    ['Pain au Chocolat', [['croissant', 60], ['dark_choc_55', 10]]],
    ['Egg Tart', [['kulit_kue_kering', 25], [[150, 6, 15, 7], 35]]],
    ['Baguette (1/4 batang)', [['baguette', 60]]],
    ['Fresh Cream Strawberry Cake Slice', [['sponge', 50], ['whipped_cream', 35], [[32, 0.7, 7.7, 0.3], 15]]],
    ['Chocolate Fresh Cream Cake Slice', [['sponge', 50], ['whipped_cream', 30], ['ganache', 12]]],
    ['Tiramisu Cake Slice', [['sponge', 35], ['krim_keju', 40], ['whipped_cream', 15]]],
    ['Cheese Cake Slice', [['cheesecake', 85], ['kulit_kue_kering', 15]]],
    ['Sweet Bean Doughnut', [['donat', 45], ['pasta_kmerah', 25], ['gula', 4]]],
    ['Twisted Doughnut (Kkwabaegi)', [['donat', 55], ['gula', 6]]],
  ];
  return [...L, ...extra].map(([n, p]) => { const g = Math.round(p.reduce((s, [, x]) => s + x, 0)); return piece({ n, m, cat: m, v: 'merchant', s: ['snack', 'sarapan'], a, sl: `1 pcs (±${g} g)` }, p); });
}

function dunkin() {
  const m = "Dunkin' Indonesia";
  const a = ['dunkin', 'dunkin donuts', 'dd'];
  const o = [];
  const D = {
    'Strawberry Frosted': [['coating_putih', 12], ['sprinkle', 3]], 'Choco Frosted Sprinkles': [['coating_cok', 12], ['sprinkle', 4]],
    'Coconut Donut': [['coating_putih', 8], ['kelapa_parut', 8]], 'Double Chocolate': [['coating_cok', 14], ['meses', 4]],
    'Choco Crunch': [['coating_cok', 12], ['kacang_tanah', 6]], 'Tiramisu Donut': [['coating_putih', 12], ['cokelat_bubuk', 1]],
    'Cheese Donut': [['buttercream', 6], ['keju_olahan', 10]], 'Sugar Raised': [['gula', 6]], 'Black Forest Donut': [['coating_cok', 10], ['whipped_cream', 8], ['selai_buah', 6]],
    'Green Tea Donut': [['coating_putih', 12], ['matcha_bubuk', 1]], 'Oreo Donut': [['coating_putih', 10], ['oreo', 8]], 'Almond Choco Donut': [['coating_cok', 12], ['almond', 6]],
  };
  for (const [n, p] of Object.entries(D)) { const pp = [['donat', 50], ...p]; const g = Math.round(pp.reduce((s, [, x]) => s + x, 0)); o.push(piece({ n, m, cat: m, v: 'merchant', s: ['snack', 'sarapan'], a, sl: `1 pcs (±${g} g)` }, pp)); }
  const F = { 'Strawberry Filled Donut': [['selai_buah', 22], ['gula', 4]], 'Choco Filled Donut': [['coklat_isi', 20], ['gula', 4]], 'Lemon Filled Donut': [['selai_buah', 22], ['gula', 4]], 'Cheese Filled Donut': [['krim_keju', 22], ['gula', 3]] };
  for (const [n, p] of Object.entries(F)) { const pp = [['donat', 50], ...p]; const g = Math.round(pp.reduce((s, [, x]) => s + x, 0)); o.push(piece({ n, m, cat: m, v: 'merchant', s: ['snack'], a, sl: `1 pcs (±${g} g)` }, pp)); }
  o.push(piece({ n: 'Old Fashioned Donut', m, cat: m, v: 'merchant', s: ['snack'], a, sl: '1 pcs (±65 g)' }, [[[420, 5, 50, 22], 55], ['glaze', 10]]));
  o.push(piece({ n: 'French Cruller', m, cat: m, v: 'merchant', s: ['snack'], a, sl: '1 pcs (±40 g)' }, [[[360, 5, 30, 24], 32], ['glaze', 8]]));
  for (const [n, k] of [['Munchkins Glazed (1 pcs)', 'Glaze'], ['Munchkins Choco (1 pcs)', 'Cokelat'], ['Munchkins Sugar (1 pcs)', 'Gula Halus']]) o.push(donat(n, k, { m, dough: 13, k: 0.3, a, cat: m }));
  o.push(pastry('Butter Croissant Dunkin', 'Croissant Butter', { m, a }));
  o.push(pastry('Choco Croissant Dunkin', 'Croissant Cokelat', { m, a }));
  o.push(pastry('Cheese Croissant Dunkin', 'Croissant Keju', { m, a }));
  o.push(pastry('Smoked Beef Cheese Croissant', 'Croissant Daging Asap Keju', { m, a }));
  return o;
}

function jco() {
  const m = 'J.CO Donuts & Coffee';
  const a = ['jco', 'j co', 'jco donut'];
  const o = [];
  const D = {
    'Donut Avocado Dicaprio': [['coating_putih', 10], ['almond', 4]], 'Donut Coco Pinku': [['coating_putih', 12], ['kelapa_parut', 4]],
    'Donut Cheese Me Up': [['coating_putih', 8], ['keju_cheddar', 8]], 'Donut Choco Caviar Nuts': [['coating_cok', 10], ['meses', 6], ['kacang_tanah', 3]],
    'Donut Hazelnut Tiramisu': [['coating_cok', 12], ['selai_cokelat', 4]], 'Donut Jacky Chan': [['coating_cok', 10], ['coating_putih', 3]],
    'Donut Caramel Crunch': [['coating_putih', 10], ['kacang_tanah', 5]], 'Donut Cookies & Cream': [['coating_putih', 10], ['oreo', 8]],
    'Donut Almond Crunch': [['coating_cok', 10], ['almond', 6]], 'Donut Choco Rhum Raisin': [['coating_cok', 12], ['kismis', 4]],
    'Donut Matcha Lava': [['coating_putih', 10], ['custard', 10], ['matcha_bubuk', 1]], 'Donut Hazelnut Lava': [['coating_cok', 8], ['selai_cokelat', 12]],
  };
  for (const [n, p] of Object.entries(D)) { const pp = [['donat', 42], ...p]; const g = Math.round(pp.reduce((s, [, x]) => s + x, 0)); o.push(piece({ n, m, cat: m, v: 'merchant', s: ['snack'], a, sl: `1 pcs (±${g} g)` }, pp)); }
  for (const [n, k] of [['JPops Glazzy (1 pcs)', 'Glaze'], ['JPops Cokelat (1 pcs)', 'Cokelat'], ['JPops Almond (1 pcs)', 'Almond'], ['JPops Cheese (1 pcs)', 'Keju'], ['JPops Green Tea (1 pcs)', 'Green Tea'], ['JPops Oreo (1 pcs)', 'Oreo']]) o.push(donat(n, k, { m, dough: 13, k: 0.3, a: [...a, 'jpops'], cat: m }));
  const yog = [92, 3.5, 17, 1.2]; // frozen yogurt
  for (const [t, p] of [['Original', []], ['Strawberry', [[[32, 0.7, 7.7, 0.3], 30]]], ['Mango', [['mangga', 30]]], ['Oreo', [['oreo', 15]]], ['Almond', [['almond', 10]]], ['Choco Chips', [['dark_choc_55', 12]]], ['Granola', [[[470, 10, 64, 20], 15]]]]) {
    const pp = [[yog, 150], ...p];
    const g = Math.round(pp.reduce((s, [, x]) => s + x, 0));
    o.push(piece({ n: `J.Cool Frozen Yogurt ${t} (1 cup kecil)`, m, cat: m, v: 'merchant', s: ['snack'], a: [...a, 'jcool', 'frozen yogurt'], sl: `1 cup (±${g} g)` }, pp));
  }
  o.push(pastry('J.CO Croissant Butter', 'Croissant Butter', { m, a }));
  o.push(pastry('J.CO Croissant Almond', 'Croissant Almond', { m, a }));
  o.push(pastry('J.CO Croissant Cokelat', 'Croissant Cokelat', { m, a }));
  return o;
}

function krispy() {
  // acuan: label gizi resmi Krispy Kreme (AS) per donat — resep Indonesia bisa berbeda, jadi conf B.
  const m = 'Krispy Kreme';
  const a = ['krispy kreme', 'kk', 'krispy'];
  const ref = 'acuan label resmi Krispy Kreme AS, disesuaikan; resep ID bisa beda';
  const L = [
    ['Original Glazed', 190, 3, 22, 11, '1 pcs (±52 g)'],
    ['Chocolate Iced Glazed', 240, 3, 32, 11, '1 pcs (±63 g)'],
    ['Chocolate Iced Glazed with Sprinkles', 260, 3, 36, 12, '1 pcs (±66 g)'],
    ['Strawberry Iced with Sprinkles', 250, 3, 34, 11, '1 pcs (±66 g)'],
    ['Glazed Raspberry Filled', 290, 3, 39, 14, '1 pcs (±85 g)'],
    ['Glazed Lemon Filled', 290, 3, 37, 15, '1 pcs (±85 g)'],
    ['Chocolate Iced Custard Filled', 300, 3, 37, 15, '1 pcs (±85 g)'],
    ['Glazed Kreme Filled', 340, 3, 39, 19, '1 pcs (±86 g)'],
    ['Cookies and Kreme', 350, 4, 39, 20, '1 pcs (±85 g)'],
    ['Chocolate Glazed Cake Donut', 300, 3, 37, 16, '1 pcs (±71 g)'],
    ['Glazed Blueberry Cake', 300, 3, 40, 14, '1 pcs (±71 g)'],
    ['Original Glazed Mini (1 pcs)', 90, 1, 11, 5, '1 pcs mini (±25 g)'],
    ['Original Glazed (1 lusin)', 2280, 36, 264, 132, '12 pcs (±624 g)'],
  ];
  return L.map(([n, kcal, p, c, f, sl]) => mk({ n, m, cat: m, v: 'merchant', s: ['snack'], a, sl, sg: +sl.match(/±(\d+)/)[1], ref, conf: 'B', kcal, p, c, f }));
}

function sariRoti() {
  const m = 'Sari Roti';
  const a = ['sari roti', 'sariroti'];
  const o = [];
  const iso = ['Cokelat', 'Keju', 'Srikaya', 'Cokelat Keju', 'Pisang Cokelat', 'Kacang Hijau', 'Kelapa', 'Strawberry', 'Blueberry', 'Mocca', 'Kacang Merah', 'Custard'];
  for (const fk of iso) o.push(roti(`Sari Roti Roti Isi ${fk}`, fk, { m, cat: m, v: 'kemasan', dough: 55, k: 0.9, label: 'bungkus', a }));
  const sw = { 'Sandwich Cokelat Keju': [['coklat_isi', 8], ['keju_olahan', 6]], 'Sandwich Srikaya Pandan': [['srikaya', 14]], 'Sandwich Strawberry': [['selai_buah', 14]], 'Sandwich Selai Kacang': [[SELAI_KACANG, 10]], 'Sandwich Cokelat Kacang': [['coklat_isi', 8], ['kacang_tanah', 4]], 'Sandwich Kelapa': [['unti', 14]] };
  for (const [n, p] of Object.entries(sw)) { const pp = [['roti_tawar', 40], ...p]; const g = Math.round(pp.reduce((s, [, x]) => s + x, 0)); o.push(piece({ n: `Sari Roti ${n}`, m, cat: m, v: 'kemasan', s: ['sarapan', 'snack'], a, sl: `1 bungkus (±${g} g)` }, pp)); }
  for (const [n, fk] of [['Roti Sobek Keju (1 sobekan)', 'Keju'], ['Roti Sobek Srikaya (1 sobekan)', 'Srikaya'], ['Roti Sobek Cokelat Keju (1 sobekan)', 'Cokelat Keju'], ['Roti Sobek Kacang (1 sobekan)', 'Cokelat Kacang']]) o.push(roti(`Sari Roti ${n}`, fk, { m, cat: m, v: 'kemasan', dough: 35, k: 0.5, label: 'sobekan', a }));
  for (const [n, b, g] of [['Roti Tawar Spesial (1 lembar)', 'roti_tawar', 25], ['Double Soft (1 lembar)', 'roti_soft', 25], ['Roti Tawar Kupas Pandan (1 lembar)', 'roti_manis', 25], ['Roti Tawar Kupas Cokelat (1 lembar)', 'roti_manis', 25], ['Choco Chips (1 lembar)', 'roti_manis', 28]]) o.push(piece({ n: `Sari Roti ${n}`, m, cat: m, v: 'kemasan', s: ['sarapan'], a, sl: `1 lembar (±${g} g)` }, [[b, g]]));
  for (const [n, p] of [['Chiffon Keju (1 potong)', [['chiffon', 40], ['keju_olahan', 4]]], ['Chiffon Cokelat (1 potong)', [['chiffon', 45]]], ['Roti Burger (1 buah)', [['roti_soft', 55]]], ['Roti Hot Dog (1 buah)', [['roti_soft', 50]]]]) { const g = Math.round(p.reduce((s, [, x]) => s + x, 0)); o.push(piece({ n: `Sari Roti ${n}`, m, cat: m, v: 'kemasan', s: ['sarapan', 'snack'], a, sl: `1 pcs (±${g} g)` }, p)); }
  return o;
}

function rotiBoy() {
  const m = 'Rotiboy';
  const a = ['roti boy', 'rotiboy'];
  return [
    piece({ n: 'Rotiboy Original (Kopi Mentega)', m, cat: m, v: 'merchant', s: ['snack', 'sarapan'], a, sl: '1 buah (±85 g)' }, [['roti_soft', 60], ['bolu', 15], ['mentega', 10]]),
    piece({ n: 'Chocoboy', m, cat: m, v: 'merchant', s: ['snack'], a, sl: '1 buah (±90 g)' }, [['roti_soft', 60], ['bolu', 15], ['mentega', 6], ['coklat_isi', 10]]),
    piece({ n: 'Cheeseboy', m, cat: m, v: 'merchant', s: ['snack'], a, sl: '1 buah (±90 g)' }, [['roti_soft', 60], ['bolu', 15], ['mentega', 6], ['keju_olahan', 10]]),
  ];
}

function kartika() {
  const m = 'Kartika Sari';
  const a = ['kartika sari', 'oleh oleh bandung'];
  const o = [];
  for (const [t, p] of [['Keju', [['keju_olahan', 6]]], ['Cokelat', [['coklat_isi', 8]]], ['Pisang', []], ['Pisang Keju', [['keju_olahan', 5]]], ['Durian', [['durian', 6]]], ['Nanas', [['selai_buah', 6]]], ['Kacang Hijau', [['pasta_khijau', 8]]]]) {
    const pp = [[[440, 6, 52, 23], 25], ['pisang', 15], ...p];
    const g = Math.round(pp.reduce((s, [, x]) => s + x, 0));
    o.push(piece({ n: `Pisang Bolen ${t}`, m, cat: m, v: 'merchant', s: ['snack'], a: [...a, 'bolen'], sl: `1 pcs (±${g} g)` }, pp));
  }
  for (const k of ['Brownies Panggang', 'Brownies Kukus', 'Brownies Keju', 'Brownies Almond', 'Bolu Pandan', 'Bolu Marmer', 'Bolu Gulung Keju', 'Bolu Gulung Cokelat', 'Lapis Legit Original', 'Lapis Surabaya', 'Chiffon Pandan']) o.push(bolu(`${k} (1 potong)`, k, { m, a }));
  for (const k of ['Nastar', 'Kastengel', 'Putri Salju', 'Lidah Kucing']) o.push(kering(`${k} (1 keping)`, k, { m, a }));
  return o;
}

function harvest() {
  const m = 'The Harvest';
  const a = ['harvest', 'the harvest cakes'];
  const o = [];
  for (const k of ['Black Forest', 'Tiramisu', 'Cheesecake Panggang', 'Blueberry Cheesecake', 'Strawberry Cheesecake', 'Red Velvet', 'Opera Cake', 'Chocolate Fudge Cake', 'Rainbow Cake', 'Mille Crepes Original', 'Mille Crepes Durian', 'Carrot Cake', 'Lava Cake Cokelat', 'Japanese Cheesecake', 'Tart Buah']) o.push(cake(`${k} Slice`, k, { m, a }));
  return o;
}

export function items() {
  const tlj = koreanBakery('Tous Les Jours', ['tous les jours', 'tlj'], [['Injeolmi Bread', [['roti_soft', 55], ['mochi', 20], [[400, 35, 30, 18], 6]]]]);
  const pb = koreanBakery('Paris Baguette', ['paris baguette', 'pb'], [['Strawberry Cream Cheese Pastry', [['danish', 55], ['krim_keju', 15], ['selai_buah', 10]]]]);
  return dedupe([...generik(), ...rotiPolos(), ...holland(), ...monami(), ...majestyk(), ...breadtalk(), ...tlj, ...pb, ...dunkin(), ...jco(), ...krispy(), ...sariRoti(), ...rotiBoy(), ...kartika(), ...harvest()]);
}
