-- Two-step sign-in for staff, limits on repeated requests, crash-safe payments, error records, tidying.

-- Two-step sign-in ----------------------------------------------------------
-- Headquarters powers exist only in a session that passed the second step, whatever the website does.
create function private.strong() returns boolean language sql stable set search_path = '' as
$$ select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2' $$;
-- Other people may turn it on. Once on, a password alone no longer opens a leader's group.
create function private.strong_if_chosen() returns boolean language sql stable security definer set search_path = '' as
$$ select private.strong() or not exists (select 1 from auth.mfa_factors where user_id = (select auth.uid()) and status = 'verified') $$;

create or replace function private.has_perm(p text) returns boolean language sql stable security definer set search_path = '' as $$
  select private.strong() and exists (select 1 from public.role_assignments a join public.role_permissions rp using (role_key)
    where a.user_id = (select auth.uid()) and a.region_id is null and rp.permission_key = p) $$;
create or replace function private.regional_for(g uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.strong() and exists (select 1 from public.groups gr join public.role_assignments a on a.region_id = gr.region_id
    where gr.id = g and a.user_id = (select auth.uid()) and a.role_key = 'regional_admin') $$;
create or replace function private.leads_group(g uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.strong_if_chosen() and exists (select 1 from public.group_leaders l join public.groups gr on gr.id = l.group_id
    where l.group_id = g and l.user_id = (select auth.uid()) and l.status = 'approved' and gr.status = 'active') $$;

-- Limits on repeated requests -------------------------------------------------
-- Counts attempts in fixed windows. Keys are hashed by the website, so no address or email is kept here.
create table private.slots (key text not null, starts bigint not null, n int not null default 1, created_at timestamptz not null default now(), primary key (key, starts));
create function public.take_slot(p_key text, p_max int, p_seconds int) returns boolean language sql security definer set search_path = '' as $$
  insert into private.slots as s (key, starts) values (left(p_key, 200), floor(extract(epoch from now()) / p_seconds)::bigint)
  on conflict (key, starts) do update set n = s.n + 1 returning s.n <= p_max $$;

-- A ceiling on how many rows one person can add, for people who call the database directly.
-- Arguments: owner column, maximum, period, message.
create function private.cap() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int; who uuid := (to_jsonb(new) ->> tg_argv[0])::uuid;
begin
  if who is null or coalesce(auth.role(), '') = 'service_role' then return new; end if;
  perform pg_advisory_xact_lock(hashtextextended(tg_table_name || who, 0)); -- so many requests at once cannot slip past
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - $2::interval', tg_table_name, tg_argv[0]) into n using who, tg_argv[2];
  if n >= tg_argv[1]::int then raise exception '%', tg_argv[3]; end if;
  return new;
end $$;
-- Triggers run in name order: "zz" puts these after the ones that fill in the author.
create trigger zz_cap before insert on public.messages for each row execute function private.cap('author_id', '20', '5 minutes', 'You are sending messages very quickly. Please wait a few minutes.');
create trigger zz_cap before insert on public.moderation_reports for each row execute function private.cap('reporter_id', '20', '1 day', 'You have sent many reports today. Please contact headquarters.');
create trigger zz_cap before insert on public.group_applications for each row execute function private.cap('applicant_id', '3', '30 days', 'You have applied several times this month. Please contact headquarters.');
create trigger zz_cap before insert on public.group_memberships for each row execute function private.cap('requested_by', '15', '1 day', 'You have asked to join many groups today. Please try again tomorrow.');
create trigger zz_cap before insert on public.group_leaders for each row execute function private.cap('user_id', '5', '30 days', 'You have offered to help several groups this month. Please contact headquarters.');
create trigger zz_cap before insert on public.group_invitations for each row execute function private.cap('created_by', '100', '1 day', 'You have made many invitations today. Please try again tomorrow.');
create trigger zz_cap before insert on public.family_invitations for each row execute function private.cap('created_by', '10', '1 day', 'You have made many invitations today. Please try again tomorrow.');
create trigger zz_cap before insert on public.children for each row execute function private.cap('family_id', '15', '100 years', 'Please contact headquarters to add more children.');
create trigger zz_cap before insert on public.service_submissions for each row execute function private.cap('submitted_by', '60', '1 day', 'You have recorded a lot today. Please try again tomorrow.');
create trigger zz_cap before insert on public.journal_entries for each row execute function private.cap('child_id', '60', '1 day', 'That is a lot of writing for one day. Please try again tomorrow.');
create trigger zz_cap before insert on public.data_requests for each row execute function private.cap('requested_by', '15', '1 day', 'Please contact headquarters.');
create trigger zz_cap before insert on public.cart_items for each row execute function private.cap('user_id', '100', '100 years', 'Your basket is full.');
create index if not exists messages_author_time on public.messages (author_id, created_at);
create unique index one_open_application on public.group_applications (applicant_id) where status = 'pending';

-- Files too: a new account may not fill the storage.
create function private.may_upload() returns boolean language sql stable security definer set search_path = '' as
$$ select (select count(*) from storage.objects where owner_id = (select auth.uid())::text and created_at > now() - interval '1 day') < 60 $$;
drop policy "child photos add" on storage.objects;
create policy "child photos add" on storage.objects for insert to authenticated with check (bucket_id = 'child-photos' and private.guards_child(private.path_id(name)) and private.may_upload());
drop policy "service docs add" on storage.objects;
create policy "service docs add" on storage.objects for insert to authenticated with check (bucket_id = 'service-docs' and private.guards_family(private.path_id(name)) and private.may_upload());

-- Contact messages come only through the website, after its checks. Likely spam is set aside, not lost.
drop policy add on public.contact_messages;
revoke insert on public.contact_messages from anon, authenticated;
alter table public.contact_messages drop constraint contact_messages_status_check;
alter table public.contact_messages add constraint contact_messages_status_check check (status in ('open','closed','spam'));

-- Payments --------------------------------------------------------------------
-- An event counts as handled only once the work is finished, so a crash halfway is retried.
alter table public.stripe_events add column done_at timestamptz;
update public.stripe_events set done_at = processed_at;

create function public.notify_staff(p_perm text, p_title text, p_href text) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, title, href)
  select distinct a.user_id, left(p_title, 200), p_href from public.role_assignments a join public.role_permissions rp using (role_key) where a.region_id is null and rp.permission_key = p_perm $$;

-- Errors ------------------------------------------------------------------------
create table public.error_events (
  id uuid primary key default gen_random_uuid(), fingerprint text not null unique, source text not null, message text not null, path text not null default '',
  times int not null default 1, first_at timestamptz not null default now(), last_at timestamptz not null default now(), resolved_at timestamptz
);
alter table public.error_events enable row level security;
revoke all on public.error_events from anon, authenticated;
grant select, update (resolved_at) on public.error_events to authenticated;
grant all on public.error_events to service_role;
create policy read on public.error_events for select to authenticated using (private.has_perm('settings.manage'));
create policy edit on public.error_events for update to authenticated using (private.has_perm('settings.manage')) with check (private.has_perm('settings.manage'));
-- Staff hear about a problem when it is new or comes back, not every time it repeats.
create function public.record_error(p_fingerprint text, p_source text, p_message text, p_path text) returns void language plpgsql security definer set search_path = '' as $$
declare was public.error_events;
begin
  select * into was from public.error_events where fingerprint = p_fingerprint for update;
  if was.id is null and (select count(*) from public.error_events) >= 2000 then return; end if;
  insert into public.error_events (fingerprint, source, message, path) values (p_fingerprint, left(p_source, 60), left(p_message, 500), left(p_path, 200))
    on conflict (fingerprint) do update set times = error_events.times + 1, last_at = now(), resolved_at = null, path = excluded.path;
  if was.id is null or was.resolved_at is not null then perform public.notify_staff('settings.manage', 'The website had a problem: ' || left(p_source, 60), '/admin/health'); end if;
end $$;

-- Tidying, every night ------------------------------------------------------------
create function private.tidy() returns void language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  -- Sign-ups that never confirmed their email: nearly always bots or typing mistakes.
  delete from auth.users where email_confirmed_at is null and phone_confirmed_at is null and last_sign_in_at is null and created_at < now() - interval '7 days';
  delete from private.slots where created_at < now() - interval '2 days';
  delete from public.error_events where resolved_at < now() - interval '90 days';
  delete from public.contact_messages where status = 'spam' and created_at < now() - interval '30 days';
  delete from public.subscriptions where status = 'incomplete' and created_at < now() - interval '2 days';
  -- Give back stock held by checkouts that ended without word from Stripe. A late payment is refunded automatically.
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  for o in select id from public.orders where status = 'pending' and created_at < now() - interval '1 day' loop perform public.release_order(o, 'cancelled'); end loop;
end $$;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('tidy', '17 8 * * *', 'select private.tidy()');

revoke execute on all functions in schema private from public;
revoke execute on function public.take_slot, public.notify_staff, public.record_error from public, anon, authenticated;
grant execute on function public.take_slot, public.notify_staff, public.record_error to service_role;
grant execute on function private.strong, private.strong_if_chosen, private.may_upload to anon, authenticated;
