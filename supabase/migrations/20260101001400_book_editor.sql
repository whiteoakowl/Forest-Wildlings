-- The guidebook editor. Work in progress is kept apart, so families keep reading the current book until it is updated.
create table public.guidebook_drafts (
  guidebook_id uuid primary key references public.guidebooks on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'array' and length(data::text) <= 900000), -- [{id, title, body}], in order
  version int not null default 1, waiting boolean not null default true, -- false once the book has been updated from it
  base text not null, -- what the chapters looked like when this work began
  updated_by uuid references public.profiles on delete set null, updated_at timestamptz not null default now()
);
create index on public.guidebook_drafts (updated_by);
alter table public.guidebook_drafts enable row level security;
revoke all on public.guidebook_drafts from anon, authenticated;
grant select, insert (guidebook_id, data, base, updated_by), update (data, version, waiting, base, updated_by, updated_at) on public.guidebook_drafts to authenticated;
grant all on public.guidebook_drafts to service_role;
create policy staff on public.guidebook_drafts for all to authenticated using (private.has_perm('curriculum.manage')) with check (private.has_perm('curriculum.manage') and updated_by = (select auth.uid()));

-- Lets chapters change places in one step.
alter table public.guidebook_sections drop constraint guidebook_sections_guidebook_id_position_key, add constraint guidebook_sections_guidebook_id_position_key unique (guidebook_id, position) deferrable initially immediate;

create function private.book_state(p_book uuid) returns text language sql stable set search_path = '' as
  $$ select md5(coalesce(string_agg(id::text || md5(title) || md5(body), ',' order by position), '')) from public.guidebook_sections where guidebook_id = p_book $$;
revoke all on function private.book_state(uuid) from public;
grant execute on function private.book_state(uuid) to authenticated;

create function public.save_book_draft(p_book uuid, p_version int, p_data jsonb) returns int language plpgsql set search_path = '' as $$
declare v int;
begin
  if p_version = 0 then
    insert into public.guidebook_drafts (guidebook_id, data, base, updated_by) values (p_book, p_data, private.book_state(p_book), auth.uid()) on conflict do nothing returning version into v;
  else
    update public.guidebook_drafts set data = p_data, version = version + 1, base = case when waiting then base else private.book_state(p_book) end, waiting = true, updated_by = auth.uid(), updated_at = now()
      where guidebook_id = p_book and version = p_version returning version into v;
  end if;
  if v is null then raise exception 'Someone else changed this book. Open it again to see their work.'; end if;
  return v;
end $$;
-- Puts the draft into the book in one step: all of it or none of it. Old chapter text stays in the version history.
create function public.publish_book(p_book uuid, p_version int) returns void language plpgsql set search_path = '' as $$
declare d public.guidebook_drafts; n int; gone int;
begin
  select * into d from public.guidebook_drafts where guidebook_id = p_book and version = p_version for update;
  if d is null then raise exception 'Someone else changed this book. Open it again to see their work.'; end if;
  if d.base <> private.book_state(p_book) then raise exception 'A chapter was changed outside this draft. Throw the draft away from the book’s page, then make your changes again.'; end if;
  if jsonb_array_length(d.data) = 0 then raise exception 'A book needs at least one chapter.'; end if;
  select count(*) into n from public.guidebook_sections s where s.guidebook_id = p_book and not exists (select 1 from jsonb_array_elements(d.data) c where c->>'id' = s.id::text);
  if n > 0 then
    delete from public.guidebook_sections s where s.guidebook_id = p_book and not exists (select 1 from jsonb_array_elements(d.data) c where c->>'id' = s.id::text);
    get diagnostics gone = row_count;
    if gone < n then raise exception 'You do not have permission to delete chapters. Put the missing chapter back with Undo.'; end if;
  end if;
  update public.guidebook_sections s set title = c.v->>'title', body = c.v->>'body', position = c.o from jsonb_array_elements(d.data) with ordinality c(v, o)
    where s.guidebook_id = p_book and s.id::text = c.v->>'id' and (s.title, s.body, s.position::int) is distinct from (c.v->>'title', c.v->>'body', c.o::int);
  insert into public.guidebook_sections (guidebook_id, position, kind, title, body) select p_book, c.o, 'chapter', c.v->>'title', c.v->>'body' from jsonb_array_elements(d.data) with ordinality c(v, o)
    where not exists (select 1 from public.guidebook_sections s where s.guidebook_id = p_book and s.id::text = c.v->>'id');
  update public.guidebook_drafts set waiting = false, version = version + 1, updated_by = auth.uid(), updated_at = now() where guidebook_id = p_book;
end $$;
revoke all on function public.save_book_draft(uuid, int, jsonb), public.publish_book(uuid, int) from public, anon;
grant execute on function public.save_book_draft(uuid, int, jsonb), public.publish_book(uuid, int) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('book-images', 'book-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']) on conflict do nothing;
create policy "book images read" on storage.objects for select to authenticated using (bucket_id = 'book-images' and private.has_perm('curriculum.manage'));
create policy "book images add" on storage.objects for insert to authenticated with check (bucket_id = 'book-images' and private.has_perm('curriculum.manage'));
