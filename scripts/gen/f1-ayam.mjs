/**
 * F1 — Ayam goreng lokal & global di Indonesia (tanpa label gizi resmi → conf 'AI', ai_decomposed).
 * Dekomposisi per potong: daging+kulit mentah bagian yang dimakan (USDA SR Legacy, raw)
 *   + tepung pelapis kering 12% (original) / 18% (crispy) dari berat mentah
 *   + minyak terserap 11% (original) / 14% (crispy) dari berat matang
 *   (berat matang ≈ mentah × 0,78 + tepung × 1,4).
 * Ukuran potong per merek: besar (KFC-like), sedang, kecil (mis. Olive). Nasi 130 kkal/100 g (USDA, = ING.nasi).
 */
import { mk } from './lib.mjs';

const RAW = {
  dada: [172, 20.9, 0, 9.3], // breast meat+skin raw
  'paha atas': [221, 16.5, 0, 16.6], // thigh meat+skin raw
  'paha bawah': [161, 18.1, 0, 9.2], // drumstick meat+skin raw
  sayap: [191, 17.5, 0, 12.8], // wing meat+skin raw
  kampung: [190, 20, 0, 12], // ayam kampung (lebih sedikit lemak)
};
const BERAT = { // gram mentah bagian yang dimakan
  besar: { dada: 135, 'paha atas': 100, 'paha bawah': 70, sayap: 55 },
  sedang: { dada: 115, 'paha atas': 85, 'paha bawah': 60, sayap: 45 },
  kecil: { dada: 90, 'paha atas': 70, 'paha bawah': 50, sayap: 38 },
};
const TEPUNG = [362, 7, 79, 1]; // campuran terigu + tapioka + maizena + bumbu
const MINYAK = [884, 0, 0, 100];
const NASI = [130, 2.7, 28.2, 0.3];
const SAMBAL_GEPREK = [300, 2, 9, 28]; // rawit + bawang putih + minyak panas
const SAUS_KEJU = [180, 6, 8, 14];
const KEJU_PARUT = [403, 24.9, 1.3, 33.1];
const MOZZA = [300, 22, 2.2, 22];
const ES_TEH = [26, 0, 6.5, 0]; // 300 ml, gula ±20 g
const r1 = (x) => Math.round(x * 10) / 10;

function tot(parts) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, g: 0 };
  for (const [v, g] of parts) { t.kcal += (v[0] * g) / 100; t.p += (v[1] * g) / 100; t.c += (v[2] * g) / 100; t.f += (v[3] * g) / 100; t.g += g; }
  return { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), f: r1(t.f), g: Math.round(t.g) };
}
/** komponen ayam goreng tepung satu potong */
function ayamParts(bagian, size, style = 'original', rawOverride) {
  const raw = rawOverride ?? BERAT[size][bagian];
  const vec = RAW[bagian] ?? RAW.dada;
  const tp = style === 'crispy' ? 0.18 : style === 'tanpa tepung' ? 0 : 0.12;
  const oilPct = style === 'crispy' ? 0.14 : style === 'tanpa tepung' ? 0.07 : 0.11;
  const flour = raw * tp;
  const cooked = raw * 0.78 + flour * 1.4;
  // berat ditulis sebagai berat matang (gizi tetap): daging susut 22%, tepung menyerap air ×1,4
  const sc = (v, k) => v.map((x) => x / k);
  const parts = [[sc(vec, 0.78), raw * 0.78], [MINYAK, cooked * oilPct]];
  if (flour > 0) parts.splice(1, 0, [sc(TEPUNG, 1.4), flour * 1.4]);
  return parts;
}
const ayam = (bagian, size, style) => tot(ayamParts(bagian, size, style));
const asRow = (t) => [[t.kcal * 100 / t.g, t.p * 100 / t.g, t.c * 100 / t.g, t.f * 100 / t.g], t.g];

// sides umum per 100 g [vektor, gram]
const SIDE = {
  'Kentang Goreng (reguler)': [[312, 3.4, 41, 15], 90],
  'Kentang Goreng (besar)': [[312, 3.4, 41, 15], 140],
  'Burger Ayam': [[255, 12, 27, 11], 150],
  'Spaghetti Saus Bolognese': [[150, 5.5, 22, 4.5], 230],
  'Sup Krim Ayam': [[80, 2.5, 7, 4.6], 150],
  'Nasi Putih': [NASI, 150],
  'Perkedel Kentang': [[195, 4, 20, 11.2], 45],
  'Chicken Strip (3 pcs)': [[270, 17, 17, 15], 90],
  'Nugget Ayam (4 pcs)': [[296, 15, 16, 19.5], 72],
  'Chicken Pop / Popcorn (reguler)': [[290, 17, 16, 18], 100],
  'Mashed Potato': [[113, 2, 15, 5], 120],
  'Coleslaw': [[145, 1, 12, 10.5], 90],
  'Kulit Ayam Crispy': [[540, 22, 15, 44], 40],
  'Sosis Goreng (1 pcs)': [[260, 11, 6, 21.5], 40],
  'Puding Cokelat': [[120, 2.5, 21, 3], 100],
  'Es Teh Manis': [ES_TEH, 300],
  'Es Jeruk': [[45, 0.4, 11, 0], 300],
  'Lemon Tea': [[34, 0, 8.5, 0], 300],
  'Cola (reguler)': [[42, 0, 10.6, 0], 330],
  'Float Cola + Es Krim': [[80, 0.8, 13, 2.8], 330],
  'Milo Dingin': [[65, 2, 10, 2], 300],
};

/**
 * Konfigurasi merek. parts: bagian; styles: [[label, style]]; sides: kunci SIDE; geprek: level; nasi: gram nasi paket.
 */
const BRANDS = [
  { m: 'Rocket Chicken', a: ['rocket', 'rocket chicken'], size: 'sedang', styles: [['Original', 'original'], ['Hot / Pedas', 'crispy']],
    paket: true, nasi: 150, geprek: [1, 3, 5], sides: ['Kentang Goreng (reguler)', 'Burger Ayam', 'Spaghetti Saus Bolognese', 'Nasi Putih', 'Sup Krim Ayam', 'Chicken Strip (3 pcs)', 'Es Teh Manis', 'Es Jeruk', 'Cola (reguler)', 'Float Cola + Es Krim'] },
  { m: 'Olive Fried Chicken', a: ['olive', 'olive chicken', 'ofc'], size: 'kecil', styles: [['Original', 'original'], ['Crispy', 'crispy']],
    paket: true, nasi: 130, geprek: [1, 3, 5], sides: ['Kentang Goreng (reguler)', 'Burger Ayam', 'Nasi Putih', 'Spaghetti Saus Bolognese', 'Chicken Strip (3 pcs)', 'Es Teh Manis', 'Es Jeruk', 'Lemon Tea'] },
  { m: 'Sabana', a: ['sabana', 'sabana fried chicken'], size: 'sedang', styles: [['Pedas', 'crispy']], paketStyle: 'original',
    paket: true, nasi: 150, geprek: [], sides: ['Kentang Goreng (reguler)', 'Nasi Putih', 'Es Teh Manis', 'Es Jeruk', 'Kulit Ayam Crispy'] },
  { m: 'Hisana', a: ['hisana', 'hisana fried chicken'], size: 'sedang', styles: [['Original', 'original'], ['Pedas', 'crispy']], skipNames: ['Paha Atas Original', 'Sayap Original'],
    paket: true, nasi: 150, geprek: [1, 3], sides: ['Kentang Goreng (reguler)', 'Burger Ayam', 'Nasi Putih', 'Es Teh Manis', 'Kulit Ayam Crispy'] },
  { m: 'Quick Chicken', a: ['quick chicken', 'quick'], size: 'sedang', styles: [['Original', 'original'], ['Hot', 'crispy']],
    paket: true, nasi: 150, geprek: [1, 3, 5], sides: ['Kentang Goreng (reguler)', 'Burger Ayam', 'Spaghetti Saus Bolognese', 'Sup Krim Ayam', 'Nasi Putih', 'Es Teh Manis', 'Float Cola + Es Krim'] },
  { m: "D'Besto", a: ['dbesto', 'd besto', 'besto'], size: 'sedang', styles: [['Original', 'original'], ['Spicy', 'crispy']],
    paket: true, nasi: 150, geprek: [1, 3, 5], sides: ['Kentang Goreng (reguler)', 'Burger Ayam', 'Spaghetti Saus Bolognese', 'Nasi Putih', 'Chicken Strip (3 pcs)', 'Es Teh Manis', 'Lemon Tea'] },
  { m: 'Popeyes Indonesia', a: ['popeyes'], size: 'besar', styles: [['Spicy', 'crispy']], extraParts: [['Ayam Bonafide 1 pcs (paha bawah)', 'paha bawah', 'crispy'], ['Ayam Bonafide 1 pcs (sayap)', 'sayap', 'crispy']],
    paket: true, nasi: 150, geprek: [], sides: ['Kentang Goreng (reguler)', 'Kentang Goreng (besar)', 'Mashed Potato', 'Coleslaw', 'Chicken Strip (3 pcs)', 'Es Teh Manis', 'Cola (reguler)'] },
  { m: 'Texas Chicken', a: ['texas', 'texas chicken', 'church texas'], size: 'besar', styles: [['Original', 'original'], ['Spicy', 'crispy']], skipNames: ['Ayam Original 1 pcs (paha atas)', 'Ayam Original 1 pcs (dada)'],
    paket: true, nasi: 150, geprek: [], sides: ['Kentang Goreng (reguler)', 'Kentang Goreng (besar)', 'Mashed Potato', 'Coleslaw', 'Chicken Strip (3 pcs)', 'Es Teh Manis', 'Cola (reguler)', 'Float Cola + Es Krim'] },
  { m: 'Geprek Bensu', a: ['bensu', 'ayam geprek bensu', 'geprek bensu', 'i am geprek bensu'], size: 'sedang', styles: [], geprekOnly: true, skipNames: ['Nasi Putih'],
    paket: false, nasi: 180, geprek: [0, 1, 2, 3, 5, 7, 10], sides: ['Es Teh Manis', 'Es Jeruk', 'Nasi Putih', 'Kulit Ayam Crispy', 'Sosis Goreng (1 pcs)'] },
  { m: 'Almaz Fried Chicken', a: ['almaz', 'almaz fried chicken'], size: 'sedang', styles: [['Original', 'original'], ['Crispy Pedas', 'crispy']],
    paket: true, nasi: 150, geprek: [1, 3, 5], sides: ['Kentang Goreng (reguler)', 'Burger Ayam', 'Nasi Putih', 'Chicken Strip (3 pcs)', 'Es Teh Manis', 'Es Jeruk'] },
  { m: 'Ayam Crisbar', a: ['crisbar', 'ayam crisbar'], size: 'kecil', styles: [['Crispy', 'crispy']],
    paket: true, nasi: 150, geprek: [1, 3, 5, 10], sides: ['Nasi Putih', 'Kulit Ayam Crispy', 'Es Teh Manis', 'Es Jeruk', 'Milo Dingin'] },
  { m: 'Ayam Geprek Preksu', a: ['preksu', 'geprek preksu'], size: 'sedang', styles: [], geprekOnly: true,
    paket: false, nasi: 180, geprek: [1, 3, 5, 7, 10], sides: ['Es Teh Manis', 'Es Jeruk', 'Kulit Ayam Crispy'] },
  { m: "Ayam Geprek Sa'i", a: ['geprek sai', "sa'i", 'ayam geprek sai'], size: 'sedang', styles: [], geprekOnly: true,
    paket: false, nasi: 180, geprek: [1, 3, 5, 7, 10], sides: ['Es Teh Manis', 'Es Jeruk', 'Nasi Putih'] },
  { m: 'Geprek Juara', a: ['geprek juara', 'ayam geprek juara'], size: 'sedang', styles: [], geprekOnly: true,
    paket: false, nasi: 180, geprek: [1, 3, 5, 10], sides: ['Es Teh Manis', 'Nasi Putih'] },
  { m: 'Ayam Goreng Nelongso', a: ['nelongso', 'ayam nelongso'], size: 'sedang', styles: [['Krispi', 'crispy']],
    paket: true, nasi: 180, geprek: [1, 3, 5], sides: ['Nasi Putih', 'Kulit Ayam Crispy', 'Es Teh Manis', 'Es Jeruk'] },
];

export function items() {
  const out = [];
  for (const B of BRANDS) {
    const base = { m: B.m, cat: B.m, v: 'merchant', s: ['utama'], conf: 'AI' };
    const A = [...B.a, 'ayam goreng', 'fried chicken'];
    const skip = new Set(B.skipNames ?? []);
    const push = (o) => { if (!skip.has(o.n)) out.push(mk({ ...base, ...o, a: [...A, ...(o.a ?? [])] })); };
    const bagian = ['dada', 'paha atas', 'paha bawah', 'sayap'];
    const ref = (b, st, extra = '') => `${b} mentah ${BERAT[B.size][b]} g + tepung ${st === 'crispy' ? '18' : '12'}% + minyak ${st === 'crispy' ? '14' : '11'}% berat matang${extra}; tanpa label resmi`;
    if (!B.geprekOnly) {
      for (const [lab, st] of B.styles) {
        for (const b of bagian) {
          const t = ayam(b, B.size, st);
          push({ n: `Ayam ${lab} (${b})`, ...t, sg: t.g, sl: `1 potong ${b} (±${t.g} g)`, ref: ref(b, st), a: [b] });
        }
      }
      for (const [n, b, st] of B.extraParts ?? []) { const t = ayam(b, B.size, st); push({ n, ...t, sg: t.g, sl: `1 potong (±${t.g} g)`, ref: ref(b, st) }); }
      if (B.paket) {
        const st = B.paketStyle ?? B.styles[0][1];
        const lab = B.paketStyle ? 'Original' : B.styles[0][0];
        for (const b of bagian) {
          const t1 = ayam(b, B.size, st);
          const t = tot([asRow(t1), [NASI, B.nasi]]);
          push({ n: `Paket Nasi + Ayam ${lab} (${b})`, ...t, sg: t.g, sl: `1 paket (ayam + nasi ${B.nasi} g)`, ref: ref(b, st, ` + nasi ${B.nasi} g`), a: ['paket', 'paket nasi', b] });
          const t2 = tot([asRow(t1), [NASI, B.nasi], [ES_TEH, 300]]);
          push({ n: `Paket Nasi + Ayam ${lab} (${b}) + Es Teh`, ...t2, sg: t2.g, sl: '1 paket (ayam + nasi + es teh)', ref: ref(b, st, ` + nasi ${B.nasi} g + es teh 300 ml (gula 20 g)`), a: ['paket', b] });
        }
        const d2 = tot([asRow(ayam('dada', B.size, st)), asRow(ayam('paha atas', B.size, st)), [NASI, B.nasi]]);
        push({ n: `Paket 2 Ayam ${lab} (dada + paha atas) + Nasi`, ...d2, sg: d2.g, sl: '1 paket (2 potong + nasi)', ref: `2 potong + nasi ${B.nasi} g`, a: ['paket', 'paket 2 ayam'] });
      }
    }
    // geprek: ayam crispy (dada/paha atas) + sambal; level menambah cabai & sambal
    for (const lv of B.geprek) {
      for (const b of ['dada', 'paha atas']) {
        const sambal = lv === 0 ? 8 : 20 + 2 * lv;
        const parts = [...ayamParts(b, B.size, 'crispy'), [SAMBAL_GEPREK, sambal]];
        const t = tot(parts);
        const lvN = lv === 0 ? 'tanpa cabai' : `level ${lv}`;
        push({ n: `Ayam Geprek ${b} ${lvN}`, ...t, sg: t.g, sl: `1 potong + sambal (±${t.g} g)`, ref: `crispy ${b} + sambal geprek ${sambal} g (minyak ±28%)`, a: ['geprek', b, lvN] });
        const tn = tot([...parts, [NASI, B.nasi]]);
        push({ n: `Ayam Geprek ${b} ${lvN} + Nasi`, ...tn, sg: tn.g, sl: `1 porsi (ayam + sambal + nasi ${B.nasi} g)`, ref: `crispy ${b} + sambal ${sambal} g + nasi ${B.nasi} g`, a: ['geprek', 'paket', b, lvN] });
      }
    }
    if (B.geprek.length) {
      const lvTop = 3;
      const sambal = 20 + 2 * lvTop;
      for (const [tp, vec, g] of [['Keju', KEJU_PARUT, 15], ['Mozarella', MOZZA, 35], ['Saus Keju', SAUS_KEJU, 40]]) {
        for (const nasi of [false, true]) {
          const parts = [...ayamParts('paha atas', B.size, 'crispy'), [SAMBAL_GEPREK, sambal], [vec, g]];
          if (nasi) parts.push([NASI, B.nasi]);
          const t = tot(parts);
          push({ n: `Ayam Geprek ${tp} level 3${nasi ? ' + Nasi' : ''}`, ...t, sg: t.g, sl: `1 porsi (±${t.g} g)`, ref: `crispy paha atas + sambal ${sambal} g + ${tp.toLowerCase()} ${g} g${nasi ? ` + nasi ${B.nasi} g` : ''}`, a: ['geprek', tp.toLowerCase(), 'topping'] });
        }
      }
      for (const [tp, vec, g] of [['Topping Keju Parut', KEJU_PARUT, 15], ['Topping Mozarella', MOZZA, 35], ['Topping Saus Keju', SAUS_KEJU, 40], ['Extra Sambal Geprek', SAMBAL_GEPREK, 30]]) {
        const t = tot([[vec, g]]);
        push({ n: tp, ...t, sg: g, sl: `1 porsi (±${g} g)`, s: ['utama', 'snack'], ref: `${g} g; ${vec[0]} kkal/100 g`, a: ['topping', 'add on'] });
      }
    }
    for (const sd of B.sides) {
      const [vec, g] = SIDE[sd];
      const t = tot([[vec, g]]);
      const drink = /^(Es |Lemon|Cola|Float|Milo)/.test(sd);
      push({ n: sd, ...t, sg: g, sl: `1 porsi (±${g} ${drink ? 'ml' : 'g'})`, d: drink ? 1 : 0, s: drink ? ['snack'] : ['utama', 'snack'], ref: `${g} ${drink ? 'ml' : 'g'} × ${vec[0]} kkal/100; generik` });
    }
  }

  // ---------- Ayam gepuk & ayam kampung goreng (tanpa tepung) ----------
  const GEMBUS = { m: 'Ayam Gepuk Pak Gembus', cat: 'Ayam Gepuk Pak Gembus', v: 'merchant', s: ['utama'], conf: 'AI' };
  const AG = ['gembus', 'pak gembus', 'ayam gepuk', 'gepuk'];
  const SB_GEPUK = [450, 2, 8, 45];
  for (const b of ['dada', 'paha atas', 'paha bawah', 'sayap']) {
    for (const [lvl, sb] of [['pedas sedang', 30], ['pedas', 40], ['super pedas', 50]]) {
      const parts = [...ayamParts(b, 'sedang', 'original'), [SB_GEPUK, sb], [NASI, 200]];
      const t = tot(parts);
      out.push(mk({ ...GEMBUS, n: `Ayam Gepuk ${b} ${lvl} + Nasi`, ...t, sg: t.g, sl: `1 porsi (ayam + sambal + nasi 200 g)`, a: [...AG, b, lvl], ref: `${b} goreng tepung tipis + sambal bawang berminyak ${sb} g (minyak ±45%) + nasi 200 g` }));
    }
    const t = tot([...ayamParts(b, 'sedang', 'original'), [SB_GEPUK, 30]]);
    out.push(mk({ ...GEMBUS, n: `Ayam Gepuk ${b} (tanpa nasi)`, ...t, sg: t.g, sl: `1 potong + sambal (±${t.g} g)`, a: [...AG, b], ref: `${b} + sambal bawang 30 g` }));
  }
  for (const [n, vec, g] of [['Tahu Goreng', [175, 11, 4, 13.5], 45], ['Tempe Goreng', [260, 18, 9, 17.5], 35], ['Terong Goreng', [130, 1, 7, 11], 60], ['Telur Dadar', [200, 11, 1.5, 16.5], 60], ['Nasi Putih', NASI, 200], ['Extra Sambal Bawang', SB_GEPUK, 30], ['Es Teh Manis', ES_TEH, 300], ['Es Jeruk', [45, 0.4, 11, 0], 300], ['Kol Goreng', [140, 1.3, 6, 12.5], 40], ['Usus Goreng', [300, 17, 8, 22], 40]]) {
    const t = tot([[vec, g]]);
    const drink = n.startsWith('Es ');
    out.push(mk({ ...GEMBUS, n, ...t, sg: g, sl: `1 porsi (±${g} ${drink ? 'ml' : 'g'})`, d: drink ? 1 : 0, s: drink ? ['snack'] : ['utama'], a: [...AG, 'add on'], ref: `${g} × ${vec[0]} kkal/100` }));
  }

  for (const B of [
    { m: 'Ayam Goreng Keprabon', a: ['keprabon', 'ayam keprabon', 'ayam goreng solo'] },
    { m: 'Ayam Goreng Suharti', a: ['suharti', 'ny suharti', 'ayam goreng suharti', 'mbok suharti', 'ayam kremes'] },
  ]) {
    const base = { m: B.m, cat: B.m, v: 'merchant', s: ['utama'], conf: 'AI' };
    const A = [...B.a, 'ayam kampung', 'ayam goreng'];
    for (const b of ['dada', 'paha atas', 'paha bawah', 'sayap']) {
      const raw = { dada: 90, 'paha atas': 70, 'paha bawah': 50, sayap: 40 }[b];
      const parts = [[RAW.kampung.map((x) => x / 0.78), raw * 0.78], [MINYAK, raw * 0.78 * 0.07], [[60, 1, 8, 2.5], 10]]; // bumbu ungkep kuning
      const t = tot(parts);
      out.push(mk({ ...base, n: `Ayam Kampung Goreng (${b})`, ...t, sg: t.g, sl: `1 potong (±${t.g} g)`, a: [...A, b], ref: `ayam kampung mentah ${raw} g diungkep bumbu kuning + minyak 7% berat matang` }));
      const tk = tot([...parts, [[520, 4, 45, 36], 25]]);
      out.push(mk({ ...base, n: `Ayam Kampung Goreng Kremes (${b})`, ...tk, sg: tk.g, sl: `1 potong + kremesan (±${tk.g} g)`, a: [...A, b, 'kremes'], ref: `ayam kampung ${raw} g + kremesan 25 g` }));
      const tn = tot([...parts, [[520, 4, 45, 36], 25], [NASI, 180], [[150, 3, 14, 9.5], 15]]);
      out.push(mk({ ...base, n: `Paket Nasi Ayam Kampung Kremes (${b})`, ...tn, sg: tn.g, sl: '1 paket (ayam + kremes + nasi + sambal)', a: [...A, b, 'paket', 'kremes'], ref: `ayam kampung ${raw} g + kremesan 25 g + nasi 180 g + sambal 15 g` }));
    }
    const ekor = tot([[RAW.kampung.map((x) => x / 0.78), 468], [MINYAK, 600 * 0.78 * 0.07], [[60, 1, 8, 2.5], 60]]);
    out.push(mk({ ...base, n: 'Ayam Kampung Goreng 1 Ekor', ...ekor, sg: ekor.g, sl: '1 ekor (±8 potong)', a: [...A, 'utuh'], ref: 'ayam kampung ±900 g, bagian dimakan mentah 600 g + minyak 7%' }));
    for (const [n, vec, g] of [['Kremesan (1 porsi)', [520, 4, 45, 36], 30], ['Sambal Bawang Tomat', [150, 3, 14, 9.5], 20], ['Lalapan', [19, 1.2, 4, 0.2], 60], ['Tahu Bacem', [150, 9, 12, 7], 50], ['Tempe Bacem', [230, 17, 17, 11], 40], ['Sayur Asem', [35, 1.2, 7, 0.3], 150], ['Nasi Putih', NASI, 180], ['Es Teh Manis', ES_TEH, 300], ['Es Jeruk', [45, 0.4, 11, 0], 300], ['Ati Ampela Goreng', [220, 25, 2, 12.5], 40]]) {
      const t = tot([[vec, g]]);
      const drink = n.startsWith('Es ');
      out.push(mk({ ...base, n, ...t, sg: g, sl: `1 porsi (±${g} ${drink ? 'ml' : 'g'})`, d: drink ? 1 : 0, s: drink ? ['snack'] : ['utama'], a: [...A, 'add on'], ref: `${g} × ${vec[0]} kkal/100` }));
    }
  }
  return out;
}
