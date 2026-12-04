import { describe, expect, it, vi } from 'vitest';
import {
  atwaterDeviation,
  cleanQuery,
  extractText,
  groundingSources,
  isNonOfficialDomain,
  matchSource,
  parseModelJson,
  sanitizeAiComponents,
  sanitizeItems,
  toNum,
} from '../../netlify/lib/food-search-core.mjs';
import { handleFoodSearch } from '../../netlify/lib/food-search-handler.mjs';

const item = (over: Record<string, unknown> = {}) => ({
  name: 'Mie Gacoan Level 2',
  brand: 'Mie Gacoan',
  portion_label: '1 porsi (±250 g)',
  portion_grams: 250,
  unit: 'g',
  kcal: 520,
  p: 14.5,
  c: 68,
  f: 21,
  source: 'estimate',
  source_url: null,
  confidence: 'sedang',
  note: 'Asumsi mie matang 200 g.',
  ...over,
});

const SOURCES = [
  { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AAA', title: 'kfc.co.id', domain: 'kfc.co.id' },
  { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/BBB', title: 'fatsecret.co.id', domain: 'fatsecret.co.id' },
];

describe('parseModelJson (parser toleran)', () => {
  it('JSON murni', () => {
    expect(parseModelJson('{"items":[{"name":"a"}]}')).toEqual({ items: [{ name: 'a' }] });
  });

  it('blok ```json``` dengan teks di sekitarnya', () => {
    const t = 'Berikut hasilnya:\n```json\n{"items":[{"name":"Seblak"}]}\n```\nSemoga membantu.';
    expect(parseModelJson(t)?.items[0].name).toBe('Seblak');
  });

  it('objek {...} pertama di tengah teks, kurung kurawal di dalam string aman', () => {
    const t = 'Hasil {bukan json} lalu {"items":[{"name":"Kopi {Mantan}","note":"a \\"b\\" }"}]} selesai';
    const v = parseModelJson(t);
    expect(v?.items[0].name).toBe('Kopi {Mantan}');
  });

  it('koma ekor diperbaiki', () => {
    expect(parseModelJson('{"items":[{"name":"x","kcal":100,},],}')?.items[0].kcal).toBe(100);
  });

  it('array dibungkus menjadi { items }', () => {
    expect(parseModelJson('[{"name":"Bakso"}]')).toEqual({ items: [{ name: 'Bakso' }] });
  });

  it('teks rusak → null', () => {
    expect(parseModelJson('maaf, saya tidak menemukan data')).toBeNull();
    expect(parseModelJson('')).toBeNull();
    expect(parseModelJson(undefined)).toBeNull();
    expect(parseModelJson('{"items": [')).toBeNull();
  });

  it('extractText mengabaikan bagian thought', () => {
    const data = { candidates: [{ content: { parts: [{ text: 'mikir', thought: true }, { text: '{"items":[]}' }] } }] };
    expect(extractText(data)).toBe('{"items":[]}');
    expect(extractText({})).toBe('');
  });
});

describe('angka & Atwater', () => {
  it('toNum: tak valid = null (bukan 0)', () => {
    expect(toNum(12.5)).toBe(12.5);
    expect(toNum('12,5')).toBe(12.5);
    expect(toNum('350 kkal')).toBe(350);
    expect(toNum('')).toBeNull();
    expect(toNum(null)).toBeNull();
    expect(toNum('tidak diketahui')).toBeNull();
    expect(toNum(Number.NaN)).toBeNull();
    expect(toNum(0)).toBe(0);
  });

  it('atwaterDeviation relatif terhadap kcal, toleransi absolut untuk angka kecil', () => {
    expect(atwaterDeviation(519, 14.5, 68, 21)).toBeCloseTo(0, 5);
    expect(atwaterDeviation(5, 0.3, 0, 0)).toBe(0); // kopi hitam: selisih < 10 kkal
    expect(atwaterDeviation(400, 10, 60, 10)).toBeCloseTo(0.075, 3); // 370 vs 400
  });

  it('cleanQuery: 2..80 huruf, karakter aneh dibuang', () => {
    expect(cleanQuery('  Mie   "Gacoan"  ')).toBe('Mie Gacoan');
    expect(cleanQuery('a')).toBeNull();
    expect(cleanQuery('x'.repeat(81))).toBeNull();
    expect(cleanQuery(42)).toBeNull();
  });
});

describe('sanitizeItems', () => {
  it('item valid dibulatkan 1 desimal', () => {
    const [x] = sanitizeItems([item({ kcal: 520.04, p: 14.55 })]);
    expect(x).toMatchObject({ name: 'Mie Gacoan Level 2', brand: 'Mie Gacoan', kcal: 520, p: 14.6, unit: 'g', source: 'estimate', grounded: false });
  });

  it('buang angka hilang/rusak, kcal <= 0 atau > 3000, makro negatif (tak ada 0 palsu)', () => {
    const out = sanitizeItems([
      item({ kcal: null }),
      item({ name: 'B', p: 'tidak tahu' }),
      item({ name: 'C1', kcal: 0, p: 0, c: 0, f: 0 }),
      item({ name: 'D1', kcal: 3500, p: 100, c: 400, f: 150 }),
      item({ name: 'E1', f: -1 }),
      item({ name: 'x' }), // nama terlalu pendek
      'bukan objek',
    ]);
    expect(out).toEqual([]);
  });

  it('Atwater >25% → rendah + catatan; >40% → dibuang', () => {
    // 4*10 + 4*50 + 9*10 = 330; kcal 450 → selisih 26,7%
    const [low] = sanitizeItems([item({ kcal: 450, p: 10, c: 50, f: 10, confidence: 'sedang' })]);
    expect(low?.confidence).toBe('rendah');
    expect(low?.note).toMatch(/tidak cocok/);
    // kcal 600 vs 330 → 45%
    expect(sanitizeItems([item({ kcal: 600, p: 10, c: 50, f: 10 })])).toEqual([]);
  });

  it('official hanya bila grounded dan URL cocok dengan sumber Google Search', () => {
    const off = item({ source: 'official', source_url: 'https://www.kfc.co.id/menu', confidence: 'tinggi' });
    const [ok] = sanitizeItems([off], { grounded: true, sources: SOURCES });
    expect(ok).toMatchObject({ source: 'official', source_url: 'https://www.kfc.co.id/menu', source_name: 'kfc.co.id', confidence: 'tinggi', grounded: true });

    const [fake] = sanitizeItems([{ ...off, source_url: 'https://situs-karangan.com/gizi' }], { grounded: true, sources: SOURCES });
    expect(fake).toMatchObject({ source: 'estimate', source_url: null, confidence: 'sedang' });
    expect(fake?.note).toMatch(/tidak terverifikasi/);

    const [notGrounded] = sanitizeItems([off], { grounded: false, sources: SOURCES });
    expect(notGrounded).toMatchObject({ source: 'estimate', source_url: null, confidence: 'sedang' });
  });

  it('estimasi dari basis data komunitas tetap estimate tapi menyimpan domain', () => {
    const [x] = sanitizeItems([item({ source_url: 'https://www.fatsecret.co.id/kalori-gizi/x' })], { grounded: true, sources: SOURCES });
    expect(x).toMatchObject({ source: 'estimate', source_name: 'fatsecret.co.id' });
  });

  it('"official" dari basis data komunitas / aplikasi pesan-antar diturunkan jadi estimate', () => {
    const [x] = sanitizeItems(
      [item({ source: 'official', source_url: 'https://www.fatsecret.co.id/kalori-gizi/x', confidence: 'tinggi' })],
      { grounded: true, sources: SOURCES },
    );
    expect(x).toMatchObject({ source: 'estimate', source_name: 'fatsecret.co.id', confidence: 'sedang' });
    expect(x?.note).toMatch(/bukan sumber resmi/);
    expect(isNonOfficialDomain('fatsecret.co.id')).toBe(true);
    expect(isNonOfficialDomain('food.grab.com')).toBe(true);
    expect(isNonOfficialDomain('myfitnesspal.com')).toBe(true);
    expect(isNonOfficialDomain('kfc.co.id')).toBe(false);
    expect(isNonOfficialDomain('max.co.id')).toBe(false);
    expect(isNonOfficialDomain(null)).toBe(false);
  });

  it('berat porsi tidak masuk akal → portion_grams null + rendah', () => {
    const [x] = sanitizeItems([item({ portion_grams: 50 })]); // 520 kkal dalam 50 g mustahil
    expect(x).toMatchObject({ portion_grams: null, confidence: 'rendah' });
  });

  it('duplikat merek+nama dibuang dan maks 8 item', () => {
    const many = Array.from({ length: 12 }, (_, i) => item({ name: `Menu ${i}` }));
    expect(sanitizeItems([item(), item({ name: 'mie gacoan  level 2!' }), ...many])).toHaveLength(8);
    expect(sanitizeItems([item(), item({ name: 'MIE GACOAN LEVEL 2' })])).toHaveLength(1);
  });

  it('brand "null"/kosong → null; unit selain ml → g', () => {
    const [x] = sanitizeItems([item({ brand: 'null', unit: 'liter' })]);
    expect(x).toMatchObject({ brand: null, unit: 'g' });
  });
});

describe('sanitizeAiComponents (AI Log / ai-estimate)', () => {
  const comp = (over: Record<string, unknown> = {}) => ({
    name: 'Nasi putih', query: 'nasi putih', grams: 150, unit: 'g', kcal: 195, p: 4, c: 43, f: 0.4, confidence: 'tinggi', ...over,
  });

  it('komponen valid dibulatkan; angka hilang/rusak dibuang (tak ada 0 palsu)', () => {
    const out = sanitizeAiComponents([
      comp({ kcal: 195.04 }),
      comp({ name: 'tanpa gram', grams: null }),
      comp({ name: 'kcal teks', kcal: 'banyak' }),
      comp({ name: 'makro negatif', f: -1 }),
      comp({ name: 'gram 0', grams: 0 }),
      'bukan objek',
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ name: 'Nasi putih', kcal: 195, grams: 150, unit: 'g', confidence: 'tinggi' });
  });

  it('kcal 0 padahal makro bernilai = 0 palsu → dibuang; nol sungguhan (air) diterima', () => {
    expect(sanitizeAiComponents([comp({ kcal: 0 })])).toEqual([]);
    const [air] = sanitizeAiComponents([comp({ name: 'Air mineral', unit: 'ml', grams: 600, kcal: 0, p: 0, c: 0, f: 0 })]);
    expect(air).toMatchObject({ kcal: 0, unit: 'ml' });
  });

  it('Atwater > 20% → rendah + catatan, tetap ditampilkan', () => {
    const [x] = sanitizeAiComponents([comp({ kcal: 300 })]); // 4*4 + 4*43 + 9*0,4 = 191,6
    expect(x).toMatchObject({ confidence: 'rendah' });
    expect(x?.note).toMatch(/tidak cocok/);
  });

  it('gram sangat kecil tidak dibulatkan jadi 0 (gizi per 100 g di klien tidak tak hingga); maks 15 komponen', () => {
    const [salt] = sanitizeAiComponents([comp({ name: 'Garam', grams: 0.02, kcal: 0, p: 0, c: 0, f: 0 })]);
    expect(salt?.grams).toBe(1);
    expect(sanitizeAiComponents(Array.from({ length: 20 }, (_, i) => comp({ name: `K${i}` })))).toHaveLength(15);
  });
});

describe('sumber grounding', () => {
  it('groundingSources mengambil uri/title/domain dan membuang duplikat', () => {
    const meta = {
      groundingChunks: [
        { web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AAA', title: 'kfc.co.id' } },
        { web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AAA', title: 'kfc.co.id' } },
        { web: { uri: 'https://www.fatsecret.co.id/x', title: 'Kalori di KFC' } },
        { retrievedContext: {} },
      ],
    };
    expect(groundingSources(meta)).toEqual([
      { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AAA', title: 'kfc.co.id', domain: 'kfc.co.id' },
      { uri: 'https://www.fatsecret.co.id/x', title: 'Kalori di KFC', domain: 'fatsecret.co.id' },
    ]);
    expect(groundingSources(undefined)).toEqual([]);
  });

  it('matchSource: domain/subdomain cocok, uri pengalihan persis cocok, lainnya null', () => {
    expect(matchSource('https://order.kfc.co.id/menu', SOURCES)).toBe('kfc.co.id');
    expect(matchSource(SOURCES[0]!.uri, SOURCES)).toBe('kfc.co.id');
    expect(matchSource('https://vertexaisearch.cloud.google.com/grounding-api-redirect/ZZZ', SOURCES)).toBeNull();
    expect(matchSource('https://kfc.co.id.penipu.com/', SOURCES)).toBeNull();
    expect(matchSource('bukan url', SOURCES)).toBeNull();
    // URL karangan berupa akhiran publik saja tidak boleh cocok dengan semua domain .co.id
    expect(matchSource('https://co.id/gizi', SOURCES)).toBeNull();
    expect(matchSource('https://id/gizi', SOURCES)).toBeNull();
    // sumber berupa subdomain, URL model di domain induknya → tetap cocok
    expect(matchSource('https://kfc.co.id/menu', [{ uri: 'https://vertexaisearch.cloud.google.com/x', title: 'order.kfc.co.id', domain: 'order.kfc.co.id' }])).toBe('order.kfc.co.id');
  });
});

// ---------- Handler dengan fetch tiruan ----------

const ENV = { GEMINI_API_KEY: 'test-key', AI_GEMINI_ZERO_COST_VERIFIED: 'true', GEMINI_SEARCH_ENABLED: 'true', AI_GEMINI_SEARCH_ZERO_COST_VERIFIED: 'true' };
const allow = async () => true;
const quiet = () => undefined;

const post = (body: unknown, method = 'POST') =>
  new Request('https://contoh.netlify.app/.netlify/functions/food-search', {
    method,
    headers: { 'content-type': 'application/json' },
    ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });

const geminiOk = (text: string, groundingMetadata?: unknown) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP', groundingMetadata }] }), { status: 200 });

const GROUNDING = {
  groundingChunks: [{ web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AAA', title: 'kfc.co.id' } }],
  searchEntryPoint: { renderedContent: '<div class="container">chip</div>' },
};

describe('handleFoodSearch', () => {
  it('validasi awal: 405, 503, 401, 400', async () => {
    const fetch = vi.fn();
    expect((await handleFoodSearch(post(null, 'GET'), ENV, { fetch, authorize: allow })).status).toBe(405);
    expect((await handleFoodSearch(post({ q: 'mie' }), {}, { fetch, authorize: allow })).status).toBe(503);
    expect((await handleFoodSearch(post({ q: 'mie' }), ENV, { fetch, authorize: async () => false })).status).toBe(401);
    expect((await handleFoodSearch(post('bukan json'), ENV, { fetch, authorize: allow })).status).toBe(400);
    const short = await handleFoodSearch(post({ q: ' a ' }), ENV, { fetch, authorize: allow });
    expect(short.status).toBe(400);
    expect((await short.json()).error).toMatch(/minimal 2/);
    const long = await handleFoodSearch(post({ q: 'x'.repeat(81) }), ENV, { fetch, authorize: allow });
    expect((await long.json()).error).toMatch(/maks 80/);
    expect(fetch).not.toHaveBeenCalled();
    expect(short.headers.get('cache-control')).toBe('no-store');
  });

  it('grounded sukses: satu panggilan dengan tool google_search, sumber & search_entry ikut', async () => {
    const text = '```json\n' + JSON.stringify({ items: [item({ name: 'KFC Original 1 pc', brand: 'KFC', kcal: 300, p: 20, c: 10, f: 20, source: 'official', source_url: 'https://kfc.co.id/gizi', confidence: 'tinggi' })] }) + '\n```';
    const fetch = vi.fn(async () => geminiOk(text, GROUNDING));
    const r = await handleFoodSearch(post({ q: 'kfc original' }), ENV, { fetch, authorize: allow, log: quiet });
    expect(r.status).toBe(200);
    const body = await r.json();
    expect(fetch).toHaveBeenCalledTimes(1);
    const payload = JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(payload.tools).toEqual([{ google_search: {} }]);
    expect(payload.generationConfig.responseSchema).toBeUndefined();
    expect(body).toMatchObject({ query: 'kfc original', grounded: true, search_entry: '<div class="container">chip</div>' });
    expect(body.items[0]).toMatchObject({ source: 'official', source_name: 'kfc.co.id', confidence: 'tinggi', grounded: true });
    expect(body.sources).toHaveLength(1);
  });

  it('grounded 429 → cadangan tanpa tools (responseSchema), hasil estimate', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('quota', { status: 429 }))
      .mockResolvedValueOnce(geminiOk(JSON.stringify({ items: [item({ source: 'official', confidence: 'tinggi' })] })));
    const r = await handleFoodSearch(post({ q: 'mie gacoan level 2' }), ENV, { fetch, authorize: allow, log: quiet });
    const body = await r.json();
    expect(r.status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
    const payload = JSON.parse((fetch.mock.calls[1] as unknown as [string, RequestInit])[1].body as string);
    expect(payload.tools).toBeUndefined();
    expect(payload.generationConfig.responseMimeType).toBe('application/json');
    expect(body.grounded).toBe(false);
    expect(body.items[0]).toMatchObject({ source: 'estimate', confidence: 'sedang', source_url: null, grounded: false });
  });

  it('JSON grounded tak terbaca → cadangan', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(geminiOk('Maaf, saya tidak menemukan informasi.', GROUNDING))
      .mockResolvedValueOnce(geminiOk(JSON.stringify({ items: [item()] })));
    const body = await (await handleFoodSearch(post({ q: 'seblak jeletot' }), ENV, { fetch, authorize: allow, log: quiet })).json();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(body.items).toHaveLength(1);
  });

  it('bukan makanan → items kosong tanpa panggilan cadangan', async () => {
    const fetch = vi.fn(async () => geminiOk('{"items": [], "not_food": true}', GROUNDING));
    const body = await (await handleFoodSearch(post({ q: 'obeng plus' }), ENV, { fetch, authorize: allow, log: quiet })).json();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(body).toMatchObject({ items: [], not_food: true, search_entry: null });
  });

  it('dua panggilan 429 → 429 ramah; error lain → 502', async () => {
    const f429 = vi.fn(async () => new Response('quota', { status: 429 }));
    const r = await handleFoodSearch(post({ q: 'richeese fire wings' }), ENV, { fetch: f429, authorize: allow, log: quiet });
    expect(r.status).toBe(429);
    expect((await r.json()).error).toMatch(/Kuota/);
    const f500 = vi.fn(async () => new Response('err', { status: 500 }));
    expect((await handleFoodSearch(post({ q: 'richeese fire wings' }), ENV, { fetch: f500, authorize: allow, log: quiet })).status).toBe(502);
    const fThrow = vi.fn(async () => { throw new TypeError('network'); });
    expect((await handleFoodSearch(post({ q: 'richeese fire wings' }), ENV, { fetch: fThrow, authorize: allow, log: quiet })).status).toBe(502);
  });
});
