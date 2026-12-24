
-- ToolForge registered customer accounts
-- Run this once in Supabase -> SQL Editor -> New query.
-- This function exposes only a small, safe subset of Auth user data,
-- and only to a signed-in user listed in public.admin_users.

create or replace function public.admin_list_registered_accounts()
returns table (
  id uuid,
  email text,
  created_at timestamptz,
  email_confirmed_at timestamptz,
  last_sign_in_at timestamptz,
  raw_user_meta_data jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  ) then
    raise exception 'Not authorised to view registered accounts'
      using errcode = '42501';
  end if;

  return query
    select
      u.id,
      u.email::text,
      u.created_at,
      u.email_confirmed_at,
      u.last_sign_in_at,
      u.raw_user_meta_data
    from auth.users as u
    order by u.created_at desc;
end;
$$;

revoke all on function public.admin_list_registered_accounts() from public;
revoke all on function public.admin_list_registered_accounts() from anon;
grant execute on function public.admin_list_registered_accounts() to authenticated;

notify pgrst, 'reload schema';
