-- Guidebooks and events are for members. Visitors who are not signed in cannot read them, on the site or through the database.
revoke all on public.guidebooks, public.events from anon;
alter policy read on public.guidebooks to authenticated;
drop policy read on public.events;
create policy read on public.events for select to authenticated using (case when group_id is null then (select auth.uid()) is not null else private.in_group(group_id) end);
create or replace function private.sees_event(e uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events ev where ev.id = e and
    case when ev.group_id is null then (select auth.uid()) is not null else private.in_group(ev.group_id) end) $$;

-- While a badge is a draft, the patch sold for it is hidden too, so its name does not appear in the shop.
create function private.badge_shown(p_badge uuid) returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.badges where id = p_badge and status <> 'draft') $$;
revoke all on function private.badge_shown(uuid) from public;
grant execute on function private.badge_shown(uuid) to authenticated;
drop policy read on public.products;
create policy read on public.products for select using ((status = 'active' and (badge_id is null or private.badge_shown(badge_id))) or private.has_perm('shop.manage'));

-- The shop and the Leader Resources page are for members too.
revoke all on public.products, public.product_variants, public.product_categories from anon;
alter policy read on public.products to authenticated;
alter policy read on public.product_variants to authenticated;
alter policy read on public.product_categories to authenticated;
drop policy read on public.site_pages;
create policy read on public.site_pages for select using ((data is not null and (path not in ('/shop', '/leader-resources') or (select auth.uid()) is not null)) or private.has_perm('pages.manage'));
