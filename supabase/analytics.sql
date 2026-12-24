-- ToolForge privacy-friendly website analytics
-- Run once in Supabase -> SQL Editor -> New query.
-- Stores page paths, campaign/referrer source labels and broad device class only.
-- No IP addresses, names, email addresses, cookies, or persistent visitor IDs.

create table if not exists public.website_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event_name text not null,
  page_path text not null check (char_length(page_path) between 1 and 240),
  source text not null default 'Direct / none' check (char_length(source) <= 120),
  device_type text not null check (device_type in ('Mobile','Desktop'))
);

-- Keep the event allow-list current when this script is re-run on an existing table.
alter table public.website_events drop constraint if exists website_events_event_name_check;
alter table public.website_events add constraint website_events_event_name_check
  check (event_name in ('page_view','contact_click','banner_click','enquiry_submit'));

create index if not exists website_events_created_at_idx on public.website_events (created_at desc);
create index if not exists website_events_name_created_at_idx on public.website_events (event_name, created_at desc);

alter table public.website_events enable row level security;
grant insert on public.website_events to anon, authenticated;
grant usage, select on sequence public.website_events_id_seq to anon, authenticated;
grant select on public.website_events to authenticated;

drop policy if exists "Public can record limited website analytics" on public.website_events;
create policy "Public can record limited website analytics"
on public.website_events for insert to anon, authenticated
with check (
  event_name in ('page_view','contact_click','banner_click','enquiry_submit')
  and char_length(page_path) between 1 and 240
  and char_length(source) <= 120
  and device_type in ('Mobile','Desktop')
);

drop policy if exists "Admins can read website analytics" on public.website_events;
create policy "Admins can read website analytics"
on public.website_events for select to authenticated
using (exists (select 1 from public.admin_users where user_id = auth.uid()));

notify pgrst, 'reload schema';
