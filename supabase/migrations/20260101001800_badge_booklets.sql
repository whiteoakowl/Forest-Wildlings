-- Badge booklets: each badge holds its own work, for every level or for one, with documents to download.
-- Finishing a badge asks for the shared work and the work of the child's own level, nothing else.
alter table public.badge_requirements
  add column kind text not null default 'requirement' check (kind in ('requirement', 'activity', 'assignment', 'document')),
  add column level_id smallint references public.levels, -- null = for every level of the badge
  add column details text not null default '' check (length(details) <= 5000),
  add column file_path text check (file_path ~ '^[0-9a-f-]{36}\.(pdf|docx|jpg)$'),
  add column file_name text check (length(file_name) between 1 and 200),
  add constraint file_has_name check ((file_path is null) = (file_name is null)),
  add constraint document_has_file check (kind <> 'document' or file_path is not null);
create index on public.badge_requirements (level_id);

-- The level the child was at when the badge was given, so moving up does not change work already under way.
alter table public.badge_assignments add column level_id smallint references public.levels;
update public.badge_assignments a set level_id = c.level_id from public.children c where c.id = a.child_id;
create index on public.badge_assignments (level_id);

create function private.work_left(a public.badge_assignments) returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.badge_requirements r where r.badge_id = a.badge_id and r.stage = a.stage and not r.retired and (r.level_id is null or r.level_id = a.level_id)
    and not exists (select 1 from public.badge_requirement_completions c where c.assignment_id = a.id and c.requirement_id = r.id) $$;
revoke all on function private.work_left(public.badge_assignments) from public, anon, authenticated;

create or replace function public.assign_badge(p_child uuid, p_badge uuid, p_stage text) returns uuid language plpgsql security definer set search_path = '' as $$
declare a uuid; lvl smallint; b public.badges;
begin
  if not private.leads_child(p_child) then raise exception 'Only this child''s leader can assign badges'; end if;
  select level_id into lvl from public.children where id = p_child;
  select * into b from public.badges where id = p_badge and status = 'published';
  if not found then raise exception 'This badge has no such stage'; end if;
  if lvl is null or not lvl = any (b.level_ids) then raise exception 'This badge is not open to this child''s level'; end if;
  if not exists (select 1 from public.badge_requirements r where r.badge_id = p_badge and r.stage = p_stage and not r.retired and (r.level_id is null or r.level_id = lvl)) then raise exception 'This badge has no such stage'; end if;
  insert into public.badge_assignments (child_id, badge_id, stage, assigned_by, level_id) values (p_child, p_badge, p_stage, auth.uid(), lvl) returning id into a;
  return a;
exception when unique_violation then raise exception 'This badge stage is already assigned';
end $$;

create or replace function public.record_requirement(p_assignment uuid, p_requirement uuid, p_done boolean) returns void language plpgsql security definer set search_path = '' as $$
declare a public.badge_assignments;
begin
  select * into a from public.badge_assignments where id = p_assignment for update;
  if not found or not private.leads_child(a.child_id) then raise exception 'Only this child''s leader can record progress'; end if;
  if a.status not in ('in_progress','ready') then raise exception 'This badge is closed'; end if;
  if not exists (select 1 from public.badge_requirements where id = p_requirement and badge_id = a.badge_id and stage = a.stage and (level_id is null or level_id = a.level_id)) then raise exception 'Requirement does not belong to this badge'; end if;
  if p_done then
    insert into public.badge_requirement_completions (assignment_id, requirement_id, recorded_by) values (p_assignment, p_requirement, auth.uid()) on conflict do nothing;
  else
    delete from public.badge_requirement_completions where assignment_id = p_assignment and requirement_id = p_requirement;
  end if;
  update public.badge_assignments set status = case when private.work_left(a) = 0 then 'ready' else 'in_progress' end where id = a.id;
end $$;

-- When a booklet changes, badges under way are counted again, so nothing is approved with new work undone.
create function private.booklet_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.badge_assignments a set status = n.status
    from (select x.id, case when private.work_left(x) = 0 and exists (select 1 from public.badge_requirement_completions c where c.assignment_id = x.id) then 'ready' else 'in_progress' end as status
      from public.badge_assignments x where x.badge_id = new.badge_id and x.status in ('in_progress','ready')) n
    where n.id = a.id and n.status <> a.status;
  return null;
end $$;
create trigger booklet_changed after insert or update on public.badge_requirements for each row execute function private.booklet_changed();

-- The ages of a badge follow the levels that are ticked.
create function private.badge_ages() returns trigger language plpgsql set search_path = '' as $$
begin
  if cardinality(new.level_ids) = 0 then raise exception 'Choose at least one level'; end if;
  select min(l.min_age), max(l.max_age) into new.min_age, new.max_age from public.levels l where l.id = any (new.level_ids);
  return new;
end $$;
create trigger badge_ages before insert or update of level_ids on public.badges for each row execute function private.badge_ages();

-- The short list of requirements stays public, as before. The new level work, instructions and documents are for people who are signed in.
drop policy read on public.badge_requirements;
create policy read on public.badge_requirements for select using (exists (select 1 from public.badges b where b.id = badge_id)
  and ((kind = 'requirement' and level_id is null and details = '' and file_path is null) or auth.uid() is not null));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('booklet-files', 'booklet-files', false, 15728640,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg']) on conflict do nothing;
create policy "booklet files read" on storage.objects for select to authenticated using (bucket_id = 'booklet-files'
  and (private.has_perm('curriculum.manage') or exists (select 1 from public.badge_requirements r where r.file_path = objects.name and not r.retired)));
create policy "booklet files add" on storage.objects for insert to authenticated with check (bucket_id = 'booklet-files' and private.has_perm('curriculum.manage'));

-- Badge workbooks are now called badge booklets.
update public.guidebooks set title = replace(title, 'Badge Workbook', 'Badge Booklet') where kind = 'badge_workbook';
update public.guidebook_sections s set title = replace(s.title, 'use this workbook', 'use this booklet') from public.guidebooks g where g.id = s.guidebook_id and g.kind = 'badge_workbook' and s.title like '%use this workbook%';
update public.guidebook_sections s set body = replace(s.body, 'Use the workbook prompts', 'Use the badge booklet prompts') from public.guidebooks g where g.id = s.guidebook_id and g.kind = 'leader_manual' and s.body like '%Use the workbook prompts%';
update public.guidebook_drafts d set data = replace(replace(d.data::text, 'use this workbook', 'use this booklet'), 'Use the workbook prompts', 'Use the badge booklet prompts')::jsonb where d.data::text ~ 'se (this|the) workbook';
