-- Offerline business profile and per-offer customer details.
-- Run once in the Offerline Preview Supabase project (SQL Editor).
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

notify pgrst, 'reload schema';
