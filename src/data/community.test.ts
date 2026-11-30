import { beforeEach, describe, expect, it, vi } from 'vitest';

// Klien Supabase tiruan: mencatat panggilan builder dan mengembalikan hasil yang diatur test.
const h = vi.hoisted(() => {
  const calls: unknown[][] = [];
  const state: { result: { data: unknown; error: unknown }; throws: boolean } = { result: { data: [], error: null }, throws: false };
  const builder: Record<string, unknown> = {};
  for (const m of ['select', 'ilike', 'order', 'limit', 'abortSignal']) {
    builder[m] = (...a: unknown[]) => {
      calls.push([m, ...a]);
      return builder;
    };
  }
  builder.then = (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) =>
    (state.throws ? Promise.reject(new Error('jaringan')) : Promise.resolve(state.result)).then(res, rej);
  const client = { from: (t: string) => { calls.push(['from', t]); return builder; } };
  return { calls, state, client };
});
vi.mock('./supabase', () => ({ supabase: h.client }));

import { communityName, communityWords, escapeLike, rowToFood, searchCommunity } from './community';

const row = (id: string, data: Record<string, unknown>, source = 'ai') => ({ id, source, data });

describe('community: pencarian langsung', () => {
  beforeEach(() => {
    h.calls.length = 0;
    h.state.result = { data: [], error: null };
    h.state.throws = false;
  });

  it('communityWords: >= 2 huruf, unik, maks 4 kata, tanpa simbol', () => {
    expect(communityWords('Mie  Gacoan, level-2!')).toEqual(['mie', 'gacoan', 'level']);
    expect(communityWords('a b')).toEqual([]);
    expect(communityWords('kopi kopi susu gula aren extra')).toEqual(['kopi', 'susu', 'gula', 'aren']);
    expect(communityWords('100%_diskon')).toEqual(['100', 'diskon']);
  });

  it('escapeLike meng-escape \\, % dan _', () => {
    expect(escapeLike('50%_off\\x')).toBe('50\\%\\_off\\\\x');
  });

  it('ilike per kata, urut terbaru, limit; hasil dipetakan ke Food komunitas', async () => {
    h.state.result = {
      data: [
        row('c-web-e-abc', { n: 'Mie Gacoan Level 2', m: 'Mie Gacoan', b: 'porsi', kcal: 520, p: 14.5, c: 68, f: 21, conf: 'AI', sl: '1 porsi' }),
        row('c-rusak', { kcal: 100 }),
      ],
      error: null,
    };
    const ctrl = new AbortController();
    const out = await searchCommunity('mie gacoan', 20, ctrl.signal);
    expect(h.calls).toEqual([
      ['from', 'community_foods'],
      ['select', 'id, source, data'],
      ['ilike', 'name', '%mie%'],
      ['ilike', 'name', '%gacoan%'],
      ['order', 'created_at', { ascending: false }],
      ['limit', 20],
      ['abortSignal', ctrl.signal],
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: 'c-web-e-abc', n: 'Mie Gacoan Level 2', src: 'community', conf: 'AI', rec: 0, a: [], s: [] });
  });

  it('kata kunci kosong, error, atau exception → [] tanpa melempar', async () => {
    expect(await searchCommunity('a')).toEqual([]);
    expect(h.calls).toEqual([]);
    h.state.result = { data: null, error: { message: 'relation "community_foods" does not exist' } };
    expect(await searchCommunity('bakso')).toEqual([]);
    h.state.throws = true;
    expect(await searchCommunity('bakso')).toEqual([]);
  });

  it('rowToFood: conf bawaan dari source bila data.conf kosong', () => {
    expect(rowToFood(row('c-1', { n: 'X', kcal: 1 }, 'off'))?.conf).toBe('A');
    expect(rowToFood(row('c-2', { n: 'X', kcal: 1 }, 'ai'))?.conf).toBe('AI');
    expect(rowToFood(row('c-3', { n: 'X', kcal: 1 }, 'user'))?.conf).toBe('U');
    expect(rowToFood({ id: 5, source: 'ai', data: { n: 'X' } })).toBeNull();
  });

  it("rowToFood: data.conf / penanda peringkat dari baris komunitas tidak dipercaya (AI tetap kena buffer)", () => {
    const forged = rowToFood(row('c-4', { n: 'X', kcal: 100, conf: 'A', core: 1, custom: 1 }, 'ai'))!;
    expect(forged.conf).toBe('AI');
    expect(forged.core).toBeUndefined();
    expect(forged.custom).toBeUndefined();
    expect(rowToFood(row('c-5', { n: 'X', kcal: 100, conf: 'A' }, 'user'))?.conf).toBe('U');
    expect(rowToFood(row('c-6', { n: 'X', kcal: 100, conf: 'B' }, 'off'))?.conf).toBe('B');
  });

  it('communityName menambahkan merek bila belum ada di nama (untuk pencarian kolom name)', () => {
    expect(communityName({ n: 'Mantan', m: 'Kopi Kenangan' })).toBe('Kopi Kenangan Mantan');
    expect(communityName({ n: 'Kopi Kenangan Mantan (Regular)', m: 'Kopi Kenangan' })).toBe('Kopi Kenangan Mantan (Regular)');
    expect(communityName({ n: 'Seblak', m: null })).toBe('Seblak');
    expect(communityName({ n: 'x'.repeat(200), m: null })).toHaveLength(120);
  });
});
