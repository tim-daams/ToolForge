-- ToolForge enquiry inbox
-- Run this whole file in Supabase -> SQL Editor -> New query.
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  email text not null check (char_length(trim(email)) between 3 and 254),
  project text,
  message text check (char_length(coalesce(message, '')) <= 5000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed'))
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.leads enable row level security;
alter table public.admin_users enable row level security;

-- Explicit table privileges; Row Level Security still decides which rows are accessible.
grant usage on schema public to anon, authenticated;
grant insert on public.leads to anon;
grant usage, select on sequence public.leads_id_seq to anon;
grant select, update, delete on public.leads to authenticated;
grant select on public.admin_users to authenticated;

-- Visitors can submit a new enquiry, but cannot read or change any enquiry.
drop policy if exists "Public can submit new enquiries" on public.leads;
create policy "Public can submit new enquiries"
on public.leads for insert to anon
with check (status = 'new');

-- Only user IDs explicitly added to admin_users can view and manage enquiries.
drop policy if exists "Admins can view enquiries" on public.leads;
create policy "Admins can view enquiries"
on public.leads for select to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Admins can update enquiries" on public.leads;
create policy "Admins can update enquiries"
on public.leads for update to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid()))
with check (exists (select 1 from public.admin_users where user_id = auth.uid()));

drop policy if exists "Admins can delete enquiries" on public.leads;
create policy "Admins can delete enquiries"
on public.leads for delete to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid()));

-- An admin can see only their own authorisation row.
drop policy if exists "Admins can read own admin row" on public.admin_users;
create policy "Admins can read own admin row"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

-- No public/authenticated writes to admin_users. Add the owner row from SQL Editor
-- after creating the owner account in Authentication -> Users:
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'YOUR-ADMIN-LOGIN-EMAIL';
