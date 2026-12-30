-- The leaders' badge log: one entry for each meeting, with who came, the badge worked on, who earned it and the leader's notes.
create table public.badge_meetings (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  met_on date not null check (met_on between '2000-01-01' and '2100-01-01'),
  badge_id uuid references public.badges on delete restrict, stage text check (stage in ('discover','develop','master')),
  notes text not null default '' check (length(notes) <= 5000),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check ((badge_id is null) = (stage is null))
);
create index on public.badge_meetings (group_id, met_on desc); create index on public.badge_meetings (badge_id); create index on public.badge_meetings (created_by);
create table public.badge_meeting_children (
  meeting_id uuid not null references public.badge_meetings on delete cascade,
  child_id uuid not null references public.children on delete cascade,
  attended boolean not null default false,
  earned boolean not null default false, -- the badge itself is kept in earned_badges, as always
  primary key (meeting_id, child_id)
);
create index on public.badge_meeting_children (child_id);
create trigger touch before update on public.badge_meetings for each row execute function private.touch();

-- Read by the people who run the group. A family can read only their own child's marks, never the notes. All changes go through the function below.
alter table public.badge_meetings enable row level security; alter table public.badge_meeting_children enable row level security;
revoke all on public.badge_meetings, public.badge_meeting_children from anon, authenticated;
grant select, delete on public.badge_meetings to authenticated; grant select on public.badge_meeting_children to authenticated;
grant all on public.badge_meetings, public.badge_meeting_children to service_role;
create policy read on public.badge_meetings for select to authenticated using (private.manages_group(group_id));
create policy remove on public.badge_meetings for delete to authenticated using (private.leads_group(group_id));
create policy read on public.badge_meeting_children for select to authenticated using (private.guards_child(child_id) or exists (select 1 from public.badge_meetings m where m.id = meeting_id));

/* Saves one meeting. A child ticked as having earned the badge gets it officially: the leader is saying all its work is done,
   so the work is marked done and the stage approved by the same rules as on the Badge Management page. */
create function public.save_badge_meeting(p_id uuid, p_group uuid, p_met_on date, p_badge uuid, p_stage text, p_notes text, p_attended uuid[], p_earned uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare m public.badge_meetings; k uuid; r uuid; a public.badge_assignments; n uuid; e uuid; who text;
begin
  if not private.leads_group(p_group) then raise exception 'Only this group''s leaders can keep its badge log'; end if;
  if p_met_on > current_date + 1 then raise exception 'The meeting date is in the future'; end if;
  if p_badge is null and cardinality(p_earned) > 0 then raise exception 'Choose the badge that was earned'; end if;
  if p_id is null then
    if p_badge is not null and not exists (select 1 from public.badges where id = p_badge and status = 'published') then raise exception 'That badge is not available'; end if;
    insert into public.badge_meetings (group_id, met_on, badge_id, stage, notes, created_by) values (p_group, p_met_on, p_badge, p_stage, p_notes, auth.uid()) returning * into m;
  else
    select * into m from public.badge_meetings where id = p_id and group_id = p_group for update;
    if not found then raise exception 'That meeting is no longer in the log'; end if;
    if (m.badge_id is distinct from p_badge or m.stage is distinct from p_stage) and exists (select 1 from public.badge_meeting_children where meeting_id = m.id and earned) then
      raise exception 'A child has already earned this badge here, so the badge cannot be changed. Add another meeting instead'; end if;
    if m.badge_id is distinct from p_badge and p_badge is not null and not exists (select 1 from public.badges where id = p_badge and status = 'published') then raise exception 'That badge is not available'; end if;
    update public.badge_meetings set met_on = p_met_on, badge_id = p_badge, stage = p_stage, notes = p_notes where id = m.id returning * into m;
  end if;
  for k in select distinct x from unnest(p_attended || p_earned) x loop
    if not private.child_in_group(k, p_group) and not exists (select 1 from public.badge_meeting_children where meeting_id = m.id and child_id = k) then raise exception 'One of these children is not in this group'; end if;
  end loop;
  update public.badge_meeting_children set attended = child_id = any (p_attended) where meeting_id = m.id;
  insert into public.badge_meeting_children (meeting_id, child_id, attended) select distinct m.id, x, x = any (p_attended) from unnest(p_attended || p_earned) x on conflict do nothing;

  foreach k in array p_earned loop
    -- A badge is earned once. Somebody who already has it keeps the first date.
    continue when exists (select 1 from public.earned_badges where child_id = k and badge_id = p_badge and stage = p_stage);
    select first_name into who from public.children where id = k;
    begin
      select * into a from public.badge_assignments where child_id = k and badge_id = p_badge and stage = p_stage and status in ('in_progress','ready');
      if not found then n := public.assign_badge(k, p_badge, p_stage); select * into a from public.badge_assignments where id = n; end if;
      for r in select q.id from public.badge_requirements q where q.badge_id = p_badge and q.stage = p_stage and not q.retired and (q.level_id is null or q.level_id = a.level_id)
        and not exists (select 1 from public.badge_requirement_completions c where c.assignment_id = a.id and c.requirement_id = q.id) loop perform public.record_requirement(a.id, r, true); end loop;
      e := public.approve_badge(a.id);
    exception when raise_exception then raise exception '%: %', who, sqlerrm; end;
    update public.earned_badges set earned_on = p_met_on where id = e;
    update public.badge_meeting_children set earned = true where meeting_id = m.id and child_id = k;
  end loop;
  delete from public.badge_meeting_children where meeting_id = m.id and not attended and not earned;
  return m.id;
end $$;
create function private.child_in_group(c uuid, g uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.group_memberships where child_id = c and group_id = g and status = 'active') $$;
revoke all on function private.child_in_group(uuid, uuid) from public, anon, authenticated;
revoke all on function public.save_badge_meeting(uuid, uuid, date, uuid, text, text, uuid[], uuid[]) from public, anon;
grant execute on function public.save_badge_meeting(uuid, uuid, date, uuid, text, text, uuid[], uuid[]) to authenticated;
