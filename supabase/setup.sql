-- ToolForge enquiry inbox
-- Run this whole file in Supabase -> SQL Editor -> New query.
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  email text not null check (char_length(trim(email)) between 3 and 254),
  project text,
  message text check (char_length(coalesce(message, '')) <= 5000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  user_id uuid references auth.users(id) on delete set null
);

-- Link new enquiries to the signed-in customer. Existing enquiries remain unlinked.
alter table public.leads
  add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists leads_user_id_created_at_idx
  on public.leads (user_id, created_at desc);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.leads enable row level security;
alter table public.admin_users enable row level security;

grant usage on schema public to anon, authenticated;
grant insert on public.leads to anon, authenticated;
grant usage, select on sequence public.leads_id_seq to anon, authenticated;
grant select, update, delete on public.leads to authenticated;
grant select on public.admin_users to authenticated;

drop policy if exists "Public can submit new enquiries" on public.leads;
create policy "Public can submit new enquiries"
on public.leads for insert to anon
with check (status = 'new');


drop policy if exists "Customers can submit linked enquiries" on public.leads;
create policy "Customers can submit linked enquiries"
on public.leads for insert to authenticated
with check (user_id = auth.uid() and status = 'new');

drop policy if exists "Customers can view own enquiries" on public.leads;
create policy "Customers can view own enquiries"
on public.leads for select to authenticated
using (user_id = auth.uid());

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

drop policy if exists "Admins can read own admin row" on public.admin_users;
create policy "Admins can read own admin row"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

-- Admin access uses a non-deliverable internal login ID, not your personal email.
-- After creating the Supabase Auth user owner@toolforge.invalid with auto-confirm enabled,
-- run this once to authorise that account:
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'owner@toolforge.invalid';


-- Customer portal access:
-- Signed-in customers can create enquiries linked to their own auth user ID
-- and read only those enquiries. They cannot change status or read other customers.


-- Refresh the PostgREST schema cache after applying database changes.
notify pgrst, 'reload schema';
