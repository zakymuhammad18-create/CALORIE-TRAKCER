import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nutrientsFor } from './foods';
import {
  clearWebSearchCache,
  isShareableWebFood,
  isWebFood,
  searchWeb,
  shortHash,
  webFoodId,
  webItemToFood,
  type WebItem,
} from './websearch';

// Mode lokal (tanpa Supabase) supaya tidak butuh sesi login.
vi.mock('../data/supabase', () => ({ supabase: null }));

const it0 = (over: Partial<WebItem> = {}): WebItem => ({
  name: 'Mie Gacoan Level 2',
  brand: 'Mie Gacoan',
  portion_label: '1 porsi',
  portion_grams: 250,
  unit: 'g',
  kcal: 520,
  p: 14.5,
  c: 68,
  f: 21,
  source: 'estimate',
  source_url: null,
  confidence: 'sedang',
  note: 'Asumsi mie matang 200 g, minyak 10 g.',
  ...over,
});

describe('webItemToFood', () => {
  it('konversi dasar: per 1 porsi, label porsi + gram, merchant, Hasil web', () => {
    const f = webItemToFood(it0(), '  mie gacoan  ')!;
    expect(f).toMatchObject({
      n: 'Mie Gacoan Level 2',
      m: 'Mie Gacoan',
      cat: 'Hasil web',
      b: 'porsi',
      kcal: 520,
      p: 14.5,
      c: 68,
      f: 21,
      conf: 'AI',
      v: 'merchant',
      s: ['utama'],
      d: 0,
      a: ['mie gacoan'],
      rec: 0,
      sg: 250,
      sl: '1 porsi (±250 g)',
      se: 1,
    });
    expect(f.ref).toMatch(/^Estimasi AI \(dekomposisi\); keyakinan sedang\. Asumsi/);
    expect(f.ref!.length).toBeLessThanOrEqual(160);
  });

  it("conf 'A' hanya bila official DAN ada source_url", () => {
    const official = webItemToFood(it0({ source: 'official', source_url: 'https://www.kfc.co.id/menu', source_name: 'kfc.co.id', confidence: 'tinggi' }), 'kfc')!;
    expect(official.conf).toBe('A');
    expect(official.ref).toMatch(/^Resmi: kfc\.co\.id/);
    expect(official.se).toBeUndefined();
    expect(webItemToFood(it0({ source: 'official', source_url: null }), 'x')!.conf).toBe('AI');
    expect(webItemToFood(it0({ source: 'official', source_url: 'javascript:alert(1)' }), 'x')!.conf).toBe('AI');
    const est = webItemToFood(it0({ source: 'estimate', source_url: 'https://www.fatsecret.co.id/x' }), 'x')!;
    expect(est.conf).toBe('AI');
    expect(est.ref).toMatch(/^Estimasi AI dari fatsecret\.co\.id/);
  });

  it('hasil AI otomatis dapat buffer, hasil resmi tidak', () => {
    const ai = webItemToFood(it0(), 'x')!;
    expect(nutrientsFor(ai, 1)!.kcal).toBeGreaterThan(520);
    const a = webItemToFood(it0({ source: 'official', source_url: 'https://kfc.co.id' }), 'x')!;
    expect(nutrientsFor(a, 1)!.kcal).toBe(520);
  });

  it('id stabil dari merek|nama ternormalisasi, beda untuk hasil grounded', () => {
    const a = webItemToFood(it0(), 'q1')!;
    const b = webItemToFood(it0({ name: '  mie GACOAN level-2 ', kcal: 600, p: 20, c: 80, f: 22 }), 'q2')!;
    expect(a.id).toBe(b.id);
    expect(a.id).toMatch(/^web-e-[0-9a-z]+$/);
    expect(a.id).toBe(webFoodId('Mie Gacoan', 'Mie Gacoan Level 2', false));
    const g = webItemToFood(it0({ grounded: true }), 'q')!;
    expect(g.id).toMatch(/^web-g-/);
    expect(g.id).not.toBe(a.id);
    expect(webItemToFood(it0({ brand: null }), 'q')!.id).not.toBe(a.id);
    expect(shortHash('abc')).toBe(shortHash('abc'));
    expect(shortHash('abc')).not.toBe(shortHash('abd'));
  });

  it('hanya estimasi non-grounded yang boleh dibagikan ke community_foods', () => {
    expect(isShareableWebFood(webItemToFood(it0(), 'q')!)).toBe(true);
    expect(isShareableWebFood(webItemToFood(it0({ grounded: true }), 'q')!)).toBe(false);
    expect(isWebFood({ id: 'web-g-abc' })).toBe(true);
    expect(isWebFood({ id: 'off-123' })).toBe(false);
  });

  it('tolak data rusak', () => {
    expect(webItemToFood(it0({ kcal: Number.NaN }), 'q')).toBeNull();
    expect(webItemToFood(it0({ kcal: 0, p: 0, c: 0, f: 0 }), 'q')).toBeNull();
    expect(webItemToFood(it0({ kcal: 3001 }), 'q')).toBeNull();
    expect(webItemToFood(it0({ p: -1 }), 'q')).toBeNull();
    expect(webItemToFood(it0({ f: null as unknown as number }), 'q')).toBeNull();
    expect(webItemToFood(it0({ c: '68' as unknown as number }), 'q')).toBeNull();
    expect(webItemToFood(it0({ name: ' ' }), 'q')).toBeNull();
    expect(webItemToFood(null as unknown as WebItem, 'q')).toBeNull();
  });

  it('minuman → d = 1, slot snack (unit ml atau nama minuman)', () => {
    const ml = webItemToFood(it0({ name: 'Kopi Kenangan Mantan (Regular)', brand: 'Kopi Kenangan', unit: 'ml', portion_grams: 350, portion_label: '1 cup', kcal: 230, p: 4, c: 36, f: 8 }), 'q')!;
    expect(ml).toMatchObject({ d: 1, s: ['snack'], sl: '1 cup (±350 ml)' });
    expect(webItemToFood(it0({ name: 'Es Kopi Susu Gula Aren', unit: 'g' }), 'q')!.d).toBe(1);
    expect(webItemToFood(it0({ name: 'Es Krim Cokelat', unit: 'g', kcal: 200, p: 3, c: 25, f: 10 }), 'q')!.d).toBe(0);
    expect(webItemToFood(it0({ name: 'Roti Susu', unit: 'g' }), 'q')!.d).toBe(0);
  });

  it('makanan ringan → snack; makanan umum tanpa merek → umum; label bergram tidak diduplikasi', () => {
    const f = webItemToFood(it0({ name: 'Seblak Jeletot', brand: null, kcal: 250, p: 8, c: 30, f: 11, portion_label: '1 mangkuk (±300 g)', portion_grams: 300 }), 'q')!;
    expect(f).toMatchObject({ v: 'umum', m: null, s: ['snack'], sl: '1 mangkuk (±300 g)' });
    const noGram = webItemToFood(it0({ portion_grams: null }), 'q')!;
    expect(noGram.sg).toBeUndefined();
    expect(noGram.sl).toBe('1 porsi');
  });
});

// ---------- searchWeb dengan fetch & localStorage tiruan ----------

class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}

const okResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('searchWeb', () => {
  let storage: MemStorage;
  beforeEach(() => {
    storage = new MemStorage();
    vi.stubGlobal('localStorage', storage);
    clearWebSearchCache();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('kata kunci < 2 huruf tidak memanggil server', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    expect(await searchWeb(' a ')).toMatchObject({ items: [], grounded: false });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('hasil estimasi di-cache (localStorage) → ketik ulang tidak memakai kuota', async () => {
    const fetch = vi.fn(async () => okResponse({ items: [it0()], grounded: false, query: 'mie gacoan' }));
    vi.stubGlobal('fetch', fetch);
    const r1 = await searchWeb('Mie Gacoan');
    expect(r1).toMatchObject({ grounded: false, cached: false });
    expect(r1.items).toHaveLength(1);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/.netlify/functions/food-search');
    expect(JSON.parse(init.body as string)).toEqual({ q: 'Mie Gacoan' });
    const r2 = await searchWeb('  mie   gacoan ');
    expect(r2.cached).toBe(true);
    expect(r2.items[0]!.id).toBe(r1.items[0]!.id);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(storage.getItem('takaran.websearch.v1')).toContain('Mie Gacoan Level 2');
  });

  it('hasil grounded hanya di-cache di memori (bukan localStorage), Search Suggestions diteruskan', async () => {
    const fetch = vi.fn(async () =>
      okResponse({
        items: [{ ...it0({ source: 'official', source_url: 'https://kfc.co.id/x', source_name: 'kfc.co.id' }), grounded: true }],
        grounded: true,
        sources: [{ uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/A', title: 'kfc.co.id', domain: 'kfc.co.id' }],
        search_entry: '<div>chip</div>',
      }),
    );
    vi.stubGlobal('fetch', fetch);
    const r = await searchWeb('kfc');
    expect(r).toMatchObject({ grounded: true, searchEntryHtml: '<div>chip</div>' });
    expect(r.items[0]).toMatchObject({ conf: 'A' });
    expect(r.items[0]!.id).toMatch(/^web-g-/);
    expect(r.sources).toHaveLength(1);
    expect(storage.getItem('takaran.websearch.v1')).toBeNull();
    expect((await searchWeb('KFC')).cached).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('dua pencarian sama sekaligus → satu panggilan server', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const fetch = vi.fn(async () => { await gate; return okResponse({ items: [it0()], grounded: false }); });
    vi.stubGlobal('fetch', fetch);
    const a = searchWeb('seblak jeletot');
    const b = searchWeb('Seblak Jeletot');
    release();
    const [ra, rb] = await Promise.all([a, b]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(ra.items[0]!.id).toBe(rb.items[0]!.id);
  });

  it('dibatalkan → AbortError, tapi hasil server tetap masuk cache', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const fetch = vi.fn(async () => { await gate; return okResponse({ items: [it0()], grounded: false }); });
    vi.stubGlobal('fetch', fetch);
    const ctrl = new AbortController();
    const p = searchWeb('richeese fire wings', ctrl.signal);
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
    release();
    await new Promise((r) => setTimeout(r, 0));
    const again = await searchWeb('richeese fire wings');
    expect(again.cached).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('pesan error ramah: 404 (bukan Netlify), error server, jaringan', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Not found', { status: 404 })));
    await expect(searchWeb('nasi padang')).rejects.toThrow(/hanya berjalan di situs Netlify/);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html></html>', { status: 200 })));
    await expect(searchWeb('nasi padang')).rejects.toThrow(/hanya berjalan di situs Netlify/);
    vi.stubGlobal('fetch', vi.fn(async () => okResponse({ error: 'Kuota AI gratis sedang habis.' }, 429)));
    await expect(searchWeb('nasi padang')).rejects.toThrow('Kuota AI gratis sedang habis.');
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(searchWeb('nasi padang')).rejects.toThrow(/koneksi internet/);
  });

  it('cache rusak / localStorage diblokir tidak membuat error', async () => {
    storage.setItem('takaran.websearch.v1', '{rusak');
    vi.stubGlobal('fetch', vi.fn(async () => okResponse({ items: [it0()], grounded: false })));
    expect((await searchWeb('bakso')).items).toHaveLength(1);
    vi.stubGlobal('localStorage', { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } });
    clearWebSearchCache();
    expect((await searchWeb('bakso urat')).items).toHaveLength(1);
  });
});
