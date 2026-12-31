-- Draft, isolated tests only. No modifications to journals, catalog, auth or existing policies.
begin;
set local lock_timeout = '2s';
create table public.menu_evidence_v1 (
  identity_key text not null check(length(identity_key) between 3 and 600),
  market text not null check(market ~ '^[A-Z]{2}$'),
  merchant text not null check(length(btrim(merchant)) between 1 and 120),
  item_name text not null check(length(btrim(item_name)) between 1 and 120),
  source_url text not null check(source_url ~ '^https://[^[:space:]]+$' and length(source_url)<=900),
  accessed_on date not null,
  status text not null default 'discovered' check(status in
    ('discovered','normalized','duplicate_suspected','evidence_pending','nutrition_incomplete',
     'estimated','verified','rejected','promoted','deprecated')),
  usage_rights text,
  evidence_id text,
  primary key(market,identity_key,source_url,accessed_on),
  check (status not in ('verified','promoted') or
     (coalesce(length(btrim(evidence_id)),0)>0 and coalesce(length(btrim(usage_rights)),0)>0))
);
alter table public.menu_evidence_v1 enable row level security;
revoke all on public.menu_evidence_v1 from public, anon, authenticated, service_role;
-- Trusted importer may stage records only. No write access to review state.
grant insert(identity_key,market,merchant,item_name,source_url,accessed_on) on public.menu_evidence_v1 to service_role;
create policy import_only on public.menu_evidence_v1 for insert to service_role with check(status='discovered');
create index menu_evidence_queue on public.menu_evidence_v1(status,accessed_on,identity_key);
-- Proposed count contract. Only independently reviewed versions with verified rights
-- and a complete basis may be referenced. No direct browser or importer access.
create table public.food_revision_v1 (
  market text not null, identity_key text not null, source_url text not null, accessed_on date not null,
  canonical_key text not null check(length(btrim(canonical_key)) between 3 and 512),
  revision integer not null check(revision>0),
  kind text not null check(kind in ('official','composition','recipe','estimate')),
  review_state text not null default 'pending' check(review_state in ('pending','approved','deprecated')),
  basis numeric(10,3) check(basis>0 and basis<=100000),
  unit text check(unit in ('g','ml','serving','package')),
  kcal numeric(10,3) check(kcal between 0 and 100000),
  protein_g numeric(10,3) check(protein_g between 0 and 100000),
  carb_g numeric(10,3) check(carb_g between 0 and 100000),
  fat_g numeric(10,3) check(fat_g between 0 and 100000),
  nutrition_evidence text,
  primary key(market,canonical_key,revision),
  foreign key(market,identity_key,source_url,accessed_on) references public.menu_evidence_v1,
  check(review_state<>'approved' or (kind in ('official','composition') and
    num_nonnulls(basis,unit,kcal,protein_g,carb_g,fat_g)=6 and coalesce(length(btrim(nutrition_evidence)),0)>0))
);
alter table public.food_revision_v1 enable row level security;
revoke all on public.food_revision_v1 from public,anon,authenticated,service_role;
create unique index food_revision_live on public.food_revision_v1(market,canonical_key) where review_state='approved';
create view public.reviewed_counts_v1 with (security_invoker=true) as
 select r.market,count(distinct r.canonical_key) verified_count
 from public.food_revision_v1 r join public.menu_evidence_v1 e using(market,identity_key,source_url,accessed_on)
 where r.review_state='approved' and e.status='promoted' group by r.market;
revoke all on public.reviewed_counts_v1 from public,anon,authenticated,service_role;
commit;
