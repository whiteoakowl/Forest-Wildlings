-- Phase 6: events, attendance, posts, photos, supervised messaging, service.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups on delete cascade, -- null = organization-wide
  title text not null check (length(title) between 3 and 140),
  kind text not null check (kind in ('hike','forest_school','garden','service','camp','meeting','ceremony','workshop','seasonal')),
  description text not null default '',
  starts_at timestamptz not null, ends_at timestamptz not null,
  location text not null, level_ids smallint[] not null default '{}',
  capacity int check (capacity > 0),
  safety_info text not null default '', requires_permission boolean not null default true,
  is_public boolean not null default false,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled')),
  cancel_reason text,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (group_id is null or not is_public)
);
create index on public.events (group_id, starts_at);
create index on public.events (starts_at);

create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events on delete cascade,
  child_id uuid not null references public.children on delete cascade,
  status text not null check (status in ('registered','waitlisted','cancelled')),
  permission_by uuid references public.profiles on delete set null, permission_at timestamptz,
  absence_note text not null default '',
  created_at timestamptz not null default now(),
  unique (event_id, child_id)
);
create index on public.event_registrations (child_id);

create table public.attendance (
  event_id uuid not null references public.events on delete cascade,
  child_id uuid not null references public.children on delete cascade,
  status text not null check (status in ('present','absent','excused')),
  recorded_by uuid references public.profiles on delete set null,
  recorded_at timestamptz not null default now(),
  primary key (event_id, child_id)
);
create index on public.attendance (child_id);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups on delete cascade, -- null = organization-wide
  kind text not null check (kind in ('announcement','reminder','news','recap','notice')),
  title text not null check (length(title) between 3 and 140), body text not null check (length(body) <= 10000),
  pinned boolean not null default false, is_public boolean not null default false,
  author_id uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (group_id is null or not is_public)
);
create index on public.posts (group_id, created_at desc);

create table public.photo_albums (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  event_id uuid references public.events on delete set null,
  title text not null, created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index on public.photo_albums (group_id);
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.photo_albums on delete cascade,
  path text not null unique, caption text not null default '',
  -- The uploader states whether any child can be recognised; tags then drive consent.
  children_visible boolean not null default true,
  uploaded_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index on public.photos (album_id);
create table public.photo_children (
  photo_id uuid not null references public.photos on delete cascade,
  child_id uuid not null references public.children on delete cascade,
  primary key (photo_id, child_id)
);
create index on public.photo_children (child_id);

-- There is deliberately no one-to-one channel type anywhere in this schema.
create table public.communication_channels (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  name text not null,
  audience text not null check (audience in ('adults','supervised_youth')),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.communication_channels (group_id);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.communication_channels on delete cascade,
  author_id uuid references public.profiles on delete set null default auth.uid(),
  author_child_id uuid references public.children on delete cascade,
  author_name text not null default '',
  body text not null check (length(trim(body)) between 1 and 2000),
  status text not null default 'visible' check (status in ('pending','visible','removed')),
  reviewed_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index on public.messages (channel_id, created_at);

create table public.moderation_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles on delete set null default auth.uid(),
  group_id uuid references public.groups on delete cascade,
  message_id uuid references public.messages on delete set null,
  photo_id uuid references public.photos on delete set null,
  reason text not null check (length(trim(reason)) between 3 and 2000),
  status text not null default 'open' check (status in ('open','resolved')),
  resolution text, resolved_by uuid references public.profiles on delete set null, resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.moderation_reports (status);

create table public.service_projects (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups on delete cascade,
  year int not null default extract(year from now()), title text not null, description text not null default '',
  is_great_forest_project boolean not null default false, goal_hours numeric(8,2),
  created_at timestamptz not null default now(),
  check (not is_great_forest_project or group_id is null)
);
create unique index great_forest_once on public.service_projects (year) where is_great_forest_project;
create index on public.service_projects (group_id);
create table public.service_submissions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  child_id uuid references public.children on delete cascade, -- null = an adult family member
  volunteer_name text not null,
  group_id uuid not null references public.groups on delete restrict,
  project_id uuid references public.service_projects on delete set null,
  project_name text not null, category text not null check (category in ('cleanup','tree_planting','community_garden','conservation','community_assistance','food_donation','community_event','trail','leadership','other')),
  served_on date not null check (served_on <= current_date + 1), hours numeric(5,2) not null check (hours > 0 and hours <= 24),
  description text not null default '', document_path text,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  submitted_by uuid references public.profiles on delete set null default auth.uid(),
  reviewed_by uuid references public.profiles on delete set null, reviewed_at timestamptz, review_note text,
  created_at timestamptz not null default now()
);
create index on public.service_submissions (family_id);
create index on public.service_submissions (child_id);
create index on public.service_submissions (group_id, status);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  title text not null, href text, read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

create function private.notify_child_family(c uuid, t text, h text) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, title, href)
  select g.user_id, t, h from public.children ch join public.guardians g using (family_id) where ch.id = c $$;
create function private.notify_group_leaders(g uuid, t text, h text) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, title, href)
  select user_id, t, h from public.group_leaders where group_id = g and status = 'approved' $$;

create function private.sees_event(e uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events ev where ev.id = e and
    case when ev.group_id is null then ev.is_public or (select auth.uid()) is not null else private.in_group(ev.group_id) end) $$;
create function private.manages_event(e uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events ev where ev.id = e and
    case when ev.group_id is null then private.has_perm('content.manage') else private.manages_group(ev.group_id) end) $$;

create function public.register_for_event(p_event uuid, p_child uuid, p_permission boolean) returns text language plpgsql security definer set search_path = '' as $$
declare ev public.events; n int; s text; lvl smallint;
begin
  if not private.guards_child(p_child) then raise exception 'Only a parent or guardian can register a child'; end if;
  select * into ev from public.events where id = p_event for update; -- serialises the capacity check
  if not found then raise exception 'Event not found'; end if;
  if ev.group_id is not null and not exists (select 1 from public.group_memberships where child_id = p_child and group_id = ev.group_id and status = 'active')
    then raise exception 'This event is for group members'; end if;
  if ev.status <> 'scheduled' or ev.starts_at < now() then raise exception 'Registration is closed'; end if;
  if ev.requires_permission and not p_permission then raise exception 'Please give permission for this event'; end if;
  select level_id into lvl from public.children where id = p_child;
  if cardinality(ev.level_ids) > 0 and not (lvl = any (ev.level_ids)) then raise exception 'This event is for other Wildlings levels'; end if;
  if exists (select 1 from public.event_registrations where event_id = p_event and child_id = p_child and status <> 'cancelled') then raise exception 'Already registered'; end if;
  select count(*) into n from public.event_registrations where event_id = p_event and status = 'registered';
  s := case when ev.capacity is null or n < ev.capacity then 'registered' else 'waitlisted' end;
  insert into public.event_registrations (event_id, child_id, status, permission_by, permission_at)
    values (p_event, p_child, s, case when p_permission then auth.uid() end, case when p_permission then now() end)
    on conflict (event_id, child_id) do update set status = excluded.status, permission_by = excluded.permission_by, permission_at = excluded.permission_at, created_at = now(), absence_note = '';
  return s;
end $$;

create function private.promote_waitlist(p_event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare ev public.events; r record;
begin
  select * into ev from public.events where id = p_event for update;
  for r in select id, child_id from public.event_registrations where event_id = p_event and status = 'waitlisted' order by created_at
    limit case when ev.capacity is null then null else greatest(0, ev.capacity - (select count(*) from public.event_registrations where event_id = p_event and status = 'registered')) end
  loop
    update public.event_registrations set status = 'registered' where id = r.id;
    perform private.notify_child_family(r.child_id, 'A place opened up: ' || ev.title, '/family/calendar');
  end loop;
end $$;

create function public.cancel_registration(p_event uuid, p_child uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (private.guards_child(p_child) or private.manages_event(p_event)) then raise exception 'Not allowed'; end if;
  perform 1 from public.events where id = p_event for update;
  update public.event_registrations set status = 'cancelled' where event_id = p_event and child_id = p_child;
  perform private.promote_waitlist(p_event);
end $$;

create function public.set_absence_note(p_event uuid, p_child uuid, p_note text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.guards_child(p_child) then raise exception 'Not allowed'; end if;
  update public.event_registrations set absence_note = left(p_note, 500) where event_id = p_event and child_id = p_child;
end $$;

create function public.record_attendance(p_event uuid, p_child uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.manages_event(p_event) then raise exception 'Not allowed'; end if;
  if not exists (select 1 from public.event_registrations where event_id = p_event and child_id = p_child and status = 'registered')
    then raise exception 'This child is not registered'; end if;
  insert into public.attendance values (p_event, p_child, p_status, auth.uid(), now())
    on conflict (event_id, child_id) do update set status = excluded.status, recorded_by = excluded.recorded_by, recorded_at = now();
end $$;

create function private.event_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    insert into public.notifications (user_id, title, href)
      select distinct g.user_id, 'Cancelled: ' || new.title, '/family/calendar'
      from public.event_registrations r join public.children c on c.id = r.child_id join public.guardians g using (family_id)
      where r.event_id = new.id and r.status <> 'cancelled';
  elsif new.capacity is distinct from old.capacity then perform private.promote_waitlist(new.id); end if;
  return null;
end $$;
create trigger event_changed after update on public.events for each row execute function private.event_changed();

create function public.review_service(p_id uuid, p_approve boolean, p_note text) returns void language plpgsql security definer set search_path = '' as $$
declare s public.service_submissions;
begin
  select * into s from public.service_submissions where id = p_id and status = 'pending' for update;
  if not found then raise exception 'Already reviewed'; end if;
  if not private.manages_group(s.group_id) then raise exception 'Not allowed'; end if;
  if s.submitted_by = auth.uid() then raise exception 'Another leader must verify hours you submitted'; end if;
  update public.service_submissions set status = case when p_approve then 'approved' else 'declined' end, reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note where id = p_id;
  insert into public.notifications (user_id, title, href) select user_id, 'Service hours ' || case when p_approve then 'approved' else 'declined' end || ': ' || s.project_name, '/family/service'
    from public.guardians where family_id = s.family_id;
end $$;

create function private.reads_channel(ch uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.communication_channels c where c.id = ch and (private.manages_group(c.group_id)
    or exists (select 1 from public.group_memberships m where m.group_id = c.group_id and m.status = 'active' and (private.guards_child(m.child_id)
      or (c.audience = 'supervised_youth' and private.is_child(m.child_id) and private.has_consent(m.child_id, 'group_messaging')))))) $$;
create function private.moderates_channel(ch uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.communication_channels c where c.id = ch and private.manages_group(c.group_id)) $$;

-- Identity, author name and moderation state are set here, not by the client.
create function private.stamp_message() returns trigger language plpgsql security definer set search_path = '' as $$
declare c public.children;
begin
  new.author_id := auth.uid(); new.created_at := now(); new.reviewed_by := null;
  select * into c from public.children where auth_user_id = auth.uid();
  if c.id is not null then
    new.author_child_id := c.id; new.author_name := c.first_name; new.status := 'pending';
  else
    new.author_child_id := null; new.status := 'visible';
    select full_name into new.author_name from public.profiles where id = auth.uid();
  end if;
  return new;
end $$;
create trigger stamp_message before insert on public.messages for each row execute function private.stamp_message();

create function public.moderate_message(p_id uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_status not in ('visible','removed') then raise exception 'Invalid status'; end if;
  update public.messages m set status = p_status, reviewed_by = auth.uid() where id = p_id and private.moderates_channel(m.channel_id);
  if not found then raise exception 'Not allowed'; end if;
end $$;

-- Guardians only see a photo when every recognisable child in it has consent.
create function private.sees_photo(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.photos ph join public.photo_albums a on a.id = ph.album_id where ph.id = p and (
    private.manages_group(a.group_id) or (private.in_group(a.group_id) and (not ph.children_visible or (
      exists (select 1 from public.photo_children t where t.photo_id = p)
      and not exists (select 1 from public.photo_children t where t.photo_id = p and not private.has_consent(t.child_id, 'group_photos'))))))) $$;

create function private.on_membership() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'requested' then perform private.notify_group_leaders(new.group_id, 'New membership request', '/leader/' || new.group_id || '/members');
  elsif tg_op = 'UPDATE' and new.status <> old.status then perform private.notify_child_family(new.child_id, 'Group membership is now ' || new.status, '/family'); end if;
  return null;
end $$;
create trigger on_membership after insert or update on public.group_memberships for each row execute function private.on_membership();

create function private.on_earned() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform private.notify_child_family(new.child_id, 'Badge earned: ' || new.badge_name, '/family/children/' || new.child_id); return null; end $$;
create trigger on_earned after insert on public.earned_badges for each row execute function private.on_earned();

create function private.on_group_created() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.communication_channels (group_id, name, audience) values (new.id, 'Parents and leaders', 'adults'), (new.id, 'Campfire circle', 'supervised_youth');
  return null;
end $$;
create trigger on_group_created after insert on public.groups for each row execute function private.on_group_created();
