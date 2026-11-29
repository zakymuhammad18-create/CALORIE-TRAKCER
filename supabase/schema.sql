-- takaran. — skema database Supabase
-- Jalankan sekali di Supabase > SQL Editor pada proyek BARU yang kosong.
-- Semua tabel memakai Row Level Security: setiap akun hanya bisa membaca
-- dan menulis barisnya sendiri (auth.uid() = user_id).

begin;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.food_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  log_date date not null,
  slot text not null check (slot in ('sarapan','snack_pagi','siang','snack_sore','malam')),
  food_id text not null,
  name text not null check (char_length(name) between 1 and 200),
  merchant text,
  amount numeric not null check (amount > 0 and amount <= 10000),
  basis text not null check (basis in ('g','ml','porsi')),
  portion_label text not null default '',
  extras jsonb not null default '{}'::jsonb,
  kcal numeric not null check (kcal >= 0 and kcal <= 20000),
  protein_g numeric not null default 0 check (protein_g >= 0),
  carb_g numeric not null default 0 check (carb_g >= 0),
  fat_g numeric not null default 0 check (fat_g >= 0),
  conf text,
  is_drink boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists food_logs_user_date on public.food_logs (user_id, log_date);

create table if not exists public.water_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  log_date date not null,
  ml integer not null check (ml between 1 and 3000),
  at timestamptz not null default now()
);
create index if not exists water_logs_user_date on public.water_logs (user_id, log_date);

create table if not exists public.weight_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  log_date date not null,
  kg numeric not null check (kg between 20 and 300),
  unique (user_id, log_date)
);

create table if not exists public.custom_foods (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  food_id text not null,
  primary key (user_id, food_id)
);

do $$
declare t text;
begin
  foreach t in array array['profiles','food_logs','water_logs','weight_logs','custom_foods','favorites'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

commit;

-- Database makanan bersama: jalankan juga supabase/002_community_foods.sql
