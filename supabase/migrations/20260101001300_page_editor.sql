-- The page editor. Visitors can only ever read what has been published; drafts and old versions are for people with the pages.manage permission.
-- A permission of its own. Organization administrators have it, and the new role gives it to someone who should only arrange pages.
insert into public.permissions values ('pages.manage', 'Change and publish the public pages');
insert into public.roles values ('page_editor', 'Page editor', 'Arranges the public pages');
insert into public.role_permissions values ('org_admin', 'pages.manage'), ('page_editor', 'pages.manage');

create table public.site_pages (
  id uuid primary key default gen_random_uuid(),
  path text not null unique check (path ~ '^/([a-z0-9]+(-[a-z0-9]+)*)?$' and length(path) <= 60),
  builtin boolean not null default false,
  title text not null default '', description text not null default '',
  menu text not null default 'none' check (menu in ('none', 'top', 'bottom')),
  data jsonb check (data is null or (jsonb_typeof(data) = 'object' and length(data::text) <= 600000)),
  live_version int not null default 0, published_at timestamptz, created_at timestamptz not null default now()
);
create table public.site_page_drafts (
  page_id uuid primary key references public.site_pages on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) <= 600000),
  version int not null default 1,
  updated_by uuid references public.profiles on delete set null,
  updated_at timestamptz not null default now()
);
create table public.site_page_versions (
  id bigint generated always as identity primary key,
  page_id uuid not null references public.site_pages on delete cascade,
  data jsonb not null,
  published_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index on public.site_page_versions (page_id, id desc);
create index on public.site_page_drafts (updated_by);
create index on public.site_page_versions (published_by);

alter table public.site_pages enable row level security;
alter table public.site_page_drafts enable row level security;
alter table public.site_page_versions enable row level security;
revoke all on public.site_pages, public.site_page_drafts, public.site_page_versions from anon, authenticated;
grant select on public.site_pages to anon, authenticated;
grant insert (path), update (title, description, menu, data, live_version, published_at), delete on public.site_pages to authenticated;
grant select, insert (page_id, data, version, updated_by), update (data, version, updated_by, updated_at) on public.site_page_drafts to authenticated;
grant select, insert (page_id, data, published_by) on public.site_page_versions to authenticated;
grant all on public.site_pages, public.site_page_drafts, public.site_page_versions to service_role;
create policy read on public.site_pages for select using (data is not null or private.has_perm('pages.manage'));
create policy add on public.site_pages for insert to authenticated with check (private.has_perm('pages.manage'));
create policy edit on public.site_pages for update to authenticated using (private.has_perm('pages.manage')) with check (private.has_perm('pages.manage'));
create policy remove on public.site_pages for delete to authenticated using (not builtin and private.has_perm('pages.manage') and private.has_perm('records.delete'));
create policy staff on public.site_page_drafts for all to authenticated using (private.has_perm('pages.manage')) with check (private.has_perm('pages.manage') and updated_by = (select auth.uid()));
create policy read on public.site_page_versions for select to authenticated using (private.has_perm('pages.manage'));
create policy add on public.site_page_versions for insert to authenticated with check (private.has_perm('pages.manage') and published_by = (select auth.uid()));

-- These run as the person asking, so the rules above still apply. The version number stops two people overwriting each other.
create function public.save_page_draft(p_page uuid, p_version int, p_data jsonb) returns int language plpgsql set search_path = '' as $$
declare v int;
begin
  if p_version = 0 then
    insert into public.site_page_drafts (page_id, data, updated_by) values (p_page, p_data, auth.uid()) on conflict do nothing returning version into v;
  else
    update public.site_page_drafts set data = p_data, version = version + 1, updated_by = auth.uid(), updated_at = now() where page_id = p_page and version = p_version returning version into v;
  end if;
  if v is null then raise exception 'Someone else changed this page. Open it again to see their work.'; end if;
  return v;
end $$;
create function public.publish_page(p_page uuid, p_version int) returns void language plpgsql set search_path = '' as $$
declare d jsonb;
begin
  select data into d from public.site_page_drafts where page_id = p_page and version = p_version for update;
  if d is null then raise exception 'Someone else changed this page. Open it again to see their work.'; end if;
  update public.site_pages set data = d, live_version = p_version, published_at = now(), title = coalesce(d #>> '{root,props,title}', ''), description = coalesce(d #>> '{root,props,description}', ''),
    menu = case when builtin then 'none' else coalesce(nullif(d #>> '{root,props,menu}', ''), 'none') end where id = p_page;
  insert into public.site_page_versions (page_id, data, published_by) values (p_page, d, auth.uid());
end $$;
-- Puts an old version in the editor. Visitors see no change until it is published.
create function public.restore_page_version(p_version bigint) returns uuid language plpgsql set search_path = '' as $$
declare p uuid; v int; d jsonb;
begin
  select page_id, data into p, d from public.site_page_versions where id = p_version;
  if p is null then raise exception 'That version was not found'; end if;
  insert into public.site_page_drafts (page_id, data, updated_by) values (p, d, auth.uid())
    on conflict (page_id) do update set data = excluded.data, version = public.site_page_drafts.version + 1, updated_by = auth.uid(), updated_at = now() returning version into v;
  update public.site_pages set live_version = v where id = p and data = d;
  return p;
end $$;
revoke all on function public.save_page_draft(uuid, int, jsonb), public.publish_page(uuid, int), public.restore_page_version(bigint) from public, anon;
grant execute on function public.save_page_draft(uuid, int, jsonb), public.publish_page(uuid, int), public.restore_page_version(bigint) to authenticated;

create trigger audit after insert or update or delete on public.site_pages for each row execute function private.audit();
insert into public.site_pages (path, builtin) select unnest(array['/', '/about', '/philosophy', '/pillars', '/levels', '/badges', '/guidebooks', '/traditions', '/forest-master', '/groups', '/start-a-group', '/events', '/shop', '/pricing', '/leader-resources', '/app', '/faq', '/contact', '/privacy']), true;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('site-images', 'site-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']) on conflict do nothing;
create policy "site images read" on storage.objects for select to authenticated using (bucket_id = 'site-images' and private.has_perm('pages.manage'));
create policy "site images add" on storage.objects for insert to authenticated with check (bucket_id = 'site-images' and private.has_perm('pages.manage'));
