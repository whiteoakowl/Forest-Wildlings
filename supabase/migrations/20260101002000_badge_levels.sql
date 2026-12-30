-- Badges are earned at the Forest Wildlings levels. They used to have three stages (Discover, Develop, Master) that were the same for everybody.
-- Now each badge has work for each level it is open to. A child earns it at their own level, and can earn it again at the next one.
alter table public.earned_badges add column level_id smallint references public.levels;
update public.earned_badges e set level_id = coalesce((select a.level_id from public.badge_assignments a where a.child_id = e.child_id and a.badge_id = e.badge_id and a.stage = e.stage and a.status = 'approved' limit 1), c.level_id) from public.children c where c.id = e.child_id;
update public.badge_assignments a set level_id = c.level_id from public.children c where c.id = a.child_id and a.level_id is null;
-- Anybody part-way through more than one old stage keeps the furthest one. The marks on the others are not lost, only closed.
update public.badge_assignments a set status = 'withdrawn' where a.status in ('in_progress', 'ready') and exists (select 1 from public.badge_assignments b
  where b.child_id = a.child_id and b.badge_id = a.badge_id and b.level_id = a.level_id and b.id <> a.id and b.status <> 'withdrawn' and (b.status = 'approved' or (b.created_at, b.id) > (a.created_at, a.id)));
do $$ begin
  if exists (select 1 from public.earned_badges group by child_id, badge_id, level_id having count(*) > 1) then raise exception 'Some children earned one badge at several stages. Decide by hand which level each belongs to first.'; end if;
end $$;
alter table public.earned_badges alter column level_id set not null, drop column stage, add constraint earned_badges_once unique (child_id, badge_id, level_id);
create index on public.earned_badges (level_id);
drop index public.assignment_once;
alter table public.badge_assignments alter column level_id set not null, drop column stage;
create unique index assignment_once on public.badge_assignments (child_id, badge_id, level_id) where status <> 'withdrawn';
alter table public.badge_meetings drop column stage;

create or replace function private.work_left(a public.badge_assignments) returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.badge_requirements r where r.badge_id = a.badge_id and not r.retired and (r.level_id is null or r.level_id = a.level_id)
    and not exists (select 1 from public.badge_requirement_completions c where c.assignment_id = a.id and c.requirement_id = r.id) $$;

drop function public.assign_badge(uuid, uuid, text);
create function public.assign_badge(p_child uuid, p_badge uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare a uuid; lvl smallint; b public.badges;
begin
  if not private.leads_child(p_child) then raise exception 'Only this child''s leader can assign badges'; end if;
  select level_id into lvl from public.children where id = p_child;
  select * into b from public.badges where id = p_badge and status = 'published';
  if not found then raise exception 'This badge is not available'; end if;
  if lvl is null or not lvl = any (b.level_ids) then raise exception 'This badge is not open to this child''s level'; end if;
  if not exists (select 1 from public.badge_requirements r where r.badge_id = p_badge and not r.retired and (r.level_id is null or r.level_id = lvl)) then raise exception 'This badge has no work for this child''s level yet'; end if;
  insert into public.badge_assignments (child_id, badge_id, assigned_by, level_id) values (p_child, p_badge, auth.uid(), lvl) returning id into a;
  return a;
exception when unique_violation then raise exception 'This child already has this badge at their level';
end $$;
revoke all on function public.assign_badge(uuid, uuid) from public, anon;
grant execute on function public.assign_badge(uuid, uuid) to authenticated;

create or replace function public.record_requirement(p_assignment uuid, p_requirement uuid, p_done boolean) returns void language plpgsql security definer set search_path = '' as $$
declare a public.badge_assignments;
begin
  select * into a from public.badge_assignments where id = p_assignment for update;
  if not found or not private.leads_child(a.child_id) then raise exception 'Only this child''s leader can record progress'; end if;
  if a.status not in ('in_progress','ready') then raise exception 'This badge is closed'; end if;
  if not exists (select 1 from public.badge_requirements where id = p_requirement and badge_id = a.badge_id and (level_id is null or level_id = a.level_id)) then raise exception 'Requirement does not belong to this badge'; end if;
  if p_done then
    insert into public.badge_requirement_completions (assignment_id, requirement_id, recorded_by) values (p_assignment, p_requirement, auth.uid()) on conflict do nothing;
  else
    delete from public.badge_requirement_completions where assignment_id = p_assignment and requirement_id = p_requirement;
  end if;
  update public.badge_assignments set status = case when private.work_left(a) = 0 then 'ready' else 'in_progress' end where id = a.id;
end $$;

create or replace function public.approve_badge(p_assignment uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare a public.badge_assignments; e uuid;
begin
  select * into a from public.badge_assignments where id = p_assignment for update;
  if not found or not private.leads_child(a.child_id) then raise exception 'Only this child''s leader can approve badges'; end if;
  if a.status <> 'ready' then raise exception 'Every requirement must be complete first'; end if;
  update public.badge_assignments set status = 'approved' where id = a.id;
  insert into public.earned_badges (child_id, badge_id, level_id, badge_name, requirements_snapshot, group_id, group_name, approved_by)
    select a.child_id, a.badge_id, a.level_id, b.name,
      (select jsonb_agg(r.body order by r.position) from public.badge_requirements r join public.badge_requirement_completions c on c.requirement_id = r.id where c.assignment_id = a.id),
      g.id, g.name, auth.uid()
    from public.badges b left join public.group_memberships m on m.child_id = a.child_id and m.status = 'active'
      left join public.groups g on g.id = m.group_id where b.id = a.badge_id returning id into e;
  return e;
end $$;
create or replace function private.badge_certificate() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.certificates (child_id, kind, title, detail, source_id) values (new.child_id, 'badge', new.badge_name, (select name from public.levels where id = new.level_id) || ' level', new.id); return null; end $$;

drop function public.save_badge_meeting(uuid, uuid, date, uuid, text, text, uuid[], uuid[]);
create function public.save_badge_meeting(p_id uuid, p_group uuid, p_met_on date, p_badge uuid, p_notes text, p_attended uuid[], p_earned uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare m public.badge_meetings; k uuid; r uuid; a public.badge_assignments; n uuid; e uuid; who text; lvl smallint;
begin
  if not private.leads_group(p_group) then raise exception 'Only this group''s leaders can keep its badge log'; end if;
  if p_met_on > current_date + 1 then raise exception 'The meeting date is in the future'; end if;
  if p_badge is null and cardinality(p_earned) > 0 then raise exception 'Choose the badge that was earned'; end if;
  if p_id is null then
    if p_badge is not null and not exists (select 1 from public.badges where id = p_badge and status = 'published') then raise exception 'That badge is not available'; end if;
    insert into public.badge_meetings (group_id, met_on, badge_id, notes, created_by) values (p_group, p_met_on, p_badge, p_notes, auth.uid()) returning * into m;
  else
    select * into m from public.badge_meetings where id = p_id and group_id = p_group for update;
    if not found then raise exception 'That meeting is no longer in the log'; end if;
    if m.badge_id is distinct from p_badge and exists (select 1 from public.badge_meeting_children where meeting_id = m.id and earned) then
      raise exception 'A child has already earned this badge here, so the badge cannot be changed. Add another meeting instead'; end if;
    if m.badge_id is distinct from p_badge and p_badge is not null and not exists (select 1 from public.badges where id = p_badge and status = 'published') then raise exception 'That badge is not available'; end if;
    update public.badge_meetings set met_on = p_met_on, badge_id = p_badge, notes = p_notes where id = m.id returning * into m;
  end if;
  for k in select distinct x from unnest(p_attended || p_earned) x loop
    if not private.child_in_group(k, p_group) and not exists (select 1 from public.badge_meeting_children where meeting_id = m.id and child_id = k) then raise exception 'One of these children is not in this group'; end if;
  end loop;
  update public.badge_meeting_children set attended = child_id = any (p_attended) where meeting_id = m.id;
  insert into public.badge_meeting_children (meeting_id, child_id, attended) select distinct m.id, x, x = any (p_attended) from unnest(p_attended || p_earned) x on conflict do nothing;

  foreach k in array p_earned loop
    -- Each child earns it at their own level, once. Somebody who already has it keeps the first date.
    select first_name, level_id into who, lvl from public.children where id = k;
    continue when exists (select 1 from public.earned_badges where child_id = k and badge_id = p_badge and level_id = lvl);
    begin
      select * into a from public.badge_assignments where child_id = k and badge_id = p_badge and level_id = lvl and status in ('in_progress','ready');
      if not found then n := public.assign_badge(k, p_badge); select * into a from public.badge_assignments where id = n; end if;
      for r in select q.id from public.badge_requirements q where q.badge_id = p_badge and not q.retired and (q.level_id is null or q.level_id = a.level_id)
        and not exists (select 1 from public.badge_requirement_completions c where c.assignment_id = a.id and c.requirement_id = q.id) loop perform public.record_requirement(a.id, r, true); end loop;
      e := public.approve_badge(a.id);
    exception when raise_exception then raise exception '%: %', who, sqlerrm; end;
    update public.earned_badges set earned_on = p_met_on where id = e;
    update public.badge_meeting_children set earned = true where meeting_id = m.id and child_id = k;
  end loop;
  delete from public.badge_meeting_children where meeting_id = m.id and not attended and not earned;
  return m.id;
end $$;
revoke all on function public.save_badge_meeting(uuid, uuid, date, uuid, text, uuid[], uuid[]) from public, anon;
grant execute on function public.save_badge_meeting(uuid, uuid, date, uuid, text, uuid[], uuid[]) to authenticated;

-- The requirement lists stay public, as they were, now that they are listed by level. Activities, instructions and documents stay for people who are signed in.
drop policy read on public.badge_requirements;
create policy read on public.badge_requirements for select using (exists (select 1 from public.badges b where b.id = badge_id)
  and ((kind = 'requirement' and details = '' and file_path is null) or auth.uid() is not null));
alter table public.badge_requirements drop column stage;

-- One guidebook for each level. The leaders' chapters live in it too, and only leaders and headquarters see them, as before.
alter table public.guidebook_sections add column for_leaders boolean not null default false;
drop policy read on public.guidebook_sections;
create policy read on public.guidebook_sections for select to authenticated using (exists (select 1 from public.guidebooks g where g.id = guidebook_id)
  and (not for_leaders or private.is_leader() or private.has_perm('curriculum.manage')));
-- The book editor can say who a chapter is for.
create or replace function public.publish_book(p_book uuid, p_version integer) returns void language plpgsql set search_path = '' as $$
declare d public.guidebook_drafts; n int; gone int;
begin
  select * into d from public.guidebook_drafts where guidebook_id = p_book and version = p_version for update;
  if d is null then raise exception 'Someone else changed this book. Open it again to see their work.'; end if;
  if d.base <> private.book_state(p_book) then raise exception 'A chapter was changed outside this draft. Throw the draft away from the book’s page, then make your changes again.'; end if;
  if jsonb_array_length(d.data) = 0 then raise exception 'A book needs at least one chapter.'; end if;
  select count(*) into n from public.guidebook_sections s where s.guidebook_id = p_book and not exists (select 1 from jsonb_array_elements(d.data) c where c->>'id' = s.id::text);
  if n > 0 then
    delete from public.guidebook_sections s where s.guidebook_id = p_book and not exists (select 1 from jsonb_array_elements(d.data) c where c->>'id' = s.id::text);
    get diagnostics gone = row_count;
    if gone < n then raise exception 'You do not have permission to delete chapters. Put the missing chapter back with Undo.'; end if;
  end if;
  update public.guidebook_sections s set title = c.v->>'title', body = c.v->>'body', position = c.o, for_leaders = coalesce((c.v->>'leaders')::boolean, s.for_leaders) from jsonb_array_elements(d.data) with ordinality c(v, o)
    where s.guidebook_id = p_book and s.id::text = c.v->>'id' and (s.title, s.body, s.position::int, s.for_leaders) is distinct from (c.v->>'title', c.v->>'body', c.o::int, coalesce((c.v->>'leaders')::boolean, s.for_leaders));
  insert into public.guidebook_sections (guidebook_id, position, kind, title, body, for_leaders) select p_book, c.o, 'chapter', c.v->>'title', c.v->>'body', coalesce((c.v->>'leaders')::boolean, false) from jsonb_array_elements(d.data) with ordinality c(v, o)
    where not exists (select 1 from public.guidebook_sections s where s.guidebook_id = p_book and s.id::text = c.v->>'id');
  update public.guidebook_drafts set waiting = false, version = version + 1, updated_by = auth.uid(), updated_at = now() where guidebook_id = p_book;
end $$;

-- Badge booklets have a page for the Woodland Elders too. Groups and events are still for the children's levels only, and an Elder still gets no access to children.
create or replace function private.known_levels() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.level_ids) x where not exists (select 1 from public.levels where id = x and (audience = 'youth' or tg_table_name = 'badges'))) then raise foreign_key_violation using message = 'Unknown level'; end if;
  return new;
end $$;
