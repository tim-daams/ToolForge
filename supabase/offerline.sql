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
  created_at timestamptz not null default now(),
  legal_name text,
  address_line1 text,
  postal_code text,
  city text,
  country text not null default 'Netherlands',
  email text,
  phone text,
  website text,
  vat_number text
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
  status text not null default 'received' check (status in ('received','extracting','extracted','extraction_failed')),
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 80),
  created_at timestamptz not null default now(),
  claimed_at timestamptz not null default now(),
  customer_name text,
  customer_email text,
  customer_phone text,
  customer_address text,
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

create index if not exists businesses_owner_id_idx on public.businesses (owner_id);
create index if not exists memberships_user_id_idx on public.memberships (user_id);
create index if not exists extractions_business_id_idx on public.extractions (business_id);
create index if not exists enquiries_business_created_idx on public.enquiries (business_id, created_at desc);
create index if not exists offers_business_created_idx on public.offers (business_id, created_at desc);

alter table public.enquiries add column if not exists claimed_at timestamptz;
update public.enquiries set claimed_at = created_at where claimed_at is null;
alter table public.enquiries alter column claimed_at set default now();
alter table public.enquiries alter column claimed_at set not null;
alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries add constraint enquiries_status_check
  check (status in ('received','extracting','extracted','extraction_failed'));
alter table public.services drop constraint if exists services_code_check;
alter table public.services add constraint services_code_check
  check (code ~ '^[a-z0-9_]{1,40}$' and code <> 'unknown');

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_member(bid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.memberships
    where business_id = bid and user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_member(uuid) from public, anon;
grant execute on function private.is_member(uuid) to authenticated;

alter table public.businesses enable row level security;
alter table public.memberships enable row level security;
alter table public.services enable row level security;
alter table public.modifiers enable row level security;
alter table public.enquiries enable row level security;
alter table public.extractions enable row level security;
alter table public.offers enable row level security;
alter table public.audit_log enable row level security;
alter table public.businesses force row level security;
alter table public.memberships force row level security;
alter table public.services force row level security;
alter table public.modifiers force row level security;
alter table public.enquiries force row level security;
alter table public.extractions force row level security;
alter table public.offers force row level security;
alter table public.audit_log force row level security;

drop policy if exists offerline_business_select on public.businesses;
create policy offerline_business_select on public.businesses
  for select to authenticated using (private.is_member(id) or owner_id = (select auth.uid()));

drop policy if exists offerline_membership_select on public.memberships;
create policy offerline_membership_select on public.memberships
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists offerline_services_select on public.services;
create policy offerline_services_select on public.services
  for select to authenticated using (private.is_member(business_id));

drop policy if exists offerline_modifiers_select on public.modifiers;
create policy offerline_modifiers_select on public.modifiers
  for select to authenticated using (private.is_member(business_id));

drop policy if exists offerline_enquiries_select on public.enquiries;
create policy offerline_enquiries_select on public.enquiries
  for select to authenticated using (private.is_member(business_id));

drop policy if exists offerline_extractions_select on public.extractions;
create policy offerline_extractions_select on public.extractions
  for select to authenticated using (private.is_member(business_id));

drop policy if exists offerline_offers_select on public.offers;
create policy offerline_offers_select on public.offers
  for select to authenticated using (private.is_member(business_id));

drop policy if exists offerline_audit_select on public.audit_log;
create policy offerline_audit_select on public.audit_log
  for select to authenticated using (private.is_member(business_id));

revoke all on public.businesses, public.memberships, public.services, public.modifiers,
  public.enquiries, public.extractions, public.offers, public.audit_log from public;
revoke all on public.businesses, public.memberships, public.services, public.modifiers,
  public.enquiries, public.extractions, public.offers, public.audit_log from anon;
grant select on public.businesses, public.memberships, public.services, public.modifiers,
  public.enquiries, public.extractions, public.offers, public.audit_log to authenticated;

grant select, insert, update, delete on public.businesses, public.memberships, public.services, public.modifiers,
  public.enquiries, public.extractions, public.offers, public.audit_log to service_role;
grant usage, select on sequence public.audit_log_id_seq to service_role;

-- One transaction: the first caller inserts the enquiry as extracting.
-- A concurrent caller with the same key locks that row and gets claimed = false.
-- claimed_at is a lease. PostgREST cannot keep a transaction open during extraction,
-- so a crashed attempt can be continued after 90 seconds without inserting a second row.
-- 90 seconds is longer than the 60 second Pro function limit.
create or replace function public.offerline_claim_enquiry(p_business uuid, p_key text, p_raw text)
returns table (enquiry_id uuid, enquiry_status text, claimed boolean)
language plpgsql
security invoker
set search_path = public
as $$
declare
  existing public.enquiries%rowtype;
  taken public.enquiries%rowtype;
begin
  if p_key !~ '^[A-Za-z0-9_-]{8,80}$' or char_length(coalesce(p_raw, '')) < 1 or char_length(p_raw) > 8000 then
    raise exception 'Invalid enquiry claim' using errcode = '22023';
  end if;
  insert into public.enquiries (business_id, raw_text, idempotency_key, status)
  values (p_business, p_raw, p_key, 'extracting')
  on conflict (business_id, idempotency_key) do nothing
  returning * into existing;
  if found then
    enquiry_id := existing.id;
    enquiry_status := existing.status;
    claimed := true;
    return next;
    return;
  end if;
  select * into existing from public.enquiries
  where business_id = p_business and idempotency_key = p_key
  for update;
  if not found then
    enquiry_id := null;
    enquiry_status := null;
    claimed := false;
    return next;
    return;
  end if;
  if exists (select 1 from public.offers o where o.enquiry_id = existing.id) or existing.status = 'extraction_failed' then
    enquiry_id := existing.id;
    enquiry_status := existing.status;
    claimed := false;
    return next;
    return;
  end if;
  if existing.status = 'extracting' and existing.claimed_at > now() - interval '90 seconds' then
    enquiry_id := existing.id;
    enquiry_status := existing.status;
    claimed := false;
    return next;
    return;
  end if;
  update public.enquiries
     set status = 'extracting', claimed_at = now()
   where id = existing.id
     and not exists (select 1 from public.offers o where o.enquiry_id = existing.id)
  returning * into taken;
  if not found then
    enquiry_id := existing.id;
    enquiry_status := existing.status;
    claimed := false;
    return next;
    return;
  end if;
  enquiry_id := taken.id;
  enquiry_status := taken.status;
  claimed := true;
  return next;
end;
$$;

-- The update matches only an approved, unexpired offer. A second call cannot match it again.
create or replace function public.offerline_accept(p_token_hash text)
returns table (result text, offer_id uuid, business_id uuid, snapshot jsonb)
language plpgsql
security invoker
set search_path = public
as $$
declare
  row public.offers%rowtype;
begin
  update public.offers as o
     set status = 'accepted', accepted_at = now()
   where o.token_hash = p_token_hash
     and o.status = 'approved'
     and o.expires_at > now()
     and exists (
       select 1
       from jsonb_array_elements(
         case
           when jsonb_typeof(o.snapshot->'lines') = 'array' then o.snapshot->'lines'
           else '[]'::jsonb
         end
       ) as line
       where line->>'kind' = 'priced'
     )
  returning * into row;
  if found then
    result := 'accepted';
    offer_id := row.id;
    business_id := row.business_id;
    snapshot := row.snapshot;
    return next;
    return;
  end if;
  select * into row from public.offers where token_hash = p_token_hash;
  if not found then
    result := 'not_found';
    return next;
    return;
  end if;
  offer_id := row.id;
  business_id := row.business_id;
  snapshot := row.snapshot;
  if row.status = 'accepted' then
    result := 'repeated';
  elsif row.status = 'approved' and row.expires_at <= now() then
    result := 'expired';
  else
    result := 'not_open';
  end if;
  return next;
end;
$$;

-- One transaction: minimum, services and modifiers commit together or not at all.
create or replace function public.offerline_save_card(p_business uuid, p_minimum integer, p_services jsonb, p_modifiers jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  item jsonb;
  svc_code text;
  codes text[] := array[]::text[];
  mod_codes text[] := array[]::text[];
begin
  if p_minimum is null or p_minimum < 0 or p_minimum > 100000000 then
    raise exception 'Invalid minimum' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(p_services, 'null'::jsonb)) <> 'array'
     or jsonb_typeof(coalesce(p_modifiers, 'null'::jsonb)) <> 'array' then
    raise exception 'Invalid card' using errcode = '22023';
  end if;
  update public.businesses set minimum_cents = p_minimum where id = p_business;
  if not found then
    raise exception 'Business was not found' using errcode = 'P0002';
  end if;
  for item in select value from jsonb_array_elements(p_services) loop
    svc_code := item->>'code';
    if svc_code is null or svc_code !~ '^[a-z0-9_]{1,40}$' or svc_code = 'unknown' or svc_code = any(codes) then
      raise exception 'Invalid service' using errcode = '22023';
    end if;
    codes := codes || svc_code;
    insert into public.services (business_id, code, name, unit, price_cents, max_qty, active)
    values (
      p_business, svc_code, item->>'name', item->>'unit', (item->>'price_cents')::integer,
      coalesce((item->>'max_qty')::integer, 1), coalesce((item->>'active')::boolean, true)
    )
    on conflict (business_id, code) do update set
      name = excluded.name, unit = excluded.unit, price_cents = excluded.price_cents,
      max_qty = excluded.max_qty, active = excluded.active;
  end loop;
  update public.services as svc set active = false
  where svc.business_id = p_business and not (svc.code = any(codes));
  delete from public.modifiers where business_id = p_business;
  for item in select value from jsonb_array_elements(p_modifiers) loop
    svc_code := item->>'code';
    if svc_code is null or svc_code !~ '^[a-z0-9_]{1,40}$' or svc_code = any(mod_codes) then
      raise exception 'Invalid modifier' using errcode = '22023';
    end if;
    mod_codes := mod_codes || svc_code;
    insert into public.modifiers (business_id, code, name, kind, amount, applies_to, active)
    values (
      p_business, svc_code, item->>'name', item->>'kind', (item->>'amount')::integer,
      coalesce(item->>'applies_to', '*'), coalesce((item->>'active')::boolean, true)
    );
  end loop;
end;
$$;

revoke all on function public.offerline_claim_enquiry(uuid, text, text) from public, anon, authenticated;
revoke all on function public.offerline_accept(text) from public, anon, authenticated;
revoke all on function public.offerline_save_card(uuid, integer, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.offerline_claim_enquiry(uuid, text, text) to service_role;
grant execute on function public.offerline_accept(text) to service_role;
grant execute on function public.offerline_save_card(uuid, integer, jsonb, jsonb) to service_role;


-- Idempotent profile columns for the current Offerline public offer layout.
alter table public.businesses
  add column if not exists legal_name text,
  add column if not exists address_line1 text,
  add column if not exists postal_code text,
  add column if not exists city text,
  add column if not exists country text not null default 'Netherlands',
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists website text,
  add column if not exists vat_number text;

alter table public.enquiries
  add column if not exists customer_name text,
  add column if not exists customer_email text,
  add column if not exists customer_phone text,
  add column if not exists customer_address text;

-- Remove the earlier exposed helper after all policies use private.is_member.
drop function if exists public.is_member(uuid);

notify pgrst, 'reload schema';
