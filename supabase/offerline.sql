-- Offerline tenant data.
-- Run this once in the existing Supabase project:
-- SQL Editor -> New query -> paste -> Run.
-- It does not change the studio contact form or the analytics table.
-- After it succeeds, set SUPABASE_SERVICE_ROLE_KEY in the existing Vercel project.
-- The anon/publishable key must not be able to read these tables.

create extension if not exists pgcrypto;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  currency char(3) not null default 'EUR' check (currency = 'EUR'),
  timezone text not null default 'Europe/Amsterdam',
  locale text not null default 'nl' check (locale in ('nl','en')),
  minimum_cents integer not null default 0 check (minimum_cents between 0 and 100000000),
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role = 'owner'),
  primary key (business_id, user_id)
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  code text not null check (code ~ '^[a-z0-9_]{1,40}$'),
  name text not null check (char_length(name) between 1 and 160),
  unit text not null check (unit in ('job','hour','item')),
  price_cents integer not null check (price_cents between 0 and 100000000),
  max_qty integer not null default 1 check (max_qty between 1 and 1000),
  active boolean not null default true,
  unique (business_id, code)
);

create table if not exists public.modifiers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  code text not null check (code ~ '^[a-z0-9_]{1,40}$'),
  name text not null check (char_length(name) between 1 and 160),
  kind text not null check (kind in ('fixed','percent')),
  amount integer not null check (amount between 0 and 100000000),
  applies_to text not null default '*',
  active boolean not null default true,
  unique (business_id, code)
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  source text not null default 'paste' check (source = 'paste'),
  raw_text text not null check (char_length(raw_text) between 1 and 8000),
  status text not null default 'received' check (status in ('received','extracted','extraction_failed')),
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 80),
  created_at timestamptz not null default now(),
  unique (business_id, idempotency_key)
);

create table if not exists public.extractions (
  enquiry_id uuid primary key references public.enquiries(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  model text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  enquiry_id uuid not null unique references public.enquiries(id) on delete cascade,
  status text not null default 'pending_approval' check (status in ('pending_approval','approved','held','accepted')),
  version integer not null default 1 check (version > 0),
  total_cents integer check (total_cents is null or total_cents >= 0),
  snapshot jsonb not null,
  token_hash text unique,
  expires_at timestamptz,
  decided_at timestamptz,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  business_id uuid not null,
  actor uuid,
  action text not null,
  entity_id uuid not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists enquiries_business_created_idx on public.enquiries (business_id, created_at desc);
create index if not exists offers_business_created_idx on public.offers (business_id, created_at desc);

create or replace function public.is_member(bid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where business_id = bid and user_id = auth.uid()
  );
$$;

revoke all on function public.is_member(uuid) from public;
revoke all on function public.is_member(uuid) from anon;
grant execute on function public.is_member(uuid) to authenticated;

alter table public.businesses enable row level security;
alter table public.memberships enable row level security;
alter table public.services enable row level security;
alter table public.modifiers enable row level security;
alter table public.enquiries enable row level security;
alter table public.extractions enable row level security;
alter table public.offers enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists offerline_business_select on public.businesses;
create policy offerline_business_select on public.businesses
  for select to authenticated using (public.is_member(id) or owner_id = auth.uid());

drop policy if exists offerline_membership_select on public.memberships;
create policy offerline_membership_select on public.memberships
  for select to authenticated using (user_id = auth.uid());

drop policy if exists offerline_services_select on public.services;
create policy offerline_services_select on public.services
  for select to authenticated using (public.is_member(business_id));

drop policy if exists offerline_modifiers_select on public.modifiers;
create policy offerline_modifiers_select on public.modifiers
  for select to authenticated using (public.is_member(business_id));

drop policy if exists offerline_enquiries_select on public.enquiries;
create policy offerline_enquiries_select on public.enquiries
  for select to authenticated using (public.is_member(business_id));

drop policy if exists offerline_extractions_select on public.extractions;
create policy offerline_extractions_select on public.extractions
  for select to authenticated using (public.is_member(business_id));

drop policy if exists offerline_offers_select on public.offers;
create policy offerline_offers_select on public.offers
  for select to authenticated using (public.is_member(business_id));

drop policy if exists offerline_audit_select on public.audit_log;
create policy offerline_audit_select on public.audit_log
  for select to authenticated using (public.is_member(business_id));

revoke all on public.businesses, public.memberships, public.services, public.modifiers,
  public.enquiries, public.extractions, public.offers, public.audit_log from anon;
grant select on public.businesses, public.memberships, public.services, public.modifiers,
  public.enquiries, public.extractions, public.offers, public.audit_log to authenticated;

notify pgrst, 'reload schema';
