import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Proyek Supabase "takaran". URL dan publishable key memang publik (aman di browser; akses data
// dibatasi Row Level Security). Variabel lingkungan VITE_SUPABASE_* tetap bisa menimpanya.
export const DEFAULT_SUPABASE_URL = 'https://ivzqasncpbtyylvesweu.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_publishable_K67DNu9y1WMkZKxxXqaXew_k2a2qV2X';
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_SUPABASE_URL;
// Publishable key (proyek baru) atau anon key (proyek lama). Jangan pernah memakai service_role/secret key di sini.
const key = ((import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined) || DEFAULT_SUPABASE_KEY;

/** null = Supabase belum dikonfigurasi; aplikasi berjalan dalam mode lokal. */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
