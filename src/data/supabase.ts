import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { validPublicConfig } from './supabase-config';

export const DEFAULT_SUPABASE_URL = 'https://ivzqasncpbtyylvesweu.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_publishable_K67DNu9y1WMkZKxxXqaXew_k2a2qV2X';
// Only the existing HTTPS production origin uses the existing public project key.
const live = typeof window !== 'undefined' && window.location.origin === 'https://calorie-trakcer.netlify.app';
const config = live ? {url:DEFAULT_SUPABASE_URL,key:DEFAULT_SUPABASE_KEY} : validPublicConfig(import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY);
export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.key, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;
