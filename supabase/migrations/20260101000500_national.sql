-- Phase 8: traditions, Forest Master Award, certificates, data requests.
create table public.traditions (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
  season text not null, month smallint not null check (month between 1 and 12), summary text not null, description text not null,
  position smallint not null default 0, updated_at timestamptz not null default now()
);
create table public.award_requirements (
  id smallint primary key, title text not null, description text not null, evidence text not null, updated_at timestamptz not null default now()
);
create table public.award_applications (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  capstone_title text not null default '', capstone_summary text not null default '',
  status text not null default 'working' check (status in ('working','submitted','presentation','awarded','returned')),
  presentation_at timestamptz, submitted_at timestamptz, awarded_on date, panel_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index on public.award_applications (child_id);
create table public.award_evidence (
  application_id uuid not null references public.award_applications on delete cascade,
  requirement_id smallint not null references public.award_requirements on delete restrict,
  statement text not null default '',
  verified_by uuid references public.profiles on delete set null, verified_at timestamptz,
  primary key (application_id, requirement_id)
);
create table public.award_reviews (
  application_id uuid not null references public.award_applications on delete cascade,
  reviewer_id uuid not null references public.profiles on delete cascade default auth.uid(),
  decision text not null check (decision in ('award','return')), comments text not null,
  created_at timestamptz not null default now(), primary key (application_id, reviewer_id)
);
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default 'FWC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  child_id uuid not null references public.children on delete cascade,
  kind text not null check (kind in ('badge','service','level','forest_master')),
  title text not null, detail text not null default '', issued_on date not null default current_date, source_id uuid,
  unique (child_id, kind, source_id)
);
create table public.data_requests (
  id uuid primary key default gen_random_uuid(),
  child_id uuid references public.children on delete set null,
  requested_by uuid references public.profiles on delete set null default auth.uid(),
  kind text not null check (kind in ('export','delete')), note text not null default '',
  status text not null default 'open' check (status in ('open','completed')), completed_at timestamptz,
  created_at timestamptz not null default now()
);

create function private.award_editor(app uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.award_applications a where a.id = app and a.status in ('working','returned') and (private.is_child(a.child_id) or private.guards_child(a.child_id))) $$;

create function public.start_award(p_child uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare a uuid;
begin
  if not (private.is_child(p_child) or private.guards_child(p_child)) then raise exception 'Not allowed'; end if;
  if (select level_id from public.children where id = p_child) is distinct from 7 then raise exception 'The Forest Master Award is for Senior Wildlings'; end if;
  insert into public.award_applications (child_id) values (p_child) returning id into a;
  insert into public.award_evidence (application_id, requirement_id) select a, id from public.award_requirements;
  return a;
end $$;
create function public.save_award_evidence(p_app uuid, p_req smallint, p_statement text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.award_editor(p_app) then raise exception 'This application cannot be edited now'; end if;
  -- Changing evidence clears any earlier verification.
  update public.award_evidence set verified_by = null, verified_at = null, statement = left(p_statement, 4000) where application_id = p_app and requirement_id = p_req and statement is distinct from p_statement;
end $$;
create function public.verify_award_evidence(p_app uuid, p_req smallint) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.award_applications a where a.id = p_app and private.leads_child(a.child_id) and not private.guards_child(a.child_id)) then raise exception 'A leader who is not the applicant''s guardian must verify this'; end if;
  update public.award_evidence set verified_by = auth.uid(), verified_at = now() where application_id = p_app and requirement_id = p_req and length(trim(statement)) >= 20;
  if not found then raise exception 'There is no evidence to verify yet'; end if;
end $$;
create function public.submit_award(p_app uuid, p_title text, p_summary text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.award_editor(p_app) then raise exception 'Not allowed'; end if;
  if length(trim(p_title)) < 3 or length(trim(p_summary)) < 50 then raise exception 'Describe the capstone project first'; end if;
  if exists (select 1 from public.award_evidence where application_id = p_app and verified_at is null) then raise exception 'A leader must verify every requirement first'; end if;
  delete from public.award_reviews where application_id = p_app;
  update public.award_applications set capstone_title = p_title, capstone_summary = p_summary, status = 'submitted', submitted_at = now() where id = p_app;
end $$;
create function public.schedule_award(p_app uuid, p_at timestamptz) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_perm('awards.review') then raise exception 'Not allowed'; end if;
  update public.award_applications set status = 'presentation', presentation_at = p_at where id = p_app and status in ('submitted','presentation');
  if not found then raise exception 'Not ready for a presentation'; end if;
end $$;
create function public.review_award(p_app uuid, p_decision text, p_comments text) returns text language plpgsql security definer set search_path = '' as $$
declare a public.award_applications;
begin
  if not private.has_perm('awards.review') then raise exception 'Not allowed'; end if;
  select * into a from public.award_applications where id = p_app and status = 'presentation' for update;
  if not found then raise exception 'Schedule the final presentation first'; end if;
  if private.guards_child(a.child_id) then raise exception 'You cannot review your own child'; end if;
  insert into public.award_reviews (application_id, decision, comments) values (p_app, p_decision, p_comments)
    on conflict (application_id, reviewer_id) do update set decision = excluded.decision, comments = excluded.comments;
  if p_decision = 'return' then
    update public.award_applications set status = 'returned', panel_note = p_comments where id = p_app; return 'returned';
  end if;
  -- Two reviewers must agree.
  if (select count(*) from public.award_reviews where application_id = p_app and decision = 'award') >= 2 then
    update public.award_applications set status = 'awarded', awarded_on = current_date where id = p_app;
    insert into public.certificates (child_id, kind, title, detail, source_id) values (a.child_id, 'forest_master', 'Forest Master Award', a.capstone_title, a.id);
    perform private.notify_child_family(a.child_id, 'The Forest Master Award has been granted!', '/family/children/' || a.child_id);
    return 'awarded';
  end if;
  return 'presentation';
end $$;

create function private.badge_certificate() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.certificates (child_id, kind, title, detail, source_id) values (new.child_id, 'badge', new.badge_name, initcap(new.stage) || ' stage', new.id); return null; end $$;
create trigger badge_certificate after insert on public.earned_badges for each row execute function private.badge_certificate();
create function private.level_certificate() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.level_history where child_id = new.child_id and id <> new.id) then
    insert into public.certificates (child_id, kind, title, detail, source_id) select new.child_id, 'level', l.name, 'Level advancement', new.id from public.levels l where l.id = new.level_id;
  end if; return null; end $$;
create trigger level_certificate after insert on public.level_history for each row execute function private.level_certificate();

-- Service milestones: 10, 25, 50, 100, 250 approved lifetime hours.
create function private.service_milestone() returns trigger language plpgsql security definer set search_path = '' as $$
declare total numeric; m int;
begin
  if new.status = 'approved' and old.status <> 'approved' and new.child_id is not null then
    select sum(hours) into total from public.service_submissions where child_id = new.child_id and status = 'approved';
    foreach m in array array[10,25,50,100,250] loop
      if total >= m and not exists (select 1 from public.certificates where child_id = new.child_id and kind = 'service' and title = m || ' hours of service') then
        insert into public.certificates (child_id, kind, title, detail, source_id) values (new.child_id, 'service', m || ' hours of service', 'Lifetime community service milestone', gen_random_uuid());
      end if;
    end loop;
  end if; return null; end $$;
create trigger service_milestone after update on public.service_submissions for each row execute function private.service_milestone();

create function public.org_impact() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.has_perm('groups.manage') or private.has_perm('content.manage')) then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'groups', (select count(*) from public.groups where status = 'active'),
    'families', (select count(*) from public.families), 'children', (select count(*) from public.children),
    'active_members', (select count(*) from public.group_memberships where status = 'active'),
    'badges_awarded', (select count(*) from public.earned_badges),
    'pending_applications', (select count(*) from public.group_applications where status = 'pending'),
    'open_reports', (select count(*) from public.moderation_reports where status = 'open'),
    'service_hours', (select coalesce(sum(hours), 0) from public.service_submissions where status = 'approved'),
    'service_hours_year', (select coalesce(sum(hours), 0) from public.service_submissions where status = 'approved' and served_on >= date_trunc('year', now())),
    'forest_masters', (select count(*) from public.award_applications where status = 'awarded'),
    'by_level', (select coalesce(jsonb_agg(jsonb_build_object('name', l.name, 'count', (select count(*) from public.children c where c.level_id = l.id)) order by l.id), '[]') from public.levels l),
    'by_category', (select coalesce(jsonb_agg(x), '[]') from (select category as name, sum(hours) as count from public.service_submissions where status = 'approved' group by 1 order by 2 desc) x));
end $$;
