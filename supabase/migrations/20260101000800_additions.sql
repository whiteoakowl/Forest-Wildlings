-- Second guardians, contact messages and a shipping charge set by headquarters.
alter table public.organization_settings add column shipping_cents int not null default 0 check (shipping_cents >= 0);
alter table public.orders add column shipping_cents int not null default 0;

create function private.add_shipping() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.subtotal_cents > 0 and old.subtotal_cents = 0 then
    new.shipping_cents := (select shipping_cents from public.organization_settings);
    new.total_cents := new.subtotal_cents + new.shipping_cents;
  end if;
  return new;
end $$;
create trigger add_shipping before update on public.orders for each row execute function private.add_shipping();

create table public.family_invitations (
  token uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  created_by uuid references public.profiles on delete set null default auth.uid(),
  expires_at timestamptz not null default now() + interval '7 days', used_at timestamptz, created_at timestamptz not null default now()
);
create index on public.family_invitations (family_id);
alter table public.family_invitations enable row level security;
revoke all on public.family_invitations from anon, authenticated;
grant select, insert (family_id), delete on public.family_invitations to authenticated;
grant all on public.family_invitations to service_role;
create policy read on public.family_invitations for select to authenticated using (private.guards_family(family_id));
create policy add on public.family_invitations for insert to authenticated with check (private.guards_family(family_id));
create policy remove on public.family_invitations for delete to authenticated using (private.guards_family(family_id));

create function public.join_family(p_token uuid, p_relationship text) returns uuid language plpgsql security definer set search_path = '' as $$
declare f uuid;
begin
  if not private.is_adult() then raise exception 'Adults only'; end if;
  if exists (select 1 from public.guardians where user_id = auth.uid()) then raise exception 'Your account already belongs to a family'; end if;
  update public.family_invitations set used_at = now() where token = p_token and used_at is null and expires_at > now() returning family_id into f;
  if f is null then raise exception 'This invitation has expired or was already used'; end if;
  insert into public.guardians (family_id, user_id, relationship, is_primary) values (f, auth.uid(), left(p_relationship, 60), false);
  return f;
end $$;

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120), email text not null check (email ~ '^[^@\s]+@[^@\s]+$' and length(email) <= 200),
  topic text not null check (length(topic) <= 120), body text not null check (length(trim(body)) between 10 and 4000),
  status text not null default 'open' check (status in ('open','closed')), created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant insert (name, email, topic, body) on public.contact_messages to anon, authenticated;
grant select, update (status) on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
create policy add on public.contact_messages for insert to anon, authenticated with check (status = 'open');
create policy read on public.contact_messages for select to authenticated using (private.has_perm('content.manage'));
create policy edit on public.contact_messages for update to authenticated using (private.has_perm('content.manage')) with check (private.has_perm('content.manage'));
-- A simple brake on form abuse.
create function private.limit_contact() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.contact_messages where created_at > now() - interval '1 hour' and email = new.email) >= 5
    or (select count(*) from public.contact_messages where created_at > now() - interval '1 hour') >= 200 then raise exception 'Too many messages just now. Please try again later.'; end if;
  return new;
end $$;
create trigger limit_contact before insert on public.contact_messages for each row execute function private.limit_contact();

revoke execute on function public.join_family from public, anon;
grant execute on function public.join_family to authenticated;

-- A child's own sign-in works only while the parent's consent for it stands.
create or replace function private.is_child(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.children where id = c and auth_user_id = (select auth.uid()))
    and exists (select 1 from public.consent_records where child_id = c and kind = 'child_account' and revoked_at is null) $$;

-- Drop-in meetings: when an event needs no signed permission, any active member can be marked present.
create or replace function public.record_attendance(p_event uuid, p_child uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.manages_event(p_event) then raise exception 'Not allowed'; end if;
  if not exists (select 1 from public.event_registrations where event_id = p_event and child_id = p_child and status = 'registered')
    and not exists (select 1 from public.events e join public.group_memberships m on m.group_id = e.group_id and m.status = 'active' where e.id = p_event and m.child_id = p_child and not e.requires_permission)
    then raise exception 'This child is not registered'; end if;
  insert into public.attendance values (p_event, p_child, p_status, auth.uid(), now())
    on conflict (event_id, child_id) do update set status = excluded.status, recorded_by = excluded.recorded_by, recorded_at = now();
end $$;

-- Supabase Auth writes app metadata after the row is inserted, so a child is recognised by the reserved
-- address used for every child sign-in. That address can never receive email and nobody can confirm it themselves.
create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, kind, full_name) values (
    new.id,
    case when new.raw_app_meta_data->>'kind' = 'child' or lower(new.email) like '%@child.forestwildlings.invalid' then 'child' else 'adult' end,
    coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end $$;
