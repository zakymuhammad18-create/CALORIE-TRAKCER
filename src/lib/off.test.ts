import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  atwaterPlausible, lookupBarcode, lookupBarcodeDetailed, offQueryVariants, offToFood, type OffOptions, type OffProduct, OffSearchError,
  rankOffProducts, resetOffState, searchOff, searchOffDetailed,
} from './off';

// Fixture fiktif (barcode & merek buatan) yang meniru bentuk respons Open Food Facts.
// Container CI tidak bisa mengakses openfoodfacts.org, jadi jaringan selalu di-mock.

/** Gaya Search-a-licious: nama berupa objek per bahasa, brands berupa array. */
const SAL_INDO: OffProduct = {
  code: '8990000000017',
  product_name: { main: 'Cassava Chips Balado', id: 'Keripik Singkong Balado' },
  brands: ['MerekUji', 'Grup Uji'],
  quantity: '60 g',
  serving_size: '30 g',
  serving_quantity: 30,
  countries_tags: ['en:indonesia'],
  nutriments: { 'energy-kcal_100g': 520, proteins_100g: 3, carbohydrates_100g: 62, fat_100g: 28 },
};
const SAL_FOREIGN: OffProduct = {
  code: '4000000000018',
  product_name: 'Cassava Crisps Paprika',
  brands: 'TestBrand',
  quantity: '150 g',
  countries_tags: ['en:germany'],
  nutriments: { 'energy-kcal_100g': 510, proteins_100g: 2, carbohydrates_100g: 60, fat_100g: 28 },
};
/** Gaya API lama: product_name_id terpisah, angka kadang berupa string. */
const LEGACY_INDO: OffProduct = {
  code: '8990000000024',
  product_name_id: 'Keripik Singkong Original',
  product_name: 'Cassava Chips Original',
  brands: 'MerekUji, Grup Uji',
  quantity: '60g',
  countries_tags: ['en:indonesia'],
  nutriments: { 'energy-kcal_100g': '515', proteins_100g: '2.5', carbohydrates_100g: '63', fat_100g: '27' },
};
const LEGACY_DUP_OF_SAL: OffProduct = { ...SAL_INDO, product_name: undefined, product_name_id: 'Keripik Singkong Balado', brands: 'MerekUji' };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
type Route = 'sal' | 'id' | 'world';
type Handler = (url: URL, signal: AbortSignal) => Response | Promise<Response>;
const hang: Handler = (_u, signal) =>
  new Promise((_res, rej) => signal.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))));

function mockFetch(routes: Partial<Record<Route, Handler>>) {
  const calls: { route: Route; url: URL }[] = [];
  const fetch = async (url: string, init: { signal: AbortSignal }) => {
    const u = new URL(url);
    const route: Route = u.host.startsWith('search.') ? 'sal' : u.host.startsWith('id.') ? 'id' : 'world';
    calls.push({ route, url: u });
    const h = routes[route];
    if (!h) throw new TypeError('Failed to fetch');
    return h(u, init.signal);
  };
  const count = (r: Route) => calls.filter((c) => c.route === r).length;
  const queries = (r: Route) => calls.filter((c) => c.route === r).map((c) => c.url.searchParams.get(r === 'sal' ? 'q' : 'search_terms'));
  return { fetch, calls, count, queries };
}

const FAST: OffOptions = { timeoutMs: 60, retryDelayMs: 1, graceMs: 5, settleMs: 0 };

beforeEach(() => resetOffState());
afterEach(() => vi.unstubAllGlobals());

describe('offToFood', () => {
  it('produk per 100 g + nama Indonesia dari objek per bahasa', () => {
    const f = offToFood(SAL_INDO)!;
    expect(f).toMatchObject({
      id: 'off-8990000000017', n: 'Keripik Singkong Balado', m: 'MerekUji', b: 'g', kcal: 520, p: 3, c: 62, f: 28,
      conf: 'C', src: 'off', sg: 30, sl: '1 sajian (30 g)', pk: 60, d: 0,
    });
  });

  it('prioritas nama: product_name_id, lalu product_name, lalu generic_name', () => {
    expect(offToFood(LEGACY_INDO)!.n).toBe('Keripik Singkong Original');
    expect(offToFood({ ...LEGACY_INDO, product_name_id: '' })!.n).toBe('Cassava Chips Original');
    expect(offToFood({ ...LEGACY_INDO, product_name_id: undefined, product_name: '  ', generic_name: 'Keripik singkong' })!.n).toBe('Keripik singkong');
    expect(offToFood({ ...LEGACY_INDO, product_name_id: undefined, product_name: undefined })).toBeNull();
  });

  it('angka string dari API lama dibaca, merek pertama diambil', () => {
    expect(offToFood(LEGACY_INDO)).toMatchObject({ kcal: 515, p: 2.5, c: 63, f: 27, m: 'MerekUji', pk: 60, sg: 100, sl: '100 g' });
  });

  it('hanya nilai per sajian + serving_quantity -> dikonversi ke per 100 ml', () => {
    const f = offToFood({
      code: '8990000000031',
      product_name: 'Susu Kedelai Uji',
      quantity: '250ml',
      serving_size: '1 kotak (250 ml)',
      serving_quantity: '250',
      nutriments: { 'energy-kcal_serving': 150, proteins_serving: 7.5, carbohydrates_serving: 20, fat_serving: 5 },
    })!;
    expect(f).toMatchObject({ b: 'ml', d: 1, kcal: 60, p: 3, c: 8, f: 2, sg: 250, sl: '1 sajian (1 kotak (250 ml))' });
    expect(f.ref).toContain('per sajian');
    expect(f.pk).toBeUndefined(); // isi kemasan = 1 sajian
  });

  it('per sajian tanpa berat sajian ditolak (tidak bisa dihitung per 100 g)', () => {
    expect(offToFood({ code: '8990000000032', product_name: 'X', nutriments: { 'energy-kcal_serving': 150, proteins_serving: 7, carbohydrates_serving: 20, fat_serving: 5 } })).toBeNull();
  });

  it('kkal kosong tapi kJ ada -> dibagi 4,184', () => {
    const base = { code: '8990000000048', product_name: 'Biskuit Uji', nutriments: { proteins_100g: 7, carbohydrates_100g: 68, fat_100g: 22 } };
    expect(offToFood({ ...base, nutriments: { ...base.nutriments, 'energy-kj_100g': 2092 } })!.kcal).toBe(500);
    const f = offToFood({ ...base, nutriments: { ...base.nutriments, energy_100g: 2092 } })!;
    expect(f.kcal).toBe(500);
    expect(f.ref).toContain('kJ');
  });

  it('tidak pernah mengisi 0 palsu: makro yang tidak diketahui -> produk ditolak', () => {
    const nu = { 'energy-kcal_100g': 520, proteins_100g: 3, carbohydrates_100g: 62, fat_100g: 28 };
    for (const k of Object.keys(nu)) {
      const partial: Record<string, unknown> = { ...nu };
      delete partial[k];
      expect(offToFood({ ...SAL_INDO, nutriments: partial }), `tanpa ${k}`).toBeNull();
      expect(offToFood({ ...SAL_INDO, nutriments: { ...nu, [k]: '' } }), `${k} string kosong`).toBeNull();
      expect(offToFood({ ...SAL_INDO, nutriments: { ...nu, [k]: null } }), `${k} null`).toBeNull();
    }
    expect(offToFood({ ...SAL_INDO, nutriments: undefined })).toBeNull();
  });

  it('nol yang memang tertulis di label diterima (air mineral)', () => {
    const f = offToFood({
      code: '8990000000055', product_name: 'Air Mineral Uji', quantity: '600 ml',
      nutriments: { 'energy-kcal_100g': 0, proteins_100g: 0, carbohydrates_100g: 0, fat_100g: 0 },
    })!;
    expect(f).toMatchObject({ kcal: 0, p: 0, c: 0, f: 0, b: 'ml', pk: 600 });
  });

  it('data rusak tetap ditolak', () => {
    const nu = SAL_INDO.nutriments!;
    expect(offToFood({ ...SAL_INDO, nutriments: { ...nu, 'energy-kcal_100g': 2100 } })).toBeNull(); // kJ tertulis sebagai kkal
    expect(offToFood({ ...SAL_INDO, nutriments: { ...nu, carbohydrates_100g: 95, fat_100g: 30 } })).toBeNull(); // > 105 g per 100 g
    expect(offToFood({ ...SAL_INDO, nutriments: { ...nu, proteins_100g: -1 } })).toBeNull();
    expect(offToFood({ ...SAL_INDO, code: undefined })).toBeNull();
    expect(offToFood({ ...SAL_INDO, serving_quantity: 1, nutriments: { 'energy-kcal_serving': 100, proteins_serving: 3, carbohydrates_serving: 10, fat_serving: 5 } })).toBeNull();
  });

  it('Atwater ringan: kkal 0 padahal makro besar / makro 0 padahal kkal besar -> ditolak (0 palsu)', () => {
    const nu = SAL_INDO.nutriments!;
    // kkal 0 / jauh di bawah 4P+4K+9L (512 kkal)
    expect(offToFood({ ...SAL_INDO, nutriments: { ...nu, 'energy-kcal_100g': 0 } })).toBeNull();
    expect(offToFood({ ...SAL_INDO, nutriments: { ...nu, 'energy-kcal_100g': 120 } })).toBeNull();
    // makro semua 0 padahal kkal 450
    expect(offToFood({ ...SAL_INDO, nutriments: { 'energy-kcal_100g': 450, proteins_100g: 0, carbohydrates_100g: 0, fat_100g: 0 } })).toBeNull();
    expect(atwaterPlausible(0, 10, 60, 15)).toBe(false);
  });

  it('Atwater ringan tidak menolak data sah: gula alkohol, minuman beralkohol, rendah kalori', () => {
    // permen bebas gula: karbo 98 g (sebagian besar poliol), 240 kkal (61% dari Atwater)
    expect(atwaterPlausible(240, 0, 98, 0)).toBe(true);
    // bir tanpa data alkohol: 43 kkal, makro hanya ±16 kkal (energi > makro tidak ditolak)
    expect(atwaterPlausible(43, 0.5, 3.6, 0)).toBe(true);
    // minuman keras 40% vol: makro 0 tapi alkohol diketahui
    const spirit = offToFood({
      code: '8990000000062', product_name: 'Minuman Uji 40%', quantity: '700 ml',
      nutriments: { 'energy-kcal_100g': 231, proteins_100g: 0, carbohydrates_100g: 0, fat_100g: 0, alcohol_100g: 40 },
    });
    expect(spirit).toMatchObject({ kcal: 231, b: 'ml' });
    // teh/kopi tanpa gula, soda zero
    expect(atwaterPlausible(2, 0.1, 0.3, 0)).toBe(true);
    expect(atwaterPlausible(0.4, 0, 0, 0)).toBe(true);
    // kkal sedikit di bawah karena pembulatan / serat
    expect(atwaterPlausible(216, 15.6, 64.5, 4.3)).toBe(true); // dedak gandum (label AS, karbo termasuk serat)
  });

  it('barcode berupa angka (Search-a-licious) tetap jadi id stabil', () => {
    expect(offToFood({ ...SAL_INDO, code: 8990000000017 })!.id).toBe('off-8990000000017');
  });
});

describe('offQueryVariants', () => {
  it('query dipangkas: buang rasa/ukuran/angka gram-ml/pcs/level N, lalu 2 kata pertama', () => {
    expect(offQueryVariants('Chitato Rasa Sapi Panggang 68g')).toEqual(['chitato rasa sapi panggang 68g', 'chitato sapi panggang', 'chitato sapi']);
    expect(offQueryVariants('Teh Pucuk 350 ml')).toEqual(['teh pucuk 350 ml', 'teh pucuk']);
    expect(offQueryVariants('mie pedas level 5 ukuran jumbo 2 pcs')).toEqual(['mie pedas level 5 ukuran jumbo 2 pcs', 'mie pedas jumbo', 'mie pedas']);
    expect(offQueryVariants('oreo')).toEqual(['oreo']);
    expect(offQueryVariants('  ')).toEqual([]);
  });
});

describe('rankOffProducts', () => {
  it('dedupe per barcode, produk Indonesia & nama paling cocok di atas, maks 30', () => {
    const many = Array.from({ length: 40 }, (_, i): OffProduct => ({ ...SAL_FOREIGN, code: `40000000001${String(i).padStart(2, '0')}` }));
    const items = rankOffProducts(
      [
        { p: SAL_FOREIGN, source: 'search-a-licious' },
        { p: SAL_INDO, source: 'search-a-licious' },
        ...many.map((p) => ({ p, source: 'search-a-licious' as const })),
        { p: { ...LEGACY_DUP_OF_SAL, code: '08990000000017' }, source: 'off-id' },
        { p: LEGACY_INDO, source: 'off-id' },
      ],
      'keripik singkong',
    );
    expect(items.length).toBe(30);
    expect(items.slice(0, 2).map((f) => f.id)).toEqual(['off-8990000000017', 'off-8990000000024']);
    expect(new Set(items.map((f) => f.id)).size).toBe(items.length);
  });
});

describe('searchOffDetailed', () => {
  it('menggabungkan Search-a-licious + OFF Indonesia, dedupe, Indonesia di atas', async () => {
    const m = mockFetch({
      sal: () => json({ hits: [SAL_FOREIGN, SAL_INDO], count: 2, page: 1, page_size: 40 }),
      id: () => json({ count: 2, page: 1, products: [LEGACY_DUP_OF_SAL, LEGACY_INDO] }),
    });
    const r = await searchOffDetailed('Keripik Singkong', undefined, { ...FAST, fetch: m.fetch });
    expect(r.items.map((f) => f.id)).toEqual(['off-8990000000017', 'off-8990000000024', 'off-4000000000018']);
    expect(r.okSources.sort()).toEqual(['off-id', 'search-a-licious']);
    expect(r.failedSources).toEqual([]);
    expect(m.count('world')).toBe(0); // cadangan tidak dipakai bila Search-a-licious berhasil
    const salUrl = m.calls.find((c) => c.route === 'sal')!.url;
    expect(salUrl.searchParams.get('q')).toBe('keripik singkong');
    expect(salUrl.searchParams.get('page_size')).toBe('40');
    expect(m.calls.find((c) => c.route === 'id')!.url.searchParams.get('json')).toBe('1');
  });

  it('satu sumber 503 (diulang 1x) tidak membuat pencarian gagal', async () => {
    const m = mockFetch({ sal: () => json({ hits: [SAL_INDO] }), id: () => json({}, 503) });
    const r = await searchOffDetailed('keripik', undefined, { ...FAST, settleMs: 200, fetch: m.fetch });
    expect(r.items.map((f) => f.id)).toEqual(['off-8990000000017']);
    expect(r.failedSources).toEqual([{ source: 'off-id', reason: 'http', status: 503 }]);
    expect(m.count('id')).toBe(2);
  });

  it('Search-a-licious gagal -> cadangan world dipakai otomatis', async () => {
    const m = mockFetch({ id: () => json({ products: [] }), world: () => json({ products: [SAL_FOREIGN] }) });
    const r = await searchOffDetailed('cassava', undefined, { ...FAST, fetch: m.fetch });
    expect(r.items.map((f) => f.id)).toEqual(['off-4000000000018']);
    expect(m.count('sal')).toBe(2); // gangguan jaringan diulang 1x
    expect(m.count('world')).toBe(1);
    expect(r.failedSources).toEqual([{ source: 'search-a-licious', reason: 'network' }]);
  });

  it('respons Search-a-licious tanpa data gizi dianggap gagal -> world dipakai', async () => {
    const m = mockFetch({
      sal: () => json({ hits: [{ code: '1', product_name: 'X' }] }),
      id: () => json({ products: [] }),
      world: () => json({ products: [SAL_FOREIGN] }),
    });
    const r = await searchOffDetailed('cassava', undefined, { ...FAST, fetch: m.fetch });
    expect(r.items.length).toBe(1);
    expect(r.failedSources).toEqual([{ source: 'search-a-licious', reason: 'bad_response' }]);
  });

  it('timeout per permintaan: sumber lambat dilewati tanpa diulang', async () => {
    const m = mockFetch({ sal: hang, id: () => json({ products: [LEGACY_INDO] }), world: hang });
    const r = await searchOffDetailed('keripik', undefined, { ...FAST, settleMs: 500, fetch: m.fetch });
    expect(r.items.map((f) => f.id)).toEqual(['off-8990000000024']);
    expect(m.count('sal')).toBe(1);
    expect(r.failedSources).toContainEqual({ source: 'search-a-licious', reason: 'timeout' });
  });

  it('ambil yang berhasil duluan: sumber yang masih menggantung dibatalkan setelah masa tunggu', async () => {
    const m = mockFetch({ sal: () => json({ hits: [SAL_INDO] }), id: hang });
    const t = Date.now();
    const r = await searchOffDetailed('keripik', undefined, { ...FAST, timeoutMs: 5000, fetch: m.fetch });
    expect(Date.now() - t).toBeLessThan(1000);
    expect(r.items.length).toBe(1);
    expect(r.failedSources).toEqual([]); // dibatalkan karena sudah cukup, bukan gagal
  });

  it('semua sumber gagal -> OffSearchError berbahasa Indonesia', async () => {
    const m = mockFetch({ sal: () => json({}, 502), id: () => json({}, 503), world: () => json({}, 500) });
    const err = await searchOffDetailed('keripik', undefined, { ...FAST, fetch: m.fetch }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(OffSearchError);
    expect((err as OffSearchError).message).toMatch(/Open Food Facts/);
    expect((err as OffSearchError).failures.map((f) => f.source).sort()).toEqual(['off-id', 'off-world', 'search-a-licious']);
  });

  it('hasil kosong -> coba query dipangkas, lalu 2 kata pertama (maks 3 percobaan)', async () => {
    const m = mockFetch({
      sal: (u) => json({ hits: u.searchParams.get('q') === 'keripik singkong balado' ? [SAL_INDO] : [] }),
      id: () => json({ products: [] }),
    });
    const r = await searchOffDetailed('Keripik Singkong rasa Balado 60g', undefined, { ...FAST, fetch: m.fetch });
    expect(m.queries('sal')).toEqual(['keripik singkong rasa balado 60g', 'keripik singkong balado']);
    expect(r.query).toBe('keripik singkong balado');
    expect(r.items.map((f) => f.id)).toEqual(['off-8990000000017']);

    resetOffState();
    const empty = mockFetch({ sal: () => json({ hits: [] }), id: () => json({ products: [] }) });
    const r2 = await searchOffDetailed('Keripik Singkong rasa Balado 60g', undefined, { ...FAST, fetch: empty.fetch });
    expect(r2.items).toEqual([]);
    expect(empty.count('sal')).toBe(3);
    expect(empty.count('id')).toBe(3);
  });

  it('dibatalkan pemanggil -> AbortError (bukan pesan gagal)', async () => {
    const m = mockFetch({ sal: hang, id: hang, world: hang });
    const ctl = new AbortController();
    const p = searchOffDetailed('keripik', ctl.signal, { ...FAST, timeoutMs: 5000, fetch: m.fetch });
    setTimeout(() => ctl.abort(), 10);
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('cache: query yang sama tidak memanggil jaringan lagi', async () => {
    const m = mockFetch({ sal: () => json({ hits: [SAL_INDO] }), id: () => json({ products: [] }) });
    await searchOffDetailed('Keripik', undefined, { ...FAST, fetch: m.fetch });
    const n = m.calls.length;
    const r = await searchOffDetailed('keripik ', undefined, { ...FAST, fetch: m.fetch });
    expect(r.cached).toBe(true);
    expect(m.calls.length).toBe(n);
  });

  it('429 -> sumber diistirahatkan sementara (tidak dipanggil lagi di pencarian berikutnya)', async () => {
    const m = mockFetch({ sal: () => json({ hits: [SAL_INDO] }), id: () => json({}, 429) });
    const r = await searchOffDetailed('keripik', undefined, { ...FAST, settleMs: 100, fetch: m.fetch });
    expect(r.failedSources).toEqual([{ source: 'off-id', reason: 'rate_limit', status: 429 }]);
    expect(m.count('id')).toBe(2);
    const r2 = await searchOffDetailed('singkong', undefined, { ...FAST, settleMs: 100, fetch: m.fetch });
    expect(m.count('id')).toBe(2);
    expect(r2.failedSources).toEqual([{ source: 'off-id', reason: 'cooldown' }]);
    expect(r2.items.length).toBe(1);
  });

  it('searchOff (signature lama) memakai fetch global', async () => {
    const m = mockFetch({ sal: () => json({ hits: [SAL_INDO] }), id: () => json({ products: [LEGACY_INDO] }) });
    vi.stubGlobal('fetch', (url: string, init: { signal: AbortSignal }) => m.fetch(url, init));
    const items = await searchOff('keripik singkong');
    expect(items.map((f) => f.id)).toEqual(['off-8990000000017', 'off-8990000000024']);
  });
});

describe('lookupBarcode', () => {
  const product = { status: 1, code: '8990000000017', product: SAL_INDO };

  it('world gagal (5xx, diulang 1x) -> coba id.openfoodfacts.org', async () => {
    const m = mockFetch({ world: () => json({}, 503), id: () => json(product) });
    const r = await lookupBarcodeDetailed('8990000000017', undefined, { ...FAST, fetch: m.fetch });
    expect(r).toMatchObject({ status: 'found', source: 'off-id' });
    expect(r.food!.id).toBe('off-8990000000017');
    expect(m.count('world')).toBe(2);
  });

  it('tidak ditemukan (404 / status 0) tidak diulang ke server lain', async () => {
    const m = mockFetch({ world: () => json({ status: 0, status_verbose: 'product not found' }, 404), id: () => json(product) });
    expect(await lookupBarcodeDetailed('8990000000017', undefined, { ...FAST, fetch: m.fetch })).toMatchObject({ food: null, status: 'not_found' });
    expect(m.count('id')).toBe(0);
    const m2 = mockFetch({ world: () => json({ status: 0 }) });
    expect((await lookupBarcodeDetailed('8990000000017', undefined, { ...FAST, fetch: m2.fetch })).status).toBe('not_found');
  });

  it('produk ada tapi gizinya tidak lengkap -> incomplete', async () => {
    const m = mockFetch({ world: () => json({ status: 1, product: { ...SAL_INDO, nutriments: { 'energy-kcal_100g': 500 } } }) });
    expect(await lookupBarcodeDetailed('8990000000017', undefined, { ...FAST, fetch: m.fetch })).toMatchObject({ food: null, status: 'incomplete' });
  });

  it('barcode terlalu pendek -> null tanpa memanggil jaringan; semua server gagal -> OffSearchError', async () => {
    const m = mockFetch({ world: hang, id: () => json({}, 500) });
    vi.stubGlobal('fetch', (url: string, init: { signal: AbortSignal }) => m.fetch(url, init));
    expect(await lookupBarcode('12-34')).toBeNull();
    expect(m.calls.length).toBe(0);
    const err = await lookupBarcodeDetailed('8990000000017', undefined, { ...FAST, fetch: m.fetch }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(OffSearchError);
    expect((err as OffSearchError).failures).toEqual([
      { source: 'off-world', reason: 'timeout' },
      { source: 'off-id', reason: 'http', status: 500 },
    ]);
  });
});
it('offers a marked stale product during outages only, without extending the expiry',async()=>{
 resetOffState();
 const now=vi.spyOn(Date,'now');
 const start=Date.now();
 const m=mockFetch({sal:()=>json({hits:[SAL_INDO]}),id:()=>json({products:[]})});
 const fail=()=>json({},503);
 const down=mockFetch({sal:fail,id:fail,world:fail});
 try {
  await searchOffDetailed('keripik',undefined,{...FAST,fetch:m.fetch});
  now.mockReturnValue(start+12*60_000);
  const result=await searchOffDetailed('keripik',undefined,{...FAST,fetch:down.fetch});
  expect(result).toMatchObject({cached:true,stale:true,okSources:[]});
  expect(result.items).toHaveLength(1);
  now.mockReturnValue(start+25*60*60_000);
  await expect(searchOffDetailed('keripik',undefined,{...FAST,fetch:down.fetch})).rejects.toThrow();
 } finally { now.mockRestore(); resetOffState(); }
});

it('refuses conflicting package and serving units without a density',()=>{
  expect(offToFood({...SAL_INDO,quantity:'250 ml'})).toBeNull();
  expect(offToFood({...SAL_INDO,serving_quantity_unit:'ml'})).toBeNull();
  expect(offToFood({...SAL_INDO,quantity:'',serving_quantity_unit:'ml'})).toBeNull();
});

it('rejects contradictory weights and mixed dimensions and parses pack multiples',()=>{
  expect(offToFood({...SAL_INDO,serving_quantity:60})).toBeNull();
  expect(offToFood({...SAL_INDO,quantity:'250 ml / 200 g',serving_size:''})).toBeNull();
  expect(offToFood({...SAL_INDO,quantity:'5 × 91 g'})).toMatchObject({pk:455,sg:30});
  expect(offToFood({...SAL_INDO,quantity:'250 ml (8.45 fl oz)',serving_size:'30 ml'})).toMatchObject({b:'ml'});
});
