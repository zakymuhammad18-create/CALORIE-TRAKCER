-- takaran. — percepat pencarian langsung di community_foods (searchCommunity() di src/data/community.ts).
-- OPSIONAL: tanpa file ini pencarian tetap jalan (sequential scan), hanya lebih lambat saat tabel sudah besar.
-- Jalankan di SQL Editor Supabase proyek takaran (bukan NOURISH); aman dijalankan ulang.
-- Tidak mengubah kolom, constraint, maupun RLS — hanya menambah ekstensi pg_trgm + satu indeks.

begin;

create extension if not exists pg_trgm with schema extensions;

-- Indeks trigram untuk ILIKE '%kata%' pada kolom name. Operator class dirujuk lewat schema tempat
-- pg_trgm terpasang (di Supabase biasanya "extensions", di proyek lama bisa "public").
do $$
declare
  trgm_schema text;
begin
  select n.nspname into trgm_schema
  from pg_extension e join pg_namespace n on n.oid = e.extnamespace
  where e.extname = 'pg_trgm';
  execute format(
    'create index if not exists community_foods_name_trgm on public.community_foods using gin (name %I.gin_trgm_ops)',
    trgm_schema
  );
end $$;

commit;
