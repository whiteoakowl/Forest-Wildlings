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
