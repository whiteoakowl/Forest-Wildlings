-- Leaving, losing access, deleting, and saving several things at once.

-- 1. Switching off an account, and sessions that really end ------------------------------------------
alter table public.profiles add column deactivated_at timestamptz;
grant select (deactivated_at) on public.profiles to authenticated;

/* A sign-in is good only while its session exists and its account is on. Tokens alone would last up to an hour more. */
create function private.session_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is null or (
    exists (select 1 from auth.sessions where id::text = (select auth.jwt()) ->> 'session_id' and user_id = (select auth.uid()))
    and not exists (select 1 from public.profiles where id = (select auth.uid()) and deactivated_at is not null)) $$;
/* The API runs this before every request. An ended session is treated as a visitor: public pages work, nothing else does. */
create function private.check_session() returns void language plpgsql set search_path = '' as $$
begin
  if not private.session_ok() then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true), set_config('request.jwt.claim.sub', '', true), set_config('role', 'anon', true);
  end if;
end $$;
revoke all on function private.session_ok(), private.check_session() from public;
grant execute on function private.session_ok(), private.check_session() to anon, authenticated, service_role;
alter role authenticator set pgrst.db_pre_request = 'private.check_session';
notify pgrst, 'reload config';
-- Files are served by another service, so it needs the rule too.
create policy "live session only" on storage.objects as restrictive for all to authenticated using (private.session_ok()) with check (private.session_ok());

create function public.set_account_active(p_user uuid, p_active boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_perm('roles.manage') then raise exception 'Not allowed'; end if;
  if p_user = auth.uid() then raise exception 'You cannot switch off your own account'; end if;
  if not exists (select 1 from public.profiles where id = p_user and kind = 'adult') then raise exception 'A child’s sign-in is paused by a guardian'; end if;
  update public.profiles set deactivated_at = case when p_active then null else coalesce(deactivated_at, now()) end where id = p_user;
  update auth.users set banned_until = case when p_active then null else now() + interval '100 years' end where id = p_user;
  if not p_active then delete from auth.sessions where user_id = p_user; end if;
  insert into public.audit_logs (actor_id, action, table_name, row_id, changes) values (auth.uid(), 'UPDATE', 'profiles', p_user, jsonb_build_object('status', case when p_active then '["off","on"]'::jsonb else '["on","off"]'::jsonb end));
end $$;
create function public.end_sessions(p_user uuid) returns void language sql security definer set search_path = '' as $$ delete from auth.sessions where user_id = p_user $$;
revoke all on function public.set_account_active(uuid, boolean), public.end_sessions(uuid) from public, anon, authenticated;
grant execute on function public.set_account_active(uuid, boolean) to authenticated;
grant execute on function public.end_sessions(uuid) to service_role;

/* Taking away a role, a group or a child's sign-in also signs the person out everywhere. */
create function private.sign_out_on_loss() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'consent_records' then
    if old.kind = 'child_account' and old.revoked_at is null and new.revoked_at is not null then
      delete from auth.sessions s using public.children c where c.id = old.child_id and s.user_id = c.auth_user_id;
    end if;
  elsif tg_table_name = 'group_leaders' then
    if old.status = 'approved' and (tg_op = 'DELETE' or new.status <> 'approved') then delete from auth.sessions where user_id = old.user_id; end if;
  else delete from auth.sessions where user_id = old.user_id; end if;
  return null;
end $$;
create trigger sign_out after update or delete on public.role_assignments for each row execute function private.sign_out_on_loss();
create trigger sign_out after update or delete on public.group_leaders for each row execute function private.sign_out_on_loss();
create trigger sign_out after update on public.consent_records for each row execute function private.sign_out_on_loss();

-- 2. Health notes follow the same rule as everything else in a group: a suspended group's leader loses them, and so does
--    a leader with two-step sign-in who has only given a password.
grant execute on function private.leads_group(uuid) to authenticated;
drop policy read on public.child_health;
create policy read on public.child_health for select to authenticated using (private.guards_child(child_id) or (share_with_leaders and exists (
  select 1 from public.group_memberships m join public.group_leaders l on l.group_id = m.group_id
  where m.child_id = child_health.child_id and m.status = 'active' and l.user_id = (select auth.uid()) and l.can_view_health and private.leads_group(l.group_id))));

-- 3. Deleting official records is its own permission. The roles that could delete before still can.
insert into public.permissions (key, description) values ('records.delete', 'Delete official records for good');
insert into public.role_permissions (role_key, permission_key) values ('org_admin', 'records.delete'), ('curriculum_editor', 'records.delete');
drop policy remove on public.guidebook_sections;
create policy remove on public.guidebook_sections for delete to authenticated using (private.has_perm('curriculum.manage') and private.has_perm('records.delete'));
drop policy remove on public.posts;
create policy remove on public.posts for delete to authenticated using (case when group_id is null then private.has_perm('content.manage') and private.has_perm('records.delete') else private.manages_group(group_id) end);

/* Everything about a child goes together, or nothing does. Files are removed first by the website. */
create function public.erase_child(p_request uuid) returns void language plpgsql security definer set search_path = '' as $$
declare c uuid; u uuid;
begin
  if not (private.has_perm('safety.review') and private.has_perm('records.delete')) then raise exception 'Not allowed'; end if;
  select child_id into c from public.data_requests where id = p_request and kind = 'delete' and status = 'open' for update;
  if c is null then raise exception 'This request has already been handled'; end if;
  select auth_user_id into u from public.children where id = c;
  delete from public.photos where id in (select photo_id from public.photo_children where child_id = c);
  delete from public.service_submissions where child_id = c;
  delete from public.messages where author_child_id = c;
  update public.data_requests set status = 'completed', completed_at = now() where id = p_request;
  delete from public.children where id = c;
  if u is not null then delete from auth.users where id = u; end if;
end $$;

-- 4. Saves with several steps. These run as the person asking, so every access rule still applies.
create function public.move_section(p_id uuid, p_by int) returns void language plpgsql set search_path = '' as $$
declare a record; b record;
begin
  select id, guidebook_id, position into a from public.guidebook_sections where id = p_id;
  if p_by < 0 then select id, position into b from public.guidebook_sections where guidebook_id = a.guidebook_id and position < a.position order by position desc limit 1;
  else select id, position into b from public.guidebook_sections where guidebook_id = a.guidebook_id and position > a.position order by position limit 1; end if;
  if b.id is null then return; end if;
  update public.guidebook_sections set position = 30000 where id = a.id;
  if not found then raise exception 'You do not have permission to do that.'; end if;
  update public.guidebook_sections set position = a.position where id = b.id;
  update public.guidebook_sections set position = b.position where id = a.id;
end $$;
create function public.copy_guidebook(p_id uuid) returns uuid language plpgsql set search_path = '' as $$
declare n uuid;
begin
  insert into public.guidebooks (slug, title, summary, kind, audience, level_id, edition, status)
    select slug || '-' || substr(md5(gen_random_uuid()::text), 1, 8), title, summary, kind, audience, level_id, edition || ', revision', 'draft' from public.guidebooks where id = p_id returning id into n;
  if n is null then raise exception 'That guidebook was not found'; end if;
  insert into public.guidebook_sections (guidebook_id, position, kind, title, body) select n, position, kind, title, body from public.guidebook_sections where guidebook_id = p_id;
  return n;
end $$;
create function public.make_patches(p_price int, p_stock int) returns int language plpgsql set search_path = '' as $$
declare made int;
begin
  with p as (insert into public.products (slug, name, description, category_id, badge_id, status)
    select 'patch-' || b.slug, b.name || ' patch', 'Embroidered patch for the ' || b.name || ' badge.', 2, b.id, 'active' from public.badges b
    where b.status = 'published' and not exists (select 1 from public.products x where x.badge_id = b.id) returning id, slug)
  insert into public.product_variants (product_id, sku, price_cents, stock) select id, upper(slug), p_price, p_stock from p;
  get diagnostics made = row_count; return made;
end $$;
create function public.add_photo(p_album uuid, p_path text, p_caption text, p_children uuid[]) returns void language plpgsql set search_path = '' as $$
declare p uuid;
begin
  insert into public.photos (album_id, path, caption, children_visible, uploaded_by) values (p_album, p_path, p_caption, cardinality(p_children) > 0, auth.uid()) returning id into p;
  insert into public.photo_children (photo_id, child_id) select p, unnest(p_children);
end $$;
create function public.save_attendance(p_event uuid, p_marks jsonb) returns void language plpgsql set search_path = '' as $$
declare k text; v text;
begin for k, v in select * from jsonb_each_text(p_marks) loop perform public.record_attendance(p_event, k::uuid, v); end loop; end $$;
revoke all on function public.erase_child(uuid), public.move_section(uuid, int), public.copy_guidebook(uuid), public.make_patches(int, int), public.add_photo(uuid, text, text, uuid[]), public.save_attendance(uuid, jsonb) from public, anon;
grant execute on function public.erase_child(uuid), public.move_section(uuid, int), public.copy_guidebook(uuid), public.make_patches(int, int), public.add_photo(uuid, text, text, uuid[]), public.save_attendance(uuid, jsonb) to authenticated;

-- 5. One unfinished checkout per person, so two clicks at the same moment cannot become two payments.
create unique index one_open_order on public.orders (user_id) where status = 'pending';
create unique index one_open_membership on public.subscriptions (user_id) where status = 'incomplete';

-- 6. Lists of levels cannot have foreign keys, so they are checked here.
create function private.known_levels() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.level_ids) x where not exists (select 1 from public.levels where id = x)) then raise foreign_key_violation using message = 'Unknown level'; end if;
  return new;
end $$;
do $$ declare t text; begin foreach t in array array['groups','group_applications','badges','events'] loop
  execute format('create trigger known_levels before insert or update of level_ids on public.%I for each row execute function private.known_levels()', t); end loop; end $$;
