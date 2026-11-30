import { describe, expect, it, vi } from 'vitest';
import { type Food, FUZZY_MIN_RESULTS } from './foods';
import {
  autoPlan, correctedQuery, foodKey, isAbortError, isLoginError, manualPlan, mergeOnline, onlineSourceTag, queryLetters,
  rememberOnlineFood,
} from './online';

const food = (id: string, n: string, m: string | null = null, over: Partial<Food> = {}): Food => ({
  id, n, m, cat: 'Uji', b: 'porsi', kcal: 300, p: 10, c: 40, f: 10, conf: 'A', v: 'umum', s: ['utama'], d: 0, a: [], rec: 0, sl: '1 porsi',
  ...over,
});

describe('autoPlan: kapan pencarian online otomatis jalan', () => {
  const base = { view: 'cari', q: 'zzqx burger', exact: 0, canShare: true };

  it('hasil lokal sedikit + query cukup panjang → semua sumber', () => {
    expect(autoPlan(base)).toEqual({ community: true, off: true, web: true });
  });

  it(`tidak jalan bila hasil persis >= FUZZY_MIN_RESULTS (${FUZZY_MIN_RESULTS})`, () => {
    expect(autoPlan({ ...base, exact: FUZZY_MIN_RESULTS })).toEqual({ community: false, off: false, web: false });
    expect(autoPlan({ ...base, exact: FUZZY_MIN_RESULTS - 1 }).off).toBe(true);
  });

  it('tidak jalan di tab selain "cari" atau query < 3 huruf', () => {
    expect(autoPlan({ ...base, view: 'terakhir' }).off).toBe(false);
    expect(autoPlan({ ...base, q: ' ab ' }).off).toBe(false);
    expect(autoPlan({ ...base, q: 'abc' }).off).toBe(true);
  });

  it('web baru otomatis bila >= 4 huruf/angka (hemat kuota)', () => {
    expect(autoPlan({ ...base, q: 'abc' })).toEqual({ community: true, off: true, web: false });
    expect(autoPlan({ ...base, q: 'a b c' }).web).toBe(false); // 3 huruf + spasi
    expect(autoPlan({ ...base, q: 'abcd' }).web).toBe(true);
  });

  it('web tidak otomatis bila koreksi ejaan sudah memberi cukup hasil (hemat kuota); komunitas & OFF tetap', () => {
    expect(autoPlan({ ...base, q: 'nasi gorng', exact: 0, corrected: 40 })).toEqual({ community: true, off: true, web: false });
    expect(autoPlan({ ...base, q: 'nasi gorng', exact: 2, corrected: 5 }).web).toBe(true);
    expect(autoPlan({ ...base, q: 'nasi gorng', exact: 3, corrected: 5 }).web).toBe(false);
  });

  it('mode lokal: komunitas & web dilewati, OFF tetap', () => {
    expect(autoPlan({ ...base, canShare: false })).toEqual({ community: false, off: true, web: false });
  });
});

describe('manualPlan: tombol "Cari online"', () => {
  it('jalan untuk q >= 2 huruf, bahkan saat hasil lokal banyak', () => {
    expect(manualPlan('es', true)).toEqual({ community: true, off: true, web: true });
    expect(manualPlan('e', true).off).toBe(false);
    expect(manualPlan('  ', true).off).toBe(false);
    expect(manualPlan('!!', true).off).toBe(false);
  });
  it('mode lokal: hanya OFF', () => {
    expect(manualPlan('nasi', false)).toEqual({ community: false, off: true, web: false });
  });
});

describe('queryLetters', () => {
  it('hanya huruf/angka yang dihitung', () => {
    expect(queryLetters('  K-F-C! ')).toBe(3);
    expect(queryLetters('nasi goreng')).toBe(10);
  });
});

describe('foodKey', () => {
  it('normalisasi huruf, aksen, tanda baca', () => {
    expect(foodKey({ n: 'Café Latte (Iced)', m: 'Kopi X' })).toBe(foodKey({ n: 'cafe latte iced', m: 'KOPI X' }));
  });
  it('merek di awal/akhir nama dibuang dari nama', () => {
    expect(foodKey({ n: 'KFC Original Recipe', m: 'KFC' })).toBe(foodKey({ n: 'Original Recipe', m: 'KFC' }));
    expect(foodKey({ n: 'Original Recipe KFC', m: 'KFC' })).toBe(foodKey({ n: 'Original Recipe', m: 'KFC' }));
    expect(foodKey({ n: 'KFC', m: 'KFC' })).toBe('kfc|kfc');
  });
  it('merek berbeda = item berbeda', () => {
    expect(foodKey({ n: 'Ayam Geprek', m: 'A' })).not.toBe(foodKey({ n: 'Ayam Geprek', m: 'B' }));
    expect(foodKey({ n: 'Ayam Geprek', m: null })).not.toBe(foodKey({ n: 'Ayam Geprek', m: 'B' }));
  });
});

describe('mergeOnline: dedupe terhadap hasil lokal dan antar sumber', () => {
  it('buang item yang sudah ada di hasil lokal (id sama, salinan komunitas, atau nama+merek sama)', () => {
    const local = [food('x1', 'Nasi Goreng Spesial', 'Warung A'), food('off-123', 'Keripik', 'M'), food('c-web-e-abc', 'Seblak', null)];
    const r = mergeOnline(local, {
      community: [food('c-x1', 'Nasi goreng spesial', 'Warung A'), food('c-u-9', 'Es Kopi Baru', 'Kedai B')],
      off: [food('off-123', 'Keripik', 'M'), food('off-456', 'Keripik Pedas', 'M')],
      web: [food('web-e-abc', 'Seblak Ceker', null), food('web-e-zzz', 'nasi goreng spesial!', 'warung a', { conf: 'AI' })],
    });
    expect(r.items.community.map((f) => f.id)).toEqual(['c-u-9']);
    expect(r.items.off.map((f) => f.id)).toEqual(['off-456']);
    expect(r.items.web.map((f) => f.id)).toEqual([]);
    expect(r.hidden).toEqual({ community: 1, off: 1, web: 2 });
  });

  it('item lokal tanpa data gizi tidak menyembunyikan hasil online yang punya angka', () => {
    const local = [food('x2', 'Mie Gacoan Level 2', 'Mie Gacoan', { kcal: null, conf: null })];
    const r = mergeOnline(local, { web: [food('web-g-1', 'Mie Gacoan Level 2', 'Mie Gacoan', { conf: 'A' })] });
    expect(r.items.web).toHaveLength(1);
  });

  it('antar sumber: keyakinan lebih baik menang; bila sama, urutan komunitas → OFF → web', () => {
    const r = mergeOnline([], {
      community: [food('c-web-e-1', 'Burger Keju', 'Brand Z', { conf: 'AI' }), food('c-u-2', 'Roti Bakar', null, { conf: 'U' })],
      off: [],
      web: [food('web-g-1', 'Brand Z Burger Keju', 'Brand Z', { conf: 'A' }), food('web-e-2', 'Roti bakar', null, { conf: 'U' })],
    });
    expect(r.items.community.map((f) => f.id)).toEqual(['c-u-2']);
    expect(r.items.web.map((f) => f.id)).toEqual(['web-g-1']);
    expect(r.hidden).toEqual({ community: 1, off: 0, web: 1 });
  });

  it('duplikat di dalam satu sumber: yang pertama menang, urutan dipertahankan', () => {
    const r = mergeOnline([], { off: [food('off-1', 'A', 'M'), food('off-2', 'B', 'M'), food('off-3', 'a', 'm')] });
    expect(r.items.off.map((f) => f.id)).toEqual(['off-1', 'off-2']);
    expect(r.hidden.off).toBe(1);
  });

  it('sumber yang belum ada hasilnya → daftar kosong', () => {
    const r = mergeOnline([], {});
    expect(r.items).toEqual({ community: [], off: [], web: [] });
  });
});

describe('onlineSourceTag', () => {
  it('web resmi: domain dari ref', () => {
    const f = food('web-g-1', 'Original Recipe', 'KFC', { conf: 'A', ref: 'Resmi: kfc.co.id; keyakinan tinggi. Per 1 potong.' });
    expect(onlineSourceTag(f, 'web')).toEqual({ text: 'Resmi · kfc.co.id', official: true });
  });
  it('web estimasi: "Estimasi AI" (+ rujukan bila ada)', () => {
    expect(onlineSourceTag(food('web-e-1', 'X', null, { conf: 'AI', ref: 'Estimasi AI (dekomposisi); keyakinan sedang' }), 'web'))
      .toEqual({ text: 'Estimasi AI · hitung per bahan', official: false });
    expect(onlineSourceTag(food('web-e-3', 'X', null, { conf: 'AI' }), 'web')).toEqual({ text: 'Estimasi AI', official: false });
    expect(onlineSourceTag(food('web-g-2', 'X', null, { conf: 'AI', ref: 'Estimasi AI dari gofood.co.id; keyakinan rendah' }), 'web').text)
      .toBe('Estimasi AI · rujukan gofood.co.id');
  });
  it('OFF = label kemasan', () => {
    expect(onlineSourceTag(food('off-1', 'X'), 'off')).toEqual({ text: 'Label kemasan · Open Food Facts', official: true });
  });
  it('komunitas: asal dari id', () => {
    expect(onlineSourceTag(food('c-off-1', 'X'), 'community').text).toBe('Komunitas · label kemasan');
    expect(onlineSourceTag(food('c-web-e-1', 'X', null, { conf: 'AI' }), 'community').text).toBe('Komunitas · estimasi web');
    expect(onlineSourceTag(food('c-ai-1', 'X', null, { conf: 'AI' }), 'community').text).toBe('Komunitas · estimasi AI');
    expect(onlineSourceTag(food('c-u-1', 'X', null, { conf: 'U' }), 'community').text).toBe('Komunitas · buatan pengguna');
    expect(onlineSourceTag(food('c-zzz', 'X', null, { conf: 'U' }), 'community').text).toBe('Komunitas');
  });
});

describe('correctedQuery', () => {
  it('ganti kata yang dikoreksi', () => {
    expect(correctedQuery('Nasi Gorng', [{ from: 'gorng', to: 'goreng' }])).toBe('nasi goreng');
    expect(correctedQuery('nasigoreng', [{ from: 'nasigoreng', to: 'nasi goreng' }])).toBe('nasi goreng');
  });
  it('koreksi pertama per kata yang dipakai', () => {
    expect(correctedQuery('kopi suzu', [{ from: 'suzu', to: 'susu' }, { from: 'suzu', to: 'suzuki' }])).toBe('kopi susu');
  });
  it('tidak ada koreksi / tidak berubah → string kosong', () => {
    expect(correctedQuery('nasi goreng', [])).toBe('');
    expect(correctedQuery('nasi goreng', [{ from: 'xyz', to: 'abc' }])).toBe('');
  });
});

describe('isAbortError / isLoginError', () => {
  it('AbortError dikenali (DOMException maupun Error biasa)', () => {
    expect(isAbortError(new DOMException('batal', 'AbortError'))).toBe(true);
    expect(isAbortError(Object.assign(new Error('x'), { name: 'AbortError' }))).toBe(true);
    expect(isAbortError(new Error('Gagal'))).toBe(false);
    expect(isAbortError(null)).toBe(false);
  });
  it('pesan 401 dari klien & server dikenali sebagai "perlu masuk"', () => {
    expect(isLoginError(new Error('Pencarian web butuh akun: silakan masuk dulu.'))).toBe(true);
    expect(isLoginError(new Error('Silakan masuk dulu untuk mencari menu di internet.'))).toBe(true);
    expect(isLoginError(new Error('Kuota AI gratis sedang habis. Coba lagi beberapa menit lagi.'))).toBe(false);
    expect(isLoginError(new Error('Tidak bisa menghubungi server. Periksa koneksi internet.'))).toBe(false);
  });
});

describe('rememberOnlineFood: simpan & bagikan item online yang dipilih', () => {
  const deps = (known: string[] = [], save: () => Promise<void> = async () => undefined) => {
    const saved: Food[] = [];
    const shared: [Food, string][] = [];
    return {
      saved,
      shared,
      d: {
        isKnown: (id: string) => known.includes(id),
        saveCustomFood: vi.fn(async (f: Food) => { await save(); saved.push(f); }),
        shareFood: (f: Food, s: 'off' | 'ai') => { shared.push([f, s]); },
      },
    };
  };

  it("OFF → disimpan + dibagikan 'off'; estimasi web (web-e-) → 'ai' dengan kategori pengguna", async () => {
    const off = deps();
    expect(await rememberOnlineFood(food('off-8990000000017', 'Keripik'), off.d)).toBe('saved');
    expect(off.saved[0]).toMatchObject({ id: 'off-8990000000017', custom: 1 });
    expect(off.shared.map(([f, s]) => [f.id, s])).toEqual([['off-8990000000017', 'off']]);

    const web = deps();
    expect(await rememberOnlineFood(food('web-e-abc', 'Seblak', null, { conf: 'AI' }), web.d)).toBe('saved');
    expect(web.saved[0]).toMatchObject({ id: 'web-e-abc', cat: 'Dari pengguna (web)', custom: 1, conf: 'AI' });
    expect(web.shared.map(([f, s]) => [f.id, s, f.cat])).toEqual([['web-e-abc', 'ai', 'Dari pengguna (web)']]);
  });

  it('hasil grounded (web-g-), item database, dan item yang sudah dikenal tidak disimpan/dibagikan', async () => {
    for (const [f, known] of [
      [food('web-g-abc', 'Mie Gacoan', 'Mie Gacoan'), []],
      [food('db-123', 'Nasi goreng'), []],
      [food('off-1', 'Teh'), ['off-1']],
      // salinan komunitas sudah ada → id milik pengguna lain (custom_foods.id kunci global) → jangan upsert
      [food('web-e-xyz', 'Seblak'), ['c-web-e-xyz']],
    ] as [Food, string[]][]) {
      const x = deps(known);
      expect(await rememberOnlineFood(f, x.d), f.id).toBe('skipped');
      expect(x.d.saveCustomFood).not.toHaveBeenCalled();
      expect(x.shared).toEqual([]);
    }
  });

  it('gagal menyimpan salinan (mis. ditolak RLS) tidak melempar → pencatatan makan tetap jalan', async () => {
    const x = deps([], async () => { throw new Error('new row violates row-level security policy'); });
    await expect(rememberOnlineFood(food('off-2', 'Biskuit'), x.d)).resolves.toBe('failed');
    expect(x.shared).toEqual([]);
  });
});
