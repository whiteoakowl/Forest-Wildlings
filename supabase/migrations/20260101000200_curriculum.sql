-- Phase 4-5: official curriculum, badge progress, guidebooks, journals.
create table public.pillars (key text primary key, name text not null, description text not null, position smallint not null);
create table public.badge_categories (id smallint primary key, slug text not null unique, name text not null, description text not null, color text not null);

create table public.badges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text not null,
  category_id smallint not null references public.badge_categories,
  pillar_key text not null references public.pillars,
  level_ids smallint[] not null,
  min_age smallint not null, max_age smallint not null,
  motif text not null, artwork_path text,
  objectives text[] not null default '{}',
  materials text[] not null default '{}',
  preparation text not null default '',
  activities text[] not null default '{}',
  assessment text not null default '',
  safety text not null default '',
  approval_notes text not null default '',
  extensions text[] not null default '{}',
  related_slugs text[] not null default '{}',
  lesson text[] not null default '{}', lesson_minutes int not null default 45 check (lesson_minutes between 5 and 600), discussion text not null default '',
  status text not null default 'draft' check (status in ('draft','published','retired')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.badges (category_id);
create index on public.badges using gin (level_ids);

create table public.badge_requirements (
  id uuid primary key default gen_random_uuid(),
  badge_id uuid not null references public.badges on delete cascade,
  stage text not null check (stage in ('discover','develop','master')),
  position smallint not null,
  body text not null,
  retired boolean not null default false
);
create index on public.badge_requirements (badge_id, stage, position);

create table public.badge_assignments (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  badge_id uuid not null references public.badges on delete restrict,
  stage text not null check (stage in ('discover','develop','master')),
  status text not null default 'in_progress' check (status in ('in_progress','ready','approved','withdrawn')),
  assigned_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index assignment_once on public.badge_assignments (child_id, badge_id, stage) where status <> 'withdrawn';
create index on public.badge_assignments (badge_id);

create table public.badge_requirement_completions (
  assignment_id uuid not null references public.badge_assignments on delete cascade,
  requirement_id uuid not null references public.badge_requirements on delete restrict,
  recorded_by uuid references public.profiles on delete set null,
  note text not null default '',
  completed_at timestamptz not null default now(),
  primary key (assignment_id, requirement_id)
);

-- Permanent. Keeps names as awarded so later catalog edits never rewrite history.
create table public.earned_badges (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  badge_id uuid not null references public.badges on delete restrict,
  stage text not null,
  badge_name text not null,
  requirements_snapshot jsonb not null,
  group_id uuid references public.groups on delete set null, group_name text,
  approved_by uuid references public.profiles on delete set null,
  earned_on date not null default current_date,
  patch_status text not null default 'eligible' check (patch_status in ('eligible','ordered','shipped','received')),
  unique (child_id, badge_id, stage)
);
create index on public.earned_badges (badge_id);

create table public.guidebooks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  level_id smallint references public.levels, -- null = for every level
  kind text not null default 'guidebook' check (kind in ('guidebook','leader_manual','activity_booklet','journal','seasonal','badge_workbook','service_guide','skills','parent_guide','ceremony')),
  -- child = everyone with an account, family = adults only, leader = approved leaders
  audience text not null check (audience in ('child','family','leader')),
  title text not null, summary text not null,
  edition text not null default 'First edition',
  reviewed_by text, reviewed_on date, -- the educator or specialist who checked this edition
  status text not null default 'draft' check (status in ('draft','published','retired')),
  updated_at timestamptz not null default now(),
  check ((reviewed_by is null) = (reviewed_on is null))
);
create index on public.guidebooks (kind, level_id);
create table public.guidebook_sections (
  id uuid primary key default gen_random_uuid(),
  guidebook_id uuid not null references public.guidebooks on delete cascade,
  position smallint not null, kind text not null, title text not null, body text not null,
  unique (guidebook_id, position)
);
create table public.guidebook_progress (
  child_id uuid not null references public.children on delete cascade,
  section_id uuid not null references public.guidebook_sections on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (child_id, section_id)
);

create table public.curriculum_activities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, title text not null,
  level_id smallint not null references public.levels,
  pillar_key text not null references public.pillars,
  season text not null default 'any' check (season in ('any','spring','summer','autumn','winter')),
  purpose text not null, objectives text[] not null, materials text[] not null, preparation text not null,
  instructions text[] not null, minutes int not null check (minutes > 0),
  safety text not null, completion text not null, extensions text[] not null default '{}',
  differentiation text not null default '',
  status text not null default 'draft' check (status in ('draft','published','retired')),
  updated_at timestamptz not null default now()
);
create index on public.curriculum_activities (level_id);

create table public.research_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null, author text not null, publication text not null, url text not null unique,
  ideas text not null, age_groups text not null, areas_informed text not null, usage_notes text not null,
  review_status text not null default 'to_review' check (review_status in ('to_review','summary_only','reviewed')),
  updated_at timestamptz not null default now()
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  title text not null check (length(title) between 1 and 120),
  body text not null check (length(body) <= 8000),
  entry_date date not null default current_date,
  season text, share_with_leader boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.journal_entries (child_id, entry_date desc);

-- Version history of everything headquarters publishes.
create table public.content_versions (
  id bigint generated always as identity primary key,
  table_name text not null, row_id text not null, version int not null,
  data jsonb not null, changed_by uuid, created_at timestamptz not null default now(),
  unique (table_name, row_id, version)
);
create function private.record_version() returns trigger language plpgsql security definer set search_path = '' as $$
declare r jsonb := to_jsonb(coalesce(new, old)); k text;
begin
  k := coalesce(r->>'id', r->>'key');
  perform pg_advisory_xact_lock(hashtext(tg_table_name || k));
  insert into public.content_versions (table_name, row_id, version, data, changed_by)
    select tg_table_name, k, coalesce(max(version), 0) + 1, r || jsonb_build_object('_op', tg_op), auth.uid()
    from public.content_versions where table_name = tg_table_name and row_id = k;
  return null;
end $$;

create function public.assign_badge(p_child uuid, p_badge uuid, p_stage text) returns uuid language plpgsql security definer set search_path = '' as $$
declare a uuid;
begin
  if not private.leads_child(p_child) then raise exception 'Only this child''s leader can assign badges'; end if;
  if not exists (select 1 from public.badges b join public.badge_requirements r on r.badge_id = b.id
     where b.id = p_badge and b.status = 'published' and r.stage = p_stage and not r.retired) then raise exception 'This badge has no such stage'; end if;
  insert into public.badge_assignments (child_id, badge_id, stage, assigned_by) values (p_child, p_badge, p_stage, auth.uid()) returning id into a;
  return a;
exception when unique_violation then raise exception 'This badge stage is already assigned';
end $$;

create function public.record_requirement(p_assignment uuid, p_requirement uuid, p_done boolean) returns void language plpgsql security definer set search_path = '' as $$
declare a public.badge_assignments; remaining int;
begin
  select * into a from public.badge_assignments where id = p_assignment for update;
  if not found or not private.leads_child(a.child_id) then raise exception 'Only this child''s leader can record progress'; end if;
  if a.status not in ('in_progress','ready') then raise exception 'This badge is closed'; end if;
  if not exists (select 1 from public.badge_requirements where id = p_requirement and badge_id = a.badge_id and stage = a.stage) then raise exception 'Requirement does not belong to this badge'; end if;
  if p_done then
    insert into public.badge_requirement_completions (assignment_id, requirement_id, recorded_by) values (p_assignment, p_requirement, auth.uid()) on conflict do nothing;
  else
    delete from public.badge_requirement_completions where assignment_id = p_assignment and requirement_id = p_requirement;
  end if;
  select count(*) into remaining from public.badge_requirements r where r.badge_id = a.badge_id and r.stage = a.stage and not r.retired
    and not exists (select 1 from public.badge_requirement_completions c where c.assignment_id = a.id and c.requirement_id = r.id);
  update public.badge_assignments set status = case when remaining = 0 then 'ready' else 'in_progress' end where id = a.id;
end $$;

create function public.approve_badge(p_assignment uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare a public.badge_assignments; e uuid;
begin
  select * into a from public.badge_assignments where id = p_assignment for update;
  if not found or not private.leads_child(a.child_id) then raise exception 'Only this child''s leader can approve badges'; end if;
  if a.status <> 'ready' then raise exception 'Every requirement must be complete first'; end if;
  update public.badge_assignments set status = 'approved' where id = a.id;
  insert into public.earned_badges (child_id, badge_id, stage, badge_name, requirements_snapshot, group_id, group_name, approved_by)
    select a.child_id, a.badge_id, a.stage, b.name,
      (select jsonb_agg(r.body order by r.position) from public.badge_requirements r join public.badge_requirement_completions c on c.requirement_id = r.id where c.assignment_id = a.id),
      g.id, g.name, auth.uid()
    from public.badges b left join public.group_memberships m on m.child_id = a.child_id and m.status = 'active'
      left join public.groups g on g.id = m.group_id where b.id = a.badge_id returning id into e;
  return e;
end $$;
