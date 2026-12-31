import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { validPublicConfig } from './supabase-config';

// No production defaults. A local candidate never connects to the known production project
// in dev, and preview/build must use only a separately authorized isolated project.
const config = validPublicConfig(import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY);
export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;
