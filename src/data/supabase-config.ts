/** Candidate-only gate. Production remains blocked independent of DEV/PROD build mode. */
export function validPublicConfig(rawUrl: unknown, key: unknown): { url: string; key: string } | null {
  if (typeof rawUrl !== 'string' || typeof key !== 'string') return null;
  try {
    const u = new URL(rawUrl);
    if (!/^https:\/\/[^.]+\.supabase\.co$/.test(u.origin) || u.pathname !== '/' || u.search || u.hash || u.username || u.password) return null;
    if (u.hostname === 'ivzqasncpbtyylvesweu.supabase.co') return null;
    if (key.startsWith('sb_publishable_') && key.length > 15) return { url: u.origin, key };
    // Legacy anon JWTs only. This is a client-side safety check, not JWT verification.
    const segments = key.split('.');
    if (segments.length !== 3) return null;
    const payload = JSON.parse(atob(segments[1]!.replace(/-/g, '+').replace(/_/g, '/')));
    return payload.role === 'anon' ? { url: u.origin, key } : null;
  } catch { return null; }
}
