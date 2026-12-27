/**
 * Helper bersama untuk Netlify Functions (bukan function: folder netlify/lib tidak dideploy
 * sebagai endpoint, hanya ikut di-bundle lewat import relatif).
 */

export const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/**
 * Jika Supabase dikonfigurasi, hanya pengguna yang login yang boleh memakai fungsi AI
 * (supaya kuota gratis tidak dipakai orang lain). URL dan publishable key memang publik.
 * Jangan pernah memakai service_role/secret key di sini.
 */
export async function authorized(req, env = process.env) {
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL || 'https://ivzqasncpbtyylvesweu.supabase.co';
  const key =
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_K67DNu9y1WMkZKxxXqaXew_k2a2qV2X';
  if (!url || !key) return false;
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') || '')?.[1];
  if (!token) return false;
  try {
    const r = await fetch(`${url}/auth/v1/user`, { signal: AbortSignal.timeout(5000), headers: { apikey: key, authorization: `Bearer ${token}` } });
    return r.ok;
  } catch {
    return false;
  }
}
