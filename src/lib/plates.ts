/**
 * "Isi piringmu": template piring deterministik untuk menu campur (nasi padang, warteg, soto, bakso, dst.).
 * Satu porsi diurai jadi komponen (nasi, lauk, kuah, sayur, sambal, minyak tersembunyi) dengan gizi per 100 g
 * dari USDA FoodData Central (SR Legacy) / TKPI 2017 atau rekonstruksi resep sederhana. Tanpa AI saat runtime.
 *
 * Semua angka per 100 g sudah dicek Atwater 4-4-9 (toleransi ±20% untuk sayur tinggi serat), lihat plates.test.ts.
 */
import { type Food, normalize, type Nutrients, ZERO } from './foods';

export interface PlateComponent {
  id: string;
  label: string;
  /** Nama pendek untuk label porsi di ledger. */
  short?: string;
  per100: Nutrients;
  gDefault: number;
  gMin: number;
  gMax: number;
  step: number;
  /** Boleh dimatikan pengguna. */
  optional?: boolean;
  /** Opsional dan mati secara bawaan. */
  defaultOff?: boolean;
  /** Keterangan takaran rumah tangga, mis. "1 centong ±100 g". */
  hint?: string;
}

export interface PlateTemplate {
  id: string;
  name: string;
  /** Kata kunci pencocokan (dicek pada nama + alias yang sudah dinormalisasi). */
  match: RegExp[];
  components: PlateComponent[];
  /** Asumsi utama, ditampilkan kecil di kartu. */
  note?: string;
}

// ---------- Gizi bahan per 100 g (USDA SR Legacy / TKPI 2017 / resep) ----------
const N = (kcal: number, p: number, c: number, f: number): Nutrients => ({ kcal, p, c, f });

export const PER100 = {
  nasi: N(130, 2.7, 28.2, 0.3), // USDA 20045 nasi putih matang
  nasiUduk: N(180, 3, 30, 5), // nasi dimasak santan (TKPI nasi uduk ±179)
  nasiGoreng: N(180, 4, 27, 6), // nasi + ±5% minyak + bumbu
  lontong: N(120, 2.2, 26.5, 0.3), // nasi padat berkadar air lebih tinggi
  ayamGulai: N(229, 24, 0, 15), // USDA paha ayam berkulit, matang
  kuahGulai: N(130, 2, 5, 11.5), // kuah santan + bumbu
  nangka: N(95, 2, 9, 6), // gulai nangka muda bersantan
  daunSingkong: N(40, 3.7, 7, 0.5), // daun singkong rebus (TKPI)
  sambalHijau: N(160, 2, 8, 13.5), // cabai hijau + bawang, ditumis banyak minyak
  sambalMerah: N(180, 2, 10, 15), // sambal lado merah bermiyak
  minyak: N(884, 0, 0, 100), // USDA minyak sayur
  rendang: N(290, 24, 6, 19), // rendang daging sapi
  ayamPop: N(200, 27, 0, 10), // ayam rebus bumbu, digoreng sebentar
  ayamGoreng: N(260, 27, 3, 16), // ayam goreng berkulit (bumbu tipis)
  ayamBakar: N(220, 26, 3, 12), // ayam bakar kecap/bumbu
  ikan: N(200, 24, 2, 11), // ikan goreng/bakar bumbu
  telurBalado: N(190, 11, 5, 14), // telur rebus digoreng + sambal
  telurCeplok: N(196, 13.6, 0.8, 14.8), // USDA 01128 telur ceplok
  telurRebus: N(155, 12.6, 1.1, 10.6), // USDA 01129
  perkedel: N(200, 4, 20, 12), // kentang goreng dihaluskan + telur
  kerupuk: N(520, 2, 64, 28), // kerupuk goreng
  peyek: N(490, 14, 48, 27), // rempeyek kacang
  tempeGoreng: N(335, 19, 11, 24), // tempe goreng (TKPI)
  tahuGoreng: N(271, 17.2, 10.5, 20.2), // USDA 16129 tahu goreng
  orekTempe: N(260, 14, 18, 15), // tempe kering/orek kecap
  sayurTumis: N(90, 3, 6, 6), // tumis kangkung/buncis bermiyak
  sayurLodeh: N(70, 2, 6, 4.5), // sayur santan encer
  mieGoreng: N(170, 4, 25, 6), // mie/bihun goreng warteg
  sayurRebus: N(35, 2.5, 6, 0.4), // campuran kangkung, tauge, kacang panjang rebus
  bumbuKacang: N(440, 16, 36, 26), // saus kacang pecel/gado-gado (dengan gula merah)
  acar: N(40, 1, 8, 0.2), // timun-wortel cuka gula
  kuahSoto: N(30, 1.5, 1, 2.2), // kaldu ayam + sedikit minyak/santan
  ayamSuwir: N(190, 29, 0, 8), // daging ayam rebus tanpa kulit
  bihun: N(108, 1.8, 24, 0.2), // USDA bihun/rice noodle matang
  tauge: N(25, 1.8, 4.5, 0.1), // tauge rebus + kol (USDA)
  koya: N(450, 12, 60, 18), // kerupuk udang + bawang putih goreng
  bakso: N(200, 12, 14, 11), // bakso sapi + tepung tapioka
  kuahBakso: N(25, 1.2, 1, 1.8), // kaldu sapi
  mie: N(140, 5, 26, 2), // mie kuning basah, direbus
  sawi: N(15, 1.5, 2, 0.2), // sawi hijau rebus
  pangsit: N(450, 9, 50, 24), // pangsit goreng
  ayamKecap: N(200, 18, 10, 10), // topping mie ayam (ayam cincang kecap)
  minyakAyam: N(900, 0, 0, 100), // minyak ayam/bawang
  bawangGoreng: N(590, 6, 50, 40), // bawang merah goreng
  seafoodGulai: N(150, 18, 4, 7), // udang/cumi dimasak santan, padatan saja
  jeroan: N(250, 20, 8, 15), // paru/babat goreng atau gulai tunjang (rata-rata)
  dendeng: N(400, 40, 20, 18), // dendeng sapi kering goreng + lado
  kuahSotoSantan: N(85, 2.5, 3, 7), // kaldu sapi + santan/susu (soto betawi)
  dagingSapi: N(250, 26, 0, 16), // daging sapi rebus (USDA brisket simmered ±250)
  kentang: N(80, 1.8, 17, 0.5), // kentang rebus + tomat
  emping: N(480, 11, 66, 19), // emping melinjo goreng
} satisfies Record<string, Nutrients>;

const C = (
  id: string, label: string, per100: Nutrients, gDefault: number, opts: Partial<Omit<PlateComponent, 'id' | 'label' | 'per100' | 'gDefault'>> = {},
): PlateComponent => ({
  id, label, per100, gDefault,
  gMin: opts.gMin ?? 0,
  gMax: opts.gMax ?? Math.max(gDefault * 3, 50),
  step: opts.step ?? (gDefault >= 100 ? 25 : gDefault >= 40 ? 10 : 5),
  ...opts,
});

const nasiPutih = (g = 230) => C('nasi', 'Nasi putih', PER100.nasi, g, { short: 'nasi', step: 25, gMax: 600, hint: '1 centong ±100 g' });
const sambal = (g = 10) => C('sambal', 'Sambal', PER100.sambalMerah, g, { optional: true, gMax: 60 });
const kerupukOpt = (off = true) => C('kerupuk', 'Kerupuk', PER100.kerupuk, 10, { optional: true, defaultOff: off, step: 5, gMax: 60, hint: '1 keping ±10 g' });

// ---------- Nasi padang (lauk berganti sesuai nama menu) ----------
interface Lauk { id: string; label: string; short: string; per100: Nutrients; g: number; re?: RegExp; kuah?: boolean }
const PADANG_LAUK: Lauk[] = [
  { id: 'rendang', label: 'Rendang sapi', short: 'rendang', per100: PER100.rendang, g: 80, re: /\brendang\b/ },
  { id: 'ayam-pop', label: 'Ayam pop', short: 'ayam pop', per100: PER100.ayamPop, g: 100, re: /\bayam pop\b/ },
  { id: 'ayam-bakar', label: 'Ayam bakar', short: 'ayam bakar', per100: PER100.ayamBakar, g: 100, re: /\bayam bakar\b/ },
  { id: 'ayam-goreng', label: 'Ayam goreng', short: 'ayam goreng', per100: PER100.ayamGoreng, g: 100, re: /\bayam goreng\b/ },
  { id: 'telur-balado', label: 'Telur balado', short: 'telur balado', per100: PER100.telurBalado, g: 65, re: /\b(telur|telor)\b/ },
  { id: 'seafood', label: 'Udang/cumi gulai', short: 'udang/cumi', per100: PER100.seafoodGulai, g: 80, re: /\b(udang|cumi|sotong)\b/, kuah: true },
  { id: 'jeroan', label: 'Jeroan (paru/babat/tunjang)', short: 'jeroan', per100: PER100.jeroan, g: 70, re: /\b(paru|babat|tunjang|kikil|usus|hati|limpa|otak)\b/ },
  { id: 'dendeng', label: 'Dendeng balado', short: 'dendeng', per100: PER100.dendeng, g: 50, re: /\bdendeng\b/ },
  { id: 'ikan', label: 'Ikan bumbu', short: 'ikan', per100: PER100.ikan, g: 100, re: /\b(ikan|lele|tongkol|kembung|nila|bawal)\b/ },
  { id: 'ayam-gulai', label: 'Ayam gulai (paha)', short: 'ayam gulai', per100: PER100.ayamGulai, g: 90, kuah: true },
];

function padang(l: Lauk): PlateTemplate {
  return {
    id: `nasi-padang-${l.id}`,
    name: `Nasi padang ${l.short}`,
    match: [/\b(nasi padang|naspad|nasi kapau|nasi bungkus padang|nasi rames padang)\b/],
    note: 'Nyalakan "Minyak ekstra" bila nasi/lauk tampak sangat berminyak (±1 sdm = 124 kkal).',
    components: [
      nasiPutih(230),
      C('lauk', l.label, l.per100, l.g, { short: l.short, step: 10, gMax: 300 }),
      C('kuah', 'Kuah gulai', PER100.kuahGulai, l.kuah ? 60 : 40, { short: 'kuah', optional: true, step: 15, gMax: 200, hint: '1 sendok sayur ±30 g' }),
      C('nangka', 'Gulai nangka', PER100.nangka, 60, { short: 'nangka', optional: true, step: 10, gMax: 200 }),
      C('daun-singkong', 'Daun singkong', PER100.daunSingkong, 35, { short: 'daun singkong', optional: true, step: 10, gMax: 150 }),
      C('sambal-hijau', 'Sambal hijau', PER100.sambalHijau, 20, { short: 'sambal hijau', optional: true, step: 5, gMax: 80 }),
      C('sambal-merah', 'Sambal merah', PER100.sambalMerah, 10, { short: 'sambal merah', optional: true, step: 5, gMax: 60 }),
      C('minyak', 'Minyak ekstra (bila nasi/lauk berminyak)', PER100.minyak, 14, { short: 'minyak', optional: true, defaultOff: true, step: 3.5, gMax: 40, hint: '1 sdm ±14 g' }),
    ],
  };
}

const PADANG_DEFAULT = PADANG_LAUK.find((l) => l.id === 'ayam-gulai')!;

export const PLATES: PlateTemplate[] = [
  ...PADANG_LAUK.filter((l) => l.re).map(padang),
  padang(PADANG_DEFAULT),
  {
    id: 'nasi-uduk-komplit',
    name: 'Nasi uduk komplit',
    match: [/\bnasi uduk\b/],
    components: [
      C('nasi', 'Nasi uduk', PER100.nasiUduk, 200, { short: 'nasi uduk', step: 25, gMax: 500 }),
      C('lauk', 'Ayam goreng', PER100.ayamGoreng, 80, { short: 'ayam goreng', optional: true, step: 10, gMax: 250 }),
      C('telur', 'Telur dadar/balado', PER100.telurBalado, 50, { short: 'telur', optional: true, step: 10, gMax: 150 }),
      C('bihun', 'Bihun goreng', PER100.mieGoreng, 40, { short: 'bihun', optional: true, step: 10, gMax: 150 }),
      C('orek', 'Orek tempe', PER100.orekTempe, 30, { short: 'orek', optional: true, step: 10, gMax: 120 }),
      C('sambal', 'Sambal kacang', PER100.bumbuKacang, 15, { short: 'sambal kacang', optional: true, step: 5, gMax: 60 }),
      C('bawang', 'Bawang goreng', PER100.bawangGoreng, 3, { short: 'bawang goreng', optional: true, step: 1, gMax: 15 }),
      kerupukOpt(),
    ],
  },
  {
    id: 'nasi-pecel',
    name: 'Nasi pecel',
    match: [/\b(nasi pecel|pecel madiun|pecel sayur|sego pecel)\b/, /^pecel$/],
    components: [
      nasiPutih(200),
      C('sayur', 'Sayur rebus', PER100.sayurRebus, 120, { short: 'sayur', step: 20, gMax: 300 }),
      C('bumbu', 'Bumbu pecel', PER100.bumbuKacang, 40, { short: 'bumbu pecel', step: 5, gMax: 120 }),
      C('tempe', 'Tempe goreng', PER100.tempeGoreng, 30, { short: 'tempe', optional: true, step: 10, gMax: 120 }),
      C('peyek', 'Rempeyek', PER100.peyek, 15, { short: 'peyek', optional: true, step: 5, gMax: 60 }),
      C('telur', 'Telur ceplok', PER100.telurCeplok, 50, { short: 'telur', optional: true, defaultOff: true, step: 10, gMax: 120 }),
    ],
  },
  {
    id: 'nasi-goreng',
    name: 'Nasi goreng',
    match: [/\b(nasi goreng|nasgor)\b/],
    components: [
      C('nasi', 'Nasi goreng', PER100.nasiGoreng, 300, { short: 'nasi goreng', step: 25, gMax: 600, hint: '1 piring ±300 g' }),
      C('telur', 'Telur ceplok', PER100.telurCeplok, 50, { short: 'telur', optional: true, step: 10, gMax: 120 }),
      C('acar', 'Acar', PER100.acar, 20, { short: 'acar', optional: true, step: 10, gMax: 80 }),
      kerupukOpt(false),
      C('minyak', 'Minyak ekstra', PER100.minyak, 7, { short: 'minyak', optional: true, defaultOff: true, step: 3.5, gMax: 30, hint: '½ sdm ±7 g' }),
    ],
  },
  {
    id: 'nasi-rames',
    name: 'Nasi rames / warteg',
    match: [/\b(nasi rames|nasi warteg|warteg|nasi campur|nasi rawon campur|nasi ramesan)\b/],
    components: [
      nasiPutih(200),
      C('lauk', 'Ayam goreng', PER100.ayamGoreng, 80, { short: 'ayam goreng', step: 10, gMax: 250 }),
      C('sayur', 'Sayur tumis', PER100.sayurTumis, 70, { short: 'sayur', optional: true, step: 10, gMax: 200 }),
      C('orek', 'Orek tempe', PER100.orekTempe, 40, { short: 'orek', optional: true, step: 10, gMax: 120 }),
      C('mie', 'Mie/bihun goreng', PER100.mieGoreng, 50, { short: 'mie', optional: true, defaultOff: true, step: 10, gMax: 150 }),
      C('lodeh', 'Sayur lodeh', PER100.sayurLodeh, 80, { short: 'lodeh', optional: true, defaultOff: true, step: 20, gMax: 250 }),
      sambal(10),
      kerupukOpt(),
    ],
  },
  {
    id: 'gado-gado',
    name: 'Gado-gado',
    match: [/\b(gado gado|gado2|ketoprak|karedok|lotek)\b/],
    components: [
      C('lontong', 'Lontong', PER100.lontong, 100, { short: 'lontong', optional: true, step: 25, gMax: 300 }),
      C('sayur', 'Sayur rebus', PER100.sayurRebus, 150, { short: 'sayur', step: 25, gMax: 350 }),
      C('tahu', 'Tahu goreng', PER100.tahuGoreng, 40, { short: 'tahu', optional: true, step: 10, gMax: 120 }),
      C('tempe', 'Tempe goreng', PER100.tempeGoreng, 30, { short: 'tempe', optional: true, step: 10, gMax: 120 }),
      C('telur', 'Telur rebus', PER100.telurRebus, 50, { short: 'telur', optional: true, step: 25, gMax: 120 }),
      C('bumbu', 'Bumbu kacang', PER100.bumbuKacang, 60, { short: 'bumbu kacang', step: 10, gMax: 150 }),
      kerupukOpt(false),
    ],
  },
  {
    id: 'soto-santan',
    name: 'Soto betawi / bersantan',
    match: [/\b(soto betawi|soto santan|soto padang|soto daging)\b/],
    components: [
      C('kuah', 'Kuah santan/susu', PER100.kuahSotoSantan, 250, { short: 'kuah', step: 50, gMax: 500, hint: '1 mangkuk ±250 ml' }),
      C('daging', 'Daging sapi', PER100.dagingSapi, 60, { short: 'daging', step: 10, gMax: 200 }),
      C('kentang', 'Kentang & tomat', PER100.kentang, 40, { short: 'kentang', optional: true, step: 10, gMax: 150 }),
      C('emping', 'Emping', PER100.emping, 10, { short: 'emping', optional: true, step: 5, gMax: 40 }),
      C('nasi', 'Nasi putih', PER100.nasi, 150, { short: 'nasi', optional: true, step: 25, gMax: 400 }),
    ],
  },
  {
    id: 'soto',
    name: 'Soto ayam',
    match: [/\bsoto\b/],
    components: [
      C('kuah', 'Kuah soto', PER100.kuahSoto, 300, { short: 'kuah', step: 50, gMax: 600, hint: '1 mangkuk ±300 ml' }),
      C('ayam', 'Ayam suwir', PER100.ayamSuwir, 50, { short: 'ayam', step: 10, gMax: 150 }),
      C('bihun', 'Bihun/soun', PER100.bihun, 50, { short: 'bihun', optional: true, step: 10, gMax: 150 }),
      C('tauge', 'Tauge & kol', PER100.tauge, 30, { short: 'tauge', optional: true, step: 10, gMax: 100 }),
      C('telur', 'Telur rebus', PER100.telurRebus, 50, { short: 'telur', optional: true, defaultOff: true, step: 25, gMax: 100 }),
      C('koya', 'Koya', PER100.koya, 5, { short: 'koya', optional: true, defaultOff: true, step: 5, gMax: 30 }),
      C('nasi', 'Nasi putih', PER100.nasi, 150, { short: 'nasi', optional: true, step: 25, gMax: 400 }),
    ],
  },
  {
    id: 'mie-ayam',
    name: 'Mie ayam',
    match: [/\b(mie ayam|mi ayam|bakmi ayam|mie yamin|bakmi)\b/],
    components: [
      C('mie', 'Mie rebus', PER100.mie, 180, { short: 'mie', step: 20, gMax: 400 }),
      C('ayam', 'Ayam kecap', PER100.ayamKecap, 40, { short: 'ayam', step: 10, gMax: 150 }),
      C('minyak', 'Minyak ayam', PER100.minyakAyam, 8, { short: 'minyak ayam', optional: true, step: 2, gMax: 30 }),
      C('sawi', 'Sawi', PER100.sawi, 30, { short: 'sawi', optional: true, step: 10, gMax: 100 }),
      C('kuah', 'Kuah kaldu', PER100.kuahBakso, 150, { short: 'kuah', optional: true, step: 50, gMax: 400 }),
      C('bakso', 'Bakso', PER100.bakso, 40, { short: 'bakso', optional: true, defaultOff: true, step: 20, gMax: 200, hint: '1 butir ±20 g' }),
      C('pangsit', 'Pangsit goreng', PER100.pangsit, 10, { short: 'pangsit', optional: true, defaultOff: true, step: 5, gMax: 40 }),
    ],
  },
  {
    id: 'bakso',
    name: 'Bakso',
    match: [/\b(bakso|baso|pentol)\b/],
    components: [
      C('bakso', 'Bola bakso', PER100.bakso, 120, { short: 'bakso', step: 20, gMax: 400, hint: '1 butir sedang ±20 g' }),
      C('kuah', 'Kuah kaldu', PER100.kuahBakso, 250, { short: 'kuah', step: 50, gMax: 500 }),
      C('mie', 'Mie kuning', PER100.mie, 50, { short: 'mie', optional: true, step: 10, gMax: 200 }),
      C('bihun', 'Bihun', PER100.bihun, 40, { short: 'bihun', optional: true, step: 10, gMax: 150 }),
      C('tahu', 'Tahu bakso', PER100.tahuGoreng, 30, { short: 'tahu', optional: true, defaultOff: true, step: 10, gMax: 100 }),
      C('sawi', 'Sawi & seledri', PER100.sawi, 20, { short: 'sawi', optional: true, step: 10, gMax: 80 }),
      C('bawang', 'Bawang goreng', PER100.bawangGoreng, 3, { short: 'bawang goreng', optional: true, step: 1, gMax: 15 }),
    ],
  },
];

/** Add-on universal yang bisa ditambahkan ke piring mana pun. */
export const PLATE_ADDONS: PlateComponent[] = [
  C('+kerupuk', 'Kerupuk', PER100.kerupuk, 10, { short: 'kerupuk', step: 5, gMax: 60, hint: '1 keping ±10 g' }),
  C('+perkedel', 'Perkedel', PER100.perkedel, 50, { short: 'perkedel', step: 25, gMax: 200, hint: '1 buah ±50 g' }),
  C('+telur-ceplok', 'Telur ceplok', PER100.telurCeplok, 50, { short: 'telur ceplok', step: 25, gMax: 150, hint: '1 butir ±50 g' }),
  C('+telur-balado', 'Telur balado', PER100.telurBalado, 65, { short: 'telur balado', step: 15, gMax: 200, hint: '1 butir + sambal ±65 g' }),
  C('+tempe', 'Tempe goreng', PER100.tempeGoreng, 30, { short: 'tempe', step: 10, gMax: 150, hint: '1 potong ±30 g' }),
  C('+tahu', 'Tahu goreng', PER100.tahuGoreng, 40, { short: 'tahu', step: 10, gMax: 160, hint: '1 potong ±40 g' }),
  C('+peyek', 'Rempeyek', PER100.peyek, 20, { short: 'peyek', step: 10, gMax: 80, hint: '1 keping ±20 g' }),
  C('+nasi', 'Nasi tambah', PER100.nasi, 100, { short: 'nasi tambah', step: 25, gMax: 400, hint: '1 centong ±100 g' }),
  C('+kuah', 'Kuah tambah', PER100.kuahGulai, 30, { short: 'kuah tambah', step: 15, gMax: 150, hint: '1 sendok sayur ±30 g' }),
];

const NOT_A_PLATE = /\b(bumbu|instan|instant|rasa|perisa|saus|chips?|snack|frozen|beku|kemasan|seasoning|cup)\b|^(keripik|kripik|kerupuk|krupuk|chiki|pop mie|bakso goreng|cilok)\b/;

/** Cari template piring untuk sebuah makanan. Data resmi (conf A) & minuman tidak diurai. */
export function matchPlate(food: Pick<Food, 'n' | 'a' | 'd' | 'conf'> & { b?: Food['b'] }): PlateTemplate | null {
  if (food.d === 1 || food.conf === 'A') return null;
  const key = normalize(`${food.n} ${(food.a ?? []).join(' ')}`);
  if (NOT_A_PLATE.test(normalize(food.n))) return null;
  for (const t of PLATES) {
    if (!t.match.some((re) => re.test(key))) continue;
    if (t.id.startsWith('nasi-padang-') && t.id !== 'nasi-padang-ayam-gulai') {
      const lauk = PADANG_LAUK.find((l) => `nasi-padang-${l.id}` === t.id);
      if (!lauk?.re?.test(normalize(food.n))) continue;
    }
    return t;
  }
  return null;
}

export function plateById(id: string): PlateTemplate | null {
  return PLATES.find((t) => t.id === id) ?? null;
}

/** Komponen piring + add-on yang dikenal (untuk mencari id). */
export function findComponent(t: PlateTemplate, id: string): PlateComponent | undefined {
  return t.components.find((c) => c.id === id) ?? PLATE_ADDONS.find((c) => c.id === id);
}

/** Gram bawaan: komponen wajib + opsional yang menyala. Key yang tidak ada = komponen mati. */
export function defaultGrams(t: PlateTemplate): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of t.components) if (!c.defaultOff) out[c.id] = c.gDefault;
  return out;
}

export function componentNutrients(c: PlateComponent, grams: number): Nutrients {
  if (!(grams > 0)) return ZERO;
  const k = grams / 100;
  return { kcal: c.per100.kcal * k, p: c.per100.p * k, c: c.per100.c * k, f: c.per100.f * k };
}

/** Total gizi piring. `grams` berisi id komponen/add-on → gram; id yang tidak ada atau 0 tidak dihitung. */
export function plateTotal(t: PlateTemplate, grams: Record<string, number>): Nutrients {
  let tot = ZERO;
  for (const [id, g] of Object.entries(grams)) {
    const c = findComponent(t, id);
    if (!c) continue;
    const n = componentNutrients(c, g);
    tot = { kcal: tot.kcal + n.kcal, p: tot.p + n.p, c: tot.c + n.c, f: tot.f + n.f };
  }
  return tot;
}

/** Ringkasan untuk portionLabel, mis. "Piring: nasi 230 g, ayam gulai 90 g, …". */
export function plateLabel(t: PlateTemplate, grams: Record<string, number>): string {
  const ids = [...t.components.map((c) => c.id), ...PLATE_ADDONS.map((c) => c.id)];
  const parts = ids
    .filter((id) => (grams[id] ?? 0) > 0)
    .map((id) => {
      const c = findComponent(t, id)!;
      return `${c.short ?? c.label.toLowerCase()} ${Math.round(grams[id]! * 10) / 10} g`;
    });
  return `Piring: ${parts.join(', ')}`;
}

/** Prefix key di LogEntry.extras untuk menyimpan isi piring (supaya bisa disunting ulang). */
export const PLATE_KEY = 'pl.';

export function gramsToExtras(grams: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(grams).filter(([, g]) => g > 0).map(([id, g]) => [PLATE_KEY + id, g]));
}

export function gramsFromExtras(extras: Record<string, number>): Record<string, number> | null {
  const e = Object.entries(extras).filter(([k]) => k.startsWith(PLATE_KEY));
  if (!e.length) return null;
  return Object.fromEntries(e.map(([k, g]) => [k.slice(PLATE_KEY.length), g]));
}
