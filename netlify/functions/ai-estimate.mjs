// R1.3: release gate cannot be lifted by configuration or client input.
// The synthetic integration harness is deliberately NOT a Netlify endpoint.
// No reachable (or dormant) live provider adapter or external fetch here.
import { json } from '../lib/http.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Gunakan POST.' });
  return json(503, {
    error: 'AI ditahan sampai verifikasi kuota, privasi dan persetujuan rilis. Catat manual.',
    fallback: 'manual',
  });
};
