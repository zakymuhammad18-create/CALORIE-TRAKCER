import { describe, expect, it } from 'vitest';
import { deviceFood, deviceRegions, foodSuggestions } from './device-food';

function scores(i: number, x: number) {
  const a = new Float32Array(1000);
  a[i] = x;
  return a;
}

describe('saran lokal dari MobileNet', () => {
  it('menolak gambar kosong, bentuk rusak, skor tidak valid, dan prediksi lemah', () => {
    for (const s of [new Float32Array(),scores(954,NaN),scores(954,1.1),scores(954,.24)])
      expect(foodSuggestions([s])).toEqual([]);
  });
  it('mengabaikan runner-up ketika peringkat pertama bukan makanan', () => {
    const a = scores(970,.6);
    a[954]=.4;
    expect(foodSuggestions([a])).toEqual([]);
  });
  it('menapis saran tiap wilayah dan menggabungkan duplikat tanpa menjumlahkan porsi', () => {
    const rows = foodSuggestions([scores(954,.32),scores(954,.91),scores(948,.96),scores(950,.54)]);
    expect(rows.map(r=>r.label)).toEqual(['Pisang','Apel']);
    expect(rows[0]?.score).toBeCloseTo(.91);
  });
  it('tidak menampilkan saran sedang tanpa dukungan wilayah kedua', () => {
    expect(foodSuggestions([scores(928,.3),scores(961,.81),scores(924,.61)])).toEqual([]);
    expect(foodSuggestions([scores(950,.34),scores(950,.7)])[0]?.label).toBe('Jeruk');
    expect(foodSuggestions([scores(950,.88),scores(950,.52)])).toEqual([]);
  });
  it('pembatalan sebelum unduhan berlaku pada kedua mode', async () => {
    const c = new AbortController();
    c.abort();
    for (const run of [deviceFood,deviceRegions])
      await expect(run({} as HTMLImageElement,c.signal)).rejects.toMatchObject({name:'AbortError'});
  });
});
