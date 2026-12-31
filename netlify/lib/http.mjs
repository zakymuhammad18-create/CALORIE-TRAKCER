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
  const rawUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;
  let url;
  try {
    if (typeof rawUrl !== 'string' || typeof key !== 'string') return false;
    const u = new URL(rawUrl);
    if (!/^https:\/\/[^.]+\.supabase\.co$/.test(u.origin) || u.pathname !== '/' || u.search || u.hash || u.username || u.password) return false;
    // Candidate-only: prevent any accidental production calls during local builds/previews.
    if (u.hostname === 'ivzqasncpbtyylvesweu.supabase.co') return false;
    if (!(key.startsWith('sb_publishable_') && key.length > 15)) {
      const parts = key.split('.');
      if (parts.length !== 3 || JSON.parse(Buffer.from(parts[1], 'base64url').toString()).role !== 'anon') return false;
    }
    url = u.origin;
  } catch { return false; }
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') || '')?.[1];
  if (!token) return false;
  try {
    const r = await fetch(`${url}/auth/v1/user`, { signal: AbortSignal.timeout(5000), redirect: 'error', cache: 'no-store', headers: { apikey: key, authorization: `Bearer ${token}` } });
    if (!r.ok) return false;
    const data = await r.json();
    return typeof data?.id === 'string' && data.id.length > 0;
  } catch {
    return false;
  }
}
