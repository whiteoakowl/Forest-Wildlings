-- Books in the library are for official members. A free account alone does not open them.
-- Official means: a child of the family is in a group (its leader said yes), or the family has a paid membership. A child's own sign-in follows the family.
create function private.official_member() returns boolean language sql stable security definer set search_path = '' as $$
  with fam as (
    select family_id from public.guardians where user_id = (select auth.uid())
    union select c.family_id from public.children c where private.is_child(c.id))
  select exists (select 1 from fam join public.children c using (family_id) join public.group_memberships m on m.child_id = c.id join public.groups g on g.id = m.group_id
      where m.status = 'active' and g.status <> 'closed')
    or exists (select 1 from fam join public.guardians a using (family_id) join public.subscriptions s on s.user_id = a.user_id join public.membership_plans p on p.id = s.plan_id
      where p.audience = 'family' and s.status in ('active', 'trialing', 'past_due')) $$;
-- Approved leaders and headquarters need the books for their work.
create function private.opens_books() returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_leader() or private.official_member() or (private.strong() and exists (select 1 from public.role_assignments where user_id = (select auth.uid()))) $$;
-- Adults who joined the Woodland Elders have that level's own books, and no others.
create function private.is_elder() returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_adult() and exists (select 1 from public.elders where user_id = (select auth.uid())) $$;
revoke all on function private.official_member(), private.opens_books(), private.is_elder() from public;
grant execute on function private.official_member(), private.opens_books(), private.is_elder() to authenticated;

drop policy read on public.guidebooks;
create policy read on public.guidebooks for select to authenticated using ((select private.has_perm('curriculum.manage')) or (status = 'published'
  and (audience = 'child' or (audience = 'family' and (select private.is_adult())) or (select private.is_leader()))
  and ((select private.opens_books()) or (level_id = 8 and (select private.is_elder())))));
drop policy "book images read" on storage.objects;
create policy "book images read" on storage.objects for select to authenticated using (bucket_id = 'book-images'
  and ((select private.has_perm('curriculum.manage')) or (select private.opens_books()) or (select private.is_elder())));
