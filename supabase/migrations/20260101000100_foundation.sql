-- Phase 1-3: people, roles, families, groups.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create table public.organization_settings (
  id boolean primary key default true check (id),
  name text not null default 'Forest Wildlings',
  contact_email text,
  safeguarding_statement text,
  group_registration_open boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.organization_settings default values;

create table public.regions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.levels (
  id smallint primary key,
  slug text not null unique,
  name text not null,
  grades text not null,
  min_age smallint not null,
  max_age smallint not null,
  color text not null,
  motif text not null,
  tagline text not null,
  description text not null,
  learning_objectives text[] not null default '{}',
  seasonal_activities text[] not null default '{}',
  outdoor_challenges text[] not null default '{}',
  practical_skills text[] not null default '{}',
  service_opportunities text[] not null default '{}',
  advancement_expectations text[] not null default '{}',
  leadership_opportunities text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  kind text not null default 'adult' check (kind in ('adult','child')),
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Organization-wide staff roles. Leaders and guardians get their access from
-- group_leaders and guardians, never from this table.
create table public.permissions (key text primary key, description text not null);
create table public.roles (key text primary key, name text not null, description text not null);
create table public.role_permissions (
  role_key text not null references public.roles on delete cascade,
  permission_key text not null references public.permissions on delete cascade,
  primary key (role_key, permission_key)
);
create table public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  role_key text not null references public.roles,
  region_id uuid references public.regions on delete cascade,
  created_at timestamptz not null default now(),
  check ((role_key = 'regional_admin') = (region_id is not null))
);
create unique index on public.role_assignments (user_id, role_key, coalesce(region_id, '00000000-0000-0000-0000-000000000000'));

insert into public.permissions values
 ('groups.manage','Approve and manage groups and leaders'),
 ('members.manage','View and manage families and children'),
 ('curriculum.manage','Publish levels, badges, guidebooks and activities'),
 ('content.manage','Publish organization events, news and traditions'),
 ('shop.manage','Manage products, inventory, orders and membership plans'),
 ('awards.review','Review Forest Master Award applications'),
 ('safety.review','Handle moderation reports and data requests'),
 ('roles.manage','Grant and revoke staff roles'),
 ('audit.view','Read the audit log'),
 ('settings.manage','Change organization settings');
insert into public.roles values
 ('org_admin','Organization administrator','Full headquarters access'),
 ('curriculum_editor','Curriculum editor','Maintains official curriculum'),
 ('shop_manager','Shop manager','Runs the shop and fulfilment'),
 ('award_reviewer','Award reviewer','Sits on Forest Master panels'),
 ('regional_admin','Regional administrator','Oversees groups in one region');
insert into public.role_permissions select 'org_admin', key from public.permissions;
insert into public.role_permissions values
 ('curriculum_editor','curriculum.manage'),('curriculum_editor','content.manage'),
 ('shop_manager','shop.manage'),('award_reviewer','awards.review');

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);
create table public.guardians (
  family_id uuid not null references public.families on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  relationship text not null default 'Parent',
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (family_id, user_id)
);
create index on public.guardians (user_id);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete restrict,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  username text unique,
  first_name text not null check (length(trim(first_name)) between 1 and 60),
  last_name text not null default '',
  birth_date date not null check (birth_date > '1990-01-01'),
  grade text,
  level_id smallint references public.levels,
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.children (family_id);

-- Health and emergency details are split out so ordinary roster access never returns them.
create table public.child_health (
  child_id uuid primary key references public.children on delete cascade,
  allergies text not null default '',
  medical_notes text not null default '',
  share_with_leaders boolean not null default false,
  updated_at timestamptz not null default now()
);
create table public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  name text not null, relationship text not null, phone text not null,
  created_at timestamptz not null default now()
);
create index on public.emergency_contacts (child_id);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  kind text not null check (kind in ('data_collection','child_account','group_photos','public_photos','group_messaging')),
  granted_by uuid references public.profiles on delete set null,
  policy_version text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index consent_one_active on public.consent_records (child_id, kind) where revoked_at is null;

create sequence public.group_number_seq start 1001;
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  group_number text not null unique default 'FW-' || nextval('public.group_number_seq'),
  slug text not null unique,
  name text not null,
  kind text not null default 'independent' check (kind in ('managed','independent')),
  region_id uuid references public.regions on delete set null,
  description text not null default '',
  city text not null, state text not null,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  meeting_place text not null default '',
  meeting_schedule text not null default '',
  level_ids smallint[] not null default '{}',
  capacity int not null default 30 check (capacity > 0),
  accepting_members boolean not null default true,
  status text not null default 'active' check (status in ('active','suspended','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.groups (region_id);

create table public.group_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles on delete cascade,
  group_name text not null, city text not null, state text not null,
  description text not null, assistant_leaders text not null default '',
  expected_members int not null check (expected_members between 1 and 500),
  level_ids smallint[] not null, meeting_schedule text not null,
  contact_email text not null, contact_phone text not null,
  agreed_standards boolean not null check (agreed_standards),
  agreed_safeguarding boolean not null check (agreed_safeguarding),
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  review_note text, reviewed_by uuid references public.profiles on delete set null, reviewed_at timestamptz,
  group_id uuid references public.groups on delete set null,
  created_at timestamptz not null default now()
);
create index on public.group_applications (applicant_id);
create index on public.group_applications (status);

create table public.group_leaders (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role text not null default 'assistant' check (role in ('leader','assistant')),
  status text not null default 'pending' check (status in ('pending','approved','suspended','declined')),
  can_view_health boolean not null default false,
  screening_confirmed_at timestamptz,
  statement text not null default '',
  reviewed_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  unique (group_id, user_id),
  -- Nobody becomes an active leader without a recorded screening check.
  check (status <> 'approved' or screening_confirmed_at is not null)
);
create index on public.group_leaders (user_id);

create table public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete restrict,
  child_id uuid not null references public.children on delete cascade,
  status text not null default 'requested' check (status in ('requested','active','ended','declined')),
  requested_by uuid references public.profiles on delete set null,
  started_on date, ended_on date,
  created_at timestamptz not null default now()
);
create unique index membership_one_open on public.group_memberships (child_id) where status in ('requested','active');
create index on public.group_memberships (group_id, status);

create table public.group_invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  note text not null default '',
  created_by uuid references public.profiles on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.group_invitations (group_id);

create table public.level_history (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children on delete cascade,
  level_id smallint not null references public.levels,
  reason text not null default '',
  decided_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index on public.level_history (child_id);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null, table_name text not null, row_id text,
  changes jsonb, created_at timestamptz not null default now()
);
create index on public.audit_logs (created_at desc);

-- Every signup gets an adult profile. Child logins are only made server-side,
-- which sets app_metadata (never user_metadata, which a client can choose).
create function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, kind, full_name) values (
    new.id,
    case when new.raw_app_meta_data->>'kind' = 'child' then 'child' else 'adult' end,
    coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

-- Access helpers. SECURITY DEFINER so policies can consult tables without recursing.
create function private.is_adult() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = (select auth.uid()) and kind = 'adult') $$;

create function private.has_perm(p text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.role_assignments a join public.role_permissions rp using (role_key)
    where a.user_id = (select auth.uid()) and a.region_id is null and rp.permission_key = p) $$;

create function private.guards_family(f uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.guardians where family_id = f and user_id = (select auth.uid())) $$;

create function private.guards_child(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.children ch join public.guardians g using (family_id)
    where ch.id = c and g.user_id = (select auth.uid())) $$;

create function private.is_child(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.children where id = c and auth_user_id = (select auth.uid())) $$;

create function private.regional_for(g uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups gr join public.role_assignments a on a.region_id = gr.region_id
    where gr.id = g and a.user_id = (select auth.uid()) and a.role_key = 'regional_admin') $$;

create function private.leads_group(g uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_leaders l join public.groups gr on gr.id = l.group_id
    where l.group_id = g and l.user_id = (select auth.uid()) and l.status = 'approved' and gr.status = 'active') $$;

create function private.manages_group(g uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select private.leads_group(g) or private.regional_for(g) or private.has_perm('groups.manage') $$;

create function private.leads_child(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_memberships m where m.child_id = c and m.status = 'active' and private.leads_group(m.group_id)) $$;

-- Pending requests are visible to leaders too, so they can decide on them.
create function private.sees_child(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.guards_child(c) or private.is_child(c) or private.has_perm('members.manage')
    or exists (select 1 from public.group_memberships m where m.child_id = c and m.status in ('requested','active')
       and (private.leads_group(m.group_id) or private.regional_for(m.group_id))) $$;

create function private.in_group(g uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.manages_group(g) or exists (select 1 from public.group_memberships m
    where m.group_id = g and m.status = 'active' and (private.guards_child(m.child_id) or private.is_child(m.child_id))) $$;

create function private.has_consent(c uuid, k text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.consent_records where child_id = c and kind = k and revoked_at is null) $$;

-- Public directory: only fields that are safe to publish.
create view public.group_directory with (security_invoker = false) as
  select g.id, g.slug, g.name, g.group_number, g.description, g.city, g.state,
    round(g.latitude::numeric, 2)::float8 as latitude, round(g.longitude::numeric, 2)::float8 as longitude,
    g.meeting_schedule, g.level_ids, g.accepting_members, r.name as region,
    greatest(0, g.capacity - (select count(*) from public.group_memberships m where m.group_id = g.id and m.status = 'active'))::int as open_places
  from public.groups g left join public.regions r on r.id = g.region_id where g.status = 'active';

-- Workflows -------------------------------------------------------------
create function public.create_family(p_name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare f uuid;
begin
  if not private.is_adult() then raise exception 'Only an adult account can create a family'; end if;
  select family_id into f from public.guardians where user_id = auth.uid() limit 1;
  if f is not null then return f; end if;
  insert into public.families (name) values (p_name) returning id into f;
  insert into public.guardians (family_id, user_id, is_primary) values (f, auth.uid(), true);
  return f;
end $$;

create function public.add_child(p_family uuid, p_first text, p_last text, p_birth date, p_grade text, p_level smallint, p_policy text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  if not private.guards_family(p_family) then raise exception 'Not your family'; end if;
  if p_birth > current_date - interval '2 years' then raise exception 'Wildlings must be at least two years old'; end if;
  if p_birth < current_date - interval '20 years' then raise exception 'Please check the birth date'; end if;
  insert into public.children (family_id, first_name, last_name, birth_date, grade, level_id)
    values (p_family, trim(p_first), trim(p_last), p_birth, p_grade, p_level) returning id into c;
  insert into public.level_history (child_id, level_id, reason, decided_by) values (c, p_level, 'Starting level', auth.uid());
  insert into public.consent_records (child_id, kind, granted_by, policy_version) values (c, 'data_collection', auth.uid(), p_policy);
  return c;
end $$;

create function public.set_consent(p_child uuid, p_kind text, p_granted boolean, p_policy text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.guards_child(p_child) then raise exception 'Only a guardian can change consent'; end if;
  if p_granted then
    insert into public.consent_records (child_id, kind, granted_by, policy_version) values (p_child, p_kind, auth.uid(), p_policy)
      on conflict (child_id, kind) where revoked_at is null do nothing;
  else
    update public.consent_records set revoked_at = now() where child_id = p_child and kind = p_kind and revoked_at is null;
  end if;
end $$;

create function public.review_group_application(p_id uuid, p_approve boolean, p_note text, p_screening boolean, p_region uuid, p_kind text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare a public.group_applications; g uuid;
begin
  if not private.has_perm('groups.manage') then raise exception 'Not allowed'; end if;
  select * into a from public.group_applications where id = p_id and status = 'pending' for update;
  if not found then raise exception 'This application has already been reviewed'; end if;
  if p_approve then
    if not p_screening then raise exception 'Confirm the leader''s background screening before approving'; end if;
    insert into public.groups (slug, name, kind, region_id, description, city, state, level_ids, meeting_schedule, capacity)
      values (trim(both '-' from regexp_replace(lower(a.group_name), '[^a-z0-9]+', '-', 'g')) || '-' || substr(gen_random_uuid()::text, 1, 5),
        a.group_name, p_kind, p_region, a.description, a.city, a.state, a.level_ids, a.meeting_schedule, a.expected_members) returning id into g;
    insert into public.group_leaders (group_id, user_id, role, status, can_view_health, screening_confirmed_at, reviewed_by)
      values (g, a.applicant_id, 'leader', 'approved', true, now(), auth.uid());
  end if;
  update public.group_applications set status = case when p_approve then 'approved' else 'declined' end,
    review_note = p_note, reviewed_by = auth.uid(), reviewed_at = now(), group_id = g where id = p_id;
  return g;
end $$;

create function public.apply_as_assistant(p_group uuid, p_statement text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_adult() then raise exception 'Adults only'; end if;
  insert into public.group_leaders (group_id, user_id, statement) values (p_group, auth.uid(), p_statement);
exception when unique_violation then raise exception 'You have already applied to this group';
end $$;

create function public.review_leader(p_id uuid, p_status text, p_screening boolean, p_health boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_perm('groups.manage') then raise exception 'Not allowed'; end if;
  if p_status = 'approved' and not p_screening and not exists (select 1 from public.group_leaders where id = p_id and screening_confirmed_at is not null)
    then raise exception 'Confirm background screening before approving'; end if;
  update public.group_leaders set status = p_status, can_view_health = p_health and p_status = 'approved',
    screening_confirmed_at = case when p_screening then now() else screening_confirmed_at end, reviewed_by = auth.uid() where id = p_id;
end $$;

create function public.request_membership(p_child uuid, p_group uuid, p_token uuid default null) returns text
language plpgsql security definer set search_path = '' as $$
declare g public.groups; inv uuid; n int;
begin
  if not private.guards_child(p_child) then raise exception 'Not your child'; end if;
  if p_token is not null then
    select id, group_id into inv, p_group from public.group_invitations
      where token = p_token and used_at is null and expires_at > now() for update;
    if inv is null then raise exception 'This invitation has expired or was already used'; end if;
  end if;
  select * into g from public.groups where id = p_group and status = 'active' for update;
  if not found then raise exception 'Group not found'; end if;
  if exists (select 1 from public.group_memberships where child_id = p_child and status in ('requested','active'))
    then raise exception 'This child already has a group or a pending request'; end if;
  select count(*) into n from public.group_memberships where group_id = p_group and status = 'active';
  if inv is not null and n >= g.capacity then raise exception 'This group is full'; end if;
  if inv is null and not g.accepting_members then raise exception 'This group is not accepting members right now'; end if;
  insert into public.group_memberships (group_id, child_id, status, requested_by, started_on)
    values (p_group, p_child, case when inv is null then 'requested' else 'active' end, auth.uid(), case when inv is null then null else current_date end);
  update public.group_invitations set used_at = now() where id = inv;
  return case when inv is null then 'requested' else 'active' end;
end $$;

create function public.review_membership(p_id uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
declare m public.group_memberships; g public.groups;
begin
  select * into m from public.group_memberships where id = p_id for update;
  if not found then raise exception 'Not found'; end if;
  if not (private.manages_group(m.group_id) or (p_status = 'ended' and private.guards_child(m.child_id))) then raise exception 'Not allowed'; end if;
  if not ((m.status = 'requested' and p_status in ('active','declined','ended')) or (m.status = 'active' and p_status = 'ended')) then raise exception 'That change is not possible'; end if;
  if p_status = 'active' then
    select * into g from public.groups where id = m.group_id for update;
    if (select count(*) from public.group_memberships where group_id = m.group_id and status = 'active') >= g.capacity then raise exception 'This group is full'; end if;
  end if;
  update public.group_memberships set status = p_status,
    started_on = case when p_status = 'active' then current_date else started_on end,
    ended_on = case when p_status = 'ended' then current_date end where id = p_id;
end $$;

create function public.set_child_level(p_child uuid, p_level smallint, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (private.leads_child(p_child) or private.has_perm('members.manage')) then raise exception 'Only a leader can change a level'; end if;
  if length(trim(p_reason)) < 10 then raise exception 'Describe the achievements behind this change'; end if;
  update public.children set level_id = p_level where id = p_child and level_id is distinct from p_level;
  if not found then raise exception 'That is already the current level'; end if;
  insert into public.level_history (child_id, level_id, reason, decided_by) values (p_child, p_level, p_reason, auth.uid());
end $$;
