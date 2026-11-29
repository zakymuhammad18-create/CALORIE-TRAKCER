import type { Food } from '../lib/foods';
import { supabase } from './supabase';

/**
 * Database makanan bersama (Supabase `community_foods`). Hanya aktif di mode akun.
 * Kegagalan (mis. tabel belum dibuat) tidak menghentikan aplikasi.
 */
export type CommunitySource = 'user' | 'off' | 'ai';

const FIELDS: (keyof Food)[] = ['n', 'm', 'cat', 'b', 'kcal', 'p', 'c', 'f', 'conf', 'v', 's', 'd', 'a', 'sg', 'sl', 'pk', 'u'];

function clean(f: Food): Partial<Food> {
  const out: Record<string, unknown> = {};
  for (const k of FIELDS) if (f[k] !== undefined) out[k] = f[k];
  return out as Partial<Food>;
}

export async function listCommunityFoods(limit = 5000): Promise<Food[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('community_foods')
    .select('id, source, data')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data.map((r) => {
    const d = r.data as Partial<Food>;
    return {
      ...d,
      id: r.id as string,
      a: d.a ?? [],
      s: d.s ?? [],
      rec: 0,
      conf: d.conf ?? (r.source === 'ai' ? 'AI' : r.source === 'off' ? 'A' : 'U'),
      src: 'community',
    } as Food;
  });
}

export async function shareFood(f: Food, source: CommunitySource): Promise<void> {
  if (!supabase || f.kcal === null || f.src === 'community') return;
  const id = f.id.startsWith('c-') ? f.id : `c-${f.id}`.slice(0, 80);
  await supabase
    .from('community_foods')
    .upsert({ id, name: f.n.slice(0, 120), source, data: clean({ ...f, rec: 0 }) }, { onConflict: 'id', ignoreDuplicates: true })
    .then(() => undefined, () => undefined);
}
