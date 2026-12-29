-- New accounts can only start on the website, where the limits are. The website gets a one-use pass for
-- each sign-up, and Supabase Auth asks this hook before it creates anyone. Bots that call Auth directly have no pass.
-- Turn the hook on in Supabase: Authentication > Hooks > Before User Created > private.before_sign_up
create table private.sign_up_passes (id uuid primary key default gen_random_uuid(), made_at timestamptz not null default now());
alter table private.sign_up_passes enable row level security;
revoke all on private.sign_up_passes from public, anon, authenticated;

create function public.sign_up_pass() returns uuid language plpgsql security definer set search_path = '' as $$
declare p uuid;
begin
  delete from private.sign_up_passes where made_at < now() - interval '10 minutes';
  insert into private.sign_up_passes default values returning id into p; return p;
end $$;
revoke all on function public.sign_up_pass() from public, anon, authenticated;
grant execute on function public.sign_up_pass() to service_role;

create function private.before_sign_up(event jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  delete from private.sign_up_passes where id::text = event->'user'->'user_metadata'->>'pass' and made_at > now() - interval '10 minutes';
  if found then return '{}'; end if;
  return '{"error": {"http_code": 403, "message": "Please sign up on the Forest Wildlings website."}}';
end $$;
revoke all on function private.before_sign_up(jsonb) from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.before_sign_up(jsonb) to supabase_auth_admin;
