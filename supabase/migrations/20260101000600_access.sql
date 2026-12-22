-- Row Level Security. Default deny: every table is locked, then opened deliberately.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
revoke all on public.group_directory from anon, authenticated;
grant select on public.group_directory to anon, authenticated;
revoke all on public.stripe_events from authenticated;
-- The invitation token is a secret: leaders read it, nobody else.

-- Public reference content ------------------------------------------------
grant select on public.levels, public.pillars, public.badge_categories, public.badges, public.badge_requirements, public.traditions, public.award_requirements,
  public.products, public.product_variants, public.product_categories, public.membership_plans, public.events, public.posts, public.organization_settings,
  public.research_sources, public.guidebooks to anon;
create policy read on public.levels for select using (true);
create policy read on public.pillars for select using (true);
create policy read on public.badge_categories for select using (true);
create policy read on public.traditions for select using (true);
create policy read on public.award_requirements for select using (true);
create policy read on public.product_categories for select using (true);
create policy read on public.organization_settings for select using (true);
create policy read on public.research_sources for select using (true);
create policy read on public.badges for select using (status in ('published','retired') or private.has_perm('curriculum.manage'));
create policy read on public.badge_requirements for select using (exists (select 1 from public.badges b where b.id = badge_id));
create policy read on public.products for select using (status = 'active' or private.has_perm('shop.manage'));
create policy read on public.product_variants for select using (exists (select 1 from public.products p where p.id = product_id));
create policy read on public.membership_plans for select using (active or private.has_perm('shop.manage') or exists (select 1 from public.subscriptions s where s.plan_id = membership_plans.id and s.user_id = (select auth.uid())));

-- Leader guides are for leaders; the rest of the library needs an account.
create function private.is_leader() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.group_leaders where user_id = (select auth.uid()) and status = 'approved') $$;
create policy read on public.guidebooks for select using (private.has_perm('curriculum.manage') or (status = 'published' and (audience = 'child' or (audience = 'family' and private.is_adult()) or private.is_leader())));
create policy read on public.guidebook_sections for select to authenticated using (exists (select 1 from public.guidebooks g where g.id = guidebook_id));
create policy read on public.curriculum_activities for select to authenticated using (status = 'published' or private.has_perm('curriculum.manage'));

do $$ declare t text; begin
  foreach t in array array['levels','pillars','badge_categories','badges','badge_requirements','guidebooks','guidebook_sections','curriculum_activities','research_sources','award_requirements'] loop
    execute format('grant insert, update on public.%I to authenticated', t);
    execute format('create policy add on public.%I for insert to authenticated with check (private.has_perm(''curriculum.manage''))', t);
    execute format('create policy edit on public.%I for update to authenticated using (private.has_perm(''curriculum.manage'')) with check (private.has_perm(''curriculum.manage''))', t);
    execute format('create trigger record_version after insert or update or delete on public.%I for each row execute function private.record_version()', t);
  end loop;
  foreach t in array array['products','product_variants','membership_plans'] loop
    execute format('grant insert, update on public.%I to authenticated', t);
    execute format('create policy add on public.%I for insert to authenticated with check (private.has_perm(''shop.manage''))', t);
    execute format('create policy edit on public.%I for update to authenticated using (private.has_perm(''shop.manage'')) with check (private.has_perm(''shop.manage''))', t);
  end loop;
end $$;
grant delete on public.guidebook_sections to authenticated;
create policy remove on public.guidebook_sections for delete to authenticated using (private.has_perm('curriculum.manage'));
grant insert, update on public.traditions to authenticated;
create policy add on public.traditions for insert to authenticated with check (private.has_perm('content.manage'));
create policy edit on public.traditions for update to authenticated using (private.has_perm('content.manage')) with check (private.has_perm('content.manage'));
create trigger record_version after insert or update or delete on public.traditions for each row execute function private.record_version();
create policy read on public.content_versions for select to authenticated using (private.has_perm('curriculum.manage'));
grant update on public.organization_settings to authenticated;
create policy edit on public.organization_settings for update to authenticated using (private.has_perm('settings.manage')) with check (private.has_perm('settings.manage'));

-- People --------------------------------------------------------------------
create policy read on public.profiles for select to authenticated using (id = (select auth.uid()) or private.has_perm('members.manage') or private.has_perm('groups.manage')
  or exists (select 1 from public.group_leaders l where l.user_id = profiles.id and l.status = 'approved' and private.in_group(l.group_id))
  or exists (select 1 from public.guardians g join public.children c using (family_id) where g.user_id = profiles.id and private.sees_child(c.id)));
grant update (full_name, phone) on public.profiles to authenticated;
create policy edit on public.profiles for update to authenticated using (id = (select auth.uid()) and kind = 'adult') with check (id = (select auth.uid()));
create policy read on public.permissions for select to authenticated using (true);
create policy read on public.roles for select to authenticated using (true);
create policy read on public.role_permissions for select to authenticated using (true);
create policy read on public.role_assignments for select to authenticated using (user_id = (select auth.uid()) or private.has_perm('roles.manage'));
grant insert, delete on public.role_assignments to authenticated;
create policy add on public.role_assignments for insert to authenticated with check (private.has_perm('roles.manage') and user_id <> (select auth.uid()) and exists (select 1 from public.profiles p where p.id = user_id and p.kind = 'adult'));
create policy remove on public.role_assignments for delete to authenticated using (private.has_perm('roles.manage') and user_id <> (select auth.uid()));

create policy read on public.families for select to authenticated using (private.guards_family(id) or private.has_perm('members.manage') or exists (select 1 from public.children c where c.family_id = families.id and private.sees_child(c.id)));
grant update (name) on public.families to authenticated;
create policy edit on public.families for update to authenticated using (private.guards_family(id)) with check (private.guards_family(id));
create policy read on public.guardians for select to authenticated using (private.guards_family(family_id) or private.has_perm('members.manage') or exists (select 1 from public.children c where c.family_id = guardians.family_id and private.sees_child(c.id)));
create policy read on public.children for select to authenticated using (private.sees_child(id));
grant update (first_name, last_name, birth_date, grade, photo_path) on public.children to authenticated;
create policy edit on public.children for update to authenticated using (private.guards_child(id)) with check (private.guards_child(id));

create policy read on public.child_health for select to authenticated using (private.guards_child(child_id) or (share_with_leaders and exists (
  select 1 from public.group_memberships m join public.group_leaders l on l.group_id = m.group_id
  where m.child_id = child_health.child_id and m.status = 'active' and l.user_id = (select auth.uid()) and l.status = 'approved' and l.can_view_health)));
grant insert, update on public.child_health to authenticated;
create policy add on public.child_health for insert to authenticated with check (private.guards_child(child_id));
create policy edit on public.child_health for update to authenticated using (private.guards_child(child_id)) with check (private.guards_child(child_id));
create policy read on public.emergency_contacts for select to authenticated using (private.guards_child(child_id) or private.leads_child(child_id));
grant insert, delete on public.emergency_contacts to authenticated;
create policy add on public.emergency_contacts for insert to authenticated with check (private.guards_child(child_id));
create policy remove on public.emergency_contacts for delete to authenticated using (private.guards_child(child_id));
create policy read on public.consent_records for select to authenticated using (private.guards_child(child_id) or private.leads_child(child_id) or private.has_perm('safety.review'));

-- Groups --------------------------------------------------------------------
create policy read on public.regions for select to authenticated using (true);
grant insert, update on public.regions to authenticated;
create policy add on public.regions for insert to authenticated with check (private.has_perm('groups.manage'));
create policy edit on public.regions for update to authenticated using (private.has_perm('groups.manage')) with check (private.has_perm('groups.manage'));
create policy read on public.groups for select to authenticated using (private.in_group(id) or private.has_perm('groups.manage')
  or exists (select 1 from public.group_leaders l where l.group_id = groups.id and l.user_id = (select auth.uid())));
grant update (name, description, city, state, latitude, longitude, meeting_place, meeting_schedule, level_ids, capacity, accepting_members) on public.groups to authenticated;
create policy edit on public.groups for update to authenticated using (private.manages_group(id)) with check (private.manages_group(id));
create function public.set_group_admin(p_group uuid, p_status text, p_region uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_perm('groups.manage') then raise exception 'Not allowed'; end if;
  update public.groups set status = p_status, region_id = p_region where id = p_group;
end $$;
create policy read on public.group_applications for select to authenticated using (applicant_id = (select auth.uid()) or private.has_perm('groups.manage'));
grant insert (applicant_id, group_name, city, state, description, assistant_leaders, expected_members, level_ids, meeting_schedule, contact_email, contact_phone, agreed_standards, agreed_safeguarding) on public.group_applications to authenticated;
create policy add on public.group_applications for insert to authenticated with check (applicant_id = (select auth.uid()) and private.is_adult());
create policy read on public.group_leaders for select to authenticated using (user_id = (select auth.uid()) or private.manages_group(group_id) or (status = 'approved' and private.in_group(group_id)));
create policy read on public.group_memberships for select to authenticated using (private.guards_child(child_id) or private.is_child(child_id) or private.manages_group(group_id));
create policy read on public.group_invitations for select to authenticated using (private.manages_group(group_id));
grant insert (group_id, note, created_by), delete on public.group_invitations to authenticated;
create policy add on public.group_invitations for insert to authenticated with check (private.manages_group(group_id) and created_by = (select auth.uid()));
create policy remove on public.group_invitations for delete to authenticated using (private.manages_group(group_id));
create policy read on public.level_history for select to authenticated using (private.sees_child(child_id));
create policy read on public.audit_logs for select to authenticated using (private.has_perm('audit.view'));

-- Progress -----------------------------------------------------------------
create policy read on public.badge_assignments for select to authenticated using (private.sees_child(child_id));
grant update (status) on public.badge_assignments to authenticated;
create policy withdraw on public.badge_assignments for update to authenticated using (private.leads_child(child_id) and status in ('in_progress','ready')) with check (status = 'withdrawn' and private.leads_child(child_id));
create policy read on public.badge_requirement_completions for select to authenticated using (exists (select 1 from public.badge_assignments a where a.id = assignment_id));
create policy read on public.earned_badges for select to authenticated using (private.sees_child(child_id) or private.has_perm('shop.manage'));
create policy read on public.guidebook_progress for select to authenticated using (private.sees_child(child_id));
grant insert (child_id, section_id), delete on public.guidebook_progress to authenticated;
create policy add on public.guidebook_progress for insert to authenticated with check (private.is_child(child_id) or private.guards_child(child_id));
create policy remove on public.guidebook_progress for delete to authenticated using (private.is_child(child_id) or private.guards_child(child_id));
create policy read on public.journal_entries for select to authenticated using (private.is_child(child_id) or private.guards_child(child_id) or (share_with_leader and private.leads_child(child_id)));
grant insert, update (title, body, entry_date, season, share_with_leader), delete on public.journal_entries to authenticated;
create policy add on public.journal_entries for insert to authenticated with check (private.is_child(child_id) or private.guards_child(child_id));
create policy edit on public.journal_entries for update to authenticated using (private.is_child(child_id) or private.guards_child(child_id)) with check (private.is_child(child_id) or private.guards_child(child_id));
create policy remove on public.journal_entries for delete to authenticated using (private.is_child(child_id) or private.guards_child(child_id));

-- Activity -----------------------------------------------------------------
create policy read on public.events for select using (case when group_id is null then is_public or (select auth.uid()) is not null else private.in_group(group_id) end);
create policy read on public.posts for select using (case when group_id is null then is_public or (select auth.uid()) is not null else private.in_group(group_id) end);
create policy read on public.service_projects for select to authenticated using (group_id is null or private.in_group(group_id));
do $$ declare t text; begin
  foreach t in array array['events','posts','service_projects'] loop
    execute format('grant insert, update on public.%I to authenticated', t);
    execute format('create policy add on public.%1$I for insert to authenticated with check (case when group_id is null then private.has_perm(''content.manage'') else private.manages_group(group_id) end)', t);
    execute format('create policy edit on public.%1$I for update to authenticated using (case when group_id is null then private.has_perm(''content.manage'') else private.manages_group(group_id) end) with check (case when group_id is null then private.has_perm(''content.manage'') else private.manages_group(group_id) end)', t);
  end loop;
end $$;
grant delete on public.posts to authenticated;
create policy remove on public.posts for delete to authenticated using (case when group_id is null then private.has_perm('content.manage') else private.manages_group(group_id) end);
create policy read on public.event_registrations for select to authenticated using (private.guards_child(child_id) or private.is_child(child_id) or private.manages_event(event_id));
create policy read on public.attendance for select to authenticated using (private.guards_child(child_id) or private.is_child(child_id) or private.manages_event(event_id));

create policy read on public.photo_albums for select to authenticated using (private.in_group(group_id));
grant insert, delete on public.photo_albums to authenticated;
create policy add on public.photo_albums for insert to authenticated with check (private.manages_group(group_id));
create policy remove on public.photo_albums for delete to authenticated using (private.manages_group(group_id));
-- The album check comes first so a leader can read back a row being inserted.
create policy read on public.photos for select to authenticated using (exists (select 1 from public.photo_albums a where a.id = album_id and private.manages_group(a.group_id)) or private.sees_photo(id));
grant insert, delete on public.photos to authenticated;
create policy add on public.photos for insert to authenticated with check (exists (select 1 from public.photo_albums a where a.id = album_id and private.manages_group(a.group_id) and split_part(path, '/', 1) = a.group_id::text));
create policy remove on public.photos for delete to authenticated using (exists (select 1 from public.photo_albums a where a.id = album_id and private.manages_group(a.group_id)));
create policy read on public.photo_children for select to authenticated using (private.guards_child(child_id) or private.leads_child(child_id));
grant insert, delete on public.photo_children to authenticated;
create policy add on public.photo_children for insert to authenticated with check (private.leads_child(child_id) and private.has_consent(child_id, 'group_photos') and exists (select 1 from public.photos p join public.photo_albums a on a.id = p.album_id where p.id = photo_id and private.manages_group(a.group_id)));
create policy remove on public.photo_children for delete to authenticated using (private.leads_child(child_id));

create policy read on public.communication_channels for select to authenticated using (private.reads_channel(id));
create policy read on public.messages for select to authenticated using (private.reads_channel(channel_id) and (status = 'visible' or author_id = (select auth.uid()) or private.moderates_channel(channel_id) or (author_child_id is not null and private.guards_child(author_child_id))));
grant insert (channel_id, body) on public.messages to authenticated;
create policy add on public.messages for insert to authenticated with check (private.reads_channel(channel_id));
create policy read on public.moderation_reports for select to authenticated using (reporter_id = (select auth.uid()) or private.has_perm('safety.review'));
grant insert (group_id, message_id, photo_id, reason), update (status, resolution, resolved_by, resolved_at) on public.moderation_reports to authenticated;
create policy add on public.moderation_reports for insert to authenticated with check (reporter_id = (select auth.uid()) and (group_id is null or private.in_group(group_id)));
create policy edit on public.moderation_reports for update to authenticated using (private.has_perm('safety.review')) with check (private.has_perm('safety.review'));

create policy read on public.service_submissions for select to authenticated using (private.guards_family(family_id) or (child_id is not null and private.is_child(child_id)) or private.manages_group(group_id));
grant insert (family_id, child_id, volunteer_name, group_id, project_id, project_name, category, served_on, hours, description, document_path), delete on public.service_submissions to authenticated;
create policy add on public.service_submissions for insert to authenticated with check (private.guards_family(family_id) and private.in_group(group_id) and (child_id is null or exists (select 1 from public.children c where c.id = child_id and c.family_id = service_submissions.family_id)));
create policy remove on public.service_submissions for delete to authenticated using (private.guards_family(family_id) and status = 'pending');
create policy read on public.notifications for select to authenticated using (user_id = (select auth.uid()));
grant update (read_at) on public.notifications to authenticated;
create policy edit on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Commerce: clients never write orders, subscriptions or payments. ------------
create policy own on public.cart_items for all to authenticated using (user_id = (select auth.uid()) and private.is_adult()) with check (user_id = (select auth.uid()) and private.is_adult());
grant insert (variant_id, earned_badge_id, quantity), update (quantity), delete on public.cart_items to authenticated;
create policy read on public.orders for select to authenticated using (user_id = (select auth.uid()) or private.has_perm('shop.manage'));
create policy read on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy read on public.subscriptions for select to authenticated using (user_id = (select auth.uid()) or private.has_perm('shop.manage'));
create policy read on public.payments for select to authenticated using (user_id = (select auth.uid()) or private.has_perm('shop.manage'));

-- Awards --------------------------------------------------------------------
create policy read on public.award_applications for select to authenticated using (private.sees_child(child_id) or private.has_perm('awards.review'));
create policy read on public.award_evidence for select to authenticated using (exists (select 1 from public.award_applications a where a.id = application_id));
create policy read on public.award_reviews for select to authenticated using (private.has_perm('awards.review'));
create policy read on public.certificates for select to authenticated using (private.sees_child(child_id) or private.has_perm('awards.review'));
create policy read on public.data_requests for select to authenticated using (requested_by = (select auth.uid()) or private.has_perm('safety.review'));
grant insert (child_id, kind, note), update (status, completed_at) on public.data_requests to authenticated;
create policy add on public.data_requests for insert to authenticated with check (requested_by = (select auth.uid()) and private.guards_child(child_id));
create policy edit on public.data_requests for update to authenticated using (private.has_perm('safety.review')) with check (private.has_perm('safety.review'));

-- Audit and housekeeping ------------------------------------------------------
create function private.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end; o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
begin
  -- Record which columns changed; keep health text and contact details out of the log.
  insert into public.audit_logs (actor_id, action, table_name, row_id, changes) values (auth.uid(), tg_op, tg_table_name, coalesce(n, o)->>coalesce(tg_argv[0], 'id'),
    case when tg_op = 'UPDATE' then (select jsonb_object_agg(key, case when key in ('status','role','level_id','can_view_health','region_id','revoked_at') then jsonb_build_array(o->key, value) else 'true'::jsonb end) from jsonb_each(n) where value is distinct from o->key) end);
  return null;
end $$;
create function private.touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['children','group_leaders','group_memberships','groups','role_assignments','consent_records','earned_badges','group_applications','orders','award_applications','moderation_reports','data_requests','photos'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function private.audit()', t);
  end loop;
  create trigger audit after insert or update or delete on public.child_health for each row execute function private.audit('child_id');
  for t in select table_name from information_schema.columns where table_schema = 'public' and column_name = 'updated_at' and table_name in (select tablename from pg_tables where schemaname = 'public') loop
    execute format('create trigger touch before update on public.%I for each row execute function private.touch()', t);
  end loop;
end $$;

-- Function access: nothing is callable unless listed.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public;
grant execute on all functions in schema public to authenticated, service_role;
grant execute on function private.has_perm, private.is_adult, private.guards_family, private.guards_child, private.is_child, private.leads_child, private.sees_child, private.in_group,
  private.manages_group, private.has_consent, private.sees_photo, private.reads_channel, private.moderates_channel, private.manages_event, private.is_leader to anon, authenticated;

-- Storage -------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('group-photos','group-photos', false, 10485760, array['image/jpeg','image/png','image/webp']),
  ('child-photos','child-photos', false, 5242880, array['image/jpeg','image/png','image/webp']),
  ('service-docs','service-docs', false, 10485760, array['image/jpeg','image/png','application/pdf']),
  ('catalog','catalog', true, 5242880, array['image/jpeg','image/png','image/webp']);
create function private.path_id(p text) returns uuid language plpgsql immutable set search_path = '' as $$
begin return split_part(p, '/', 1)::uuid; exception when others then return null; end $$;
grant execute on function private.path_id to authenticated, anon;
create policy "group photos read" on storage.objects for select to authenticated using (bucket_id = 'group-photos' and (private.manages_group(private.path_id(name)) or exists (select 1 from public.photos p where p.path = name)));
create policy "group photos add" on storage.objects for insert to authenticated with check (bucket_id = 'group-photos' and private.manages_group(private.path_id(name)));
create policy "group photos remove" on storage.objects for delete to authenticated using (bucket_id = 'group-photos' and private.manages_group(private.path_id(name)));
create policy "child photos read" on storage.objects for select to authenticated using (bucket_id = 'child-photos' and private.sees_child(private.path_id(name)));
create policy "child photos add" on storage.objects for insert to authenticated with check (bucket_id = 'child-photos' and private.guards_child(private.path_id(name)));
create policy "child photos remove" on storage.objects for delete to authenticated using (bucket_id = 'child-photos' and private.guards_child(private.path_id(name)));
create policy "service docs read" on storage.objects for select to authenticated using (bucket_id = 'service-docs' and (private.guards_family(private.path_id(name)) or exists (select 1 from public.service_submissions s where s.document_path = name)));
create policy "service docs add" on storage.objects for insert to authenticated with check (bucket_id = 'service-docs' and private.guards_family(private.path_id(name)));
create policy "catalog add" on storage.objects for insert to authenticated with check (bucket_id = 'catalog' and (private.has_perm('shop.manage') or private.has_perm('curriculum.manage')));
