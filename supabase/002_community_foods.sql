-- takaran. — database makanan bersama (jalankan di SQL Editor; aman dijalankan ulang).
-- Makanan baru yang dibuat pengguna, hasil Open Food Facts, dan hasil AI disimpan di sini
-- supaya semua pengguna yang login bisa mencarinya. Setiap orang hanya bisa menambah atau
-- menghapus baris miliknya sendiri; tidak ada data pribadi (catatan makan) di tabel ini.

begin;

create table if not exists public.community_foods (
  id text primary key check (char_length(id) between 3 and 80),
  name text not null check (char_length(name) between 2 and 120),
  source text not null check (source in ('user','off','ai')),
  data jsonb not null check (pg_column_size(data) < 4000),
  created_by uuid not null references auth.users(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  constraint community_kcal_ok check (
    (data->>'kcal') is not null and (data->>'kcal')::numeric between 0 and 5000
    and coalesce((data->>'p')::numeric, 0) between 0 and 500
    and coalesce((data->>'c')::numeric, 0) between 0 and 1000
    and coalesce((data->>'f')::numeric, 0) between 0 and 500
  )
);
create index if not exists community_foods_created on public.community_foods (created_at desc);

alter table public.community_foods enable row level security;
drop policy if exists community_read on public.community_foods;
drop policy if exists community_insert on public.community_foods;
drop policy if exists community_delete on public.community_foods;
create policy community_read on public.community_foods for select to authenticated using (true);
create policy community_insert on public.community_foods for insert to authenticated with check (created_by = auth.uid());
create policy community_delete on public.community_foods for delete to authenticated using (created_by = auth.uid());
revoke all on public.community_foods from anon;
grant select, insert, delete on public.community_foods to authenticated;

commit;
