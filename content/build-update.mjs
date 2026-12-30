// Writes the curriculum changes made after the first database: badge work for each level, one guidebook per level, and the activity booklets.
// The output is a migration, so it runs on new databases and on ones already in use. Once it is live, do not change it: write a new one.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const here = f => new URL(f, import.meta.url), read = f => readFileSync(here(f), 'utf8')
const rows = f => read(f).split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|'))
const q = v => v == null ? 'null' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : `'${String(v).replaceAll("'", "''")}'`
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), list = s => (s ?? '').split(/;\s*/).map(x => x.trim()).filter(Boolean), up = s => s[0].toUpperCase() + s.slice(1)
const need = (ok, msg) => { if (!ok) throw new Error(msg) }
const values = l => l.map(r => `(${r.map(q).join(',')})`).join(',\n')
const badges = new Map(rows('./badges.txt').map(b => [b[0], b])), work = [], old = []
let count = 0
for (const [name, ...per] of rows('./badge-levels.txt')) {
  const b = badges.get(name); need(b, `Unknown badge ${name}`)
  const stage = [b[9], b[10], b[11]].map(list)
  old.push(...stage.flat().map(t => [slug(name), up(t)]))
  count++
  need(per.map(p => p[0]).join('') === '1234578', `${name} needs work for all seven levels`)
  const seen = new Set()
  for (const p of per) {
    const [, id, tasks] = p.match(/^(\d):(.+)$/), all = list(tasks).flatMap(t => /^=\d$/.test(t) ? stage[t[1] - 1] : [t])
    need(all.length && new Set(all).size === all.length && all.every(t => t.length < 200), `Bad work for ${name} ${id}`)
    for (const t of all) { need(!seen.has(t.toLowerCase()), `${name} has the same work twice: ${t}`); seen.add(t.toLowerCase()) }
    all.forEach((t, i) => work.push([slug(name), +id, i + 1, up(t)]))
  }
}
need(count === badges.size, 'A badge has no level work')
const words = [ // wording that named the old stages or the separate manuals
  ['Try a Discover badge that makes you curious.', 'Try a badge that makes you curious.'],
  ['Discover introduces a subject. Develop asks you to practice and show what you know.', 'Each badge has a page of work for your level. When you move up, you can earn it again with harder work.'],
  ['with several at Develop.', 'and kept my notes for each one.'], ['Aim for badges across five pillars and take one to Develop stage.', 'Aim for badges across five pillars.'],
  ['Has earned badges in five pillars, including one at Develop stage', 'Has earned badges in five pillars at this level'], ['Has completed two Develop-stage badges in different categories', 'Has completed two badges at this level in different categories'],
  ['Take one badge to Master stage. Master means you can apply it independently, complete a project or teach it.', 'Finish at least one badge at the Forest Guardians level. That means you can apply it independently, complete a project or teach it.'],
  ['three Master-stage badges', 'three badges at the Forest Guardians level'], ['Has completed at least one Master-stage badge', 'Has completed at least one badge at the Forest Guardians level'],
  ['with three at Master stage.', 'with three at the Forest Guardians level.'], ['Discover stage is awareness only.', 'Without that instructor, keep to awareness only.'], ['for Develop and Master.', 'before approving course work.'],
  ['This manual does not replace first aid', 'This guidebook does not replace first aid'],
]
const swap = col => words.reduce((s, [a, b]) => `replace(${s}, ${q(a)}, ${q(b)})`, col), any = col => `(${words.map(([a]) => `position(${q(a)} in ${col}) > 0`).join(' or ')})`
const kids = ['little-wildlings', 'seedlings', 'explorers', 'pathfinders', 'rangers', 'guardians']
const books = existsSync(here('./booklets/')) ? readdirSync(here('./booklets/')).filter(f => f.endsWith('.md')).sort().map(f => {
  // Short forms: "== Name" starts a part, "~scene name" and "~done" stand for whole pieces, and "~kind 5" for "~make kind 5".
  const text = read(`./booklets/${f}`).replace(/^== (.+)\n(# .+)$/gm, '$2\n~make part\n$1\n~end')
    .replace(/^\[ \] .+$/gm, l => l.replace(/ \[ \] /g, '\n[ ] ')).replace(/^~scene (\S+)$/gm, '~make scene\n$1\n~end').replace(/^~done$/gm, '~make done\n~end').replace(/^~(picture|tiles|outlines|match|count|search|maze|cross|trace|leaves|stickers|award|chart)\b/gm, '~make $1')
  const [head, ...rest] = text.split(/\n(?=# )/), meta = Object.fromEntries(head.split('\n').map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]))
  return { slug: f.replace(/^\d-|\.md$/g, ''), ...meta, level: +meta.level, pages: rest.map(c => { const i = c.indexOf('\n'); return [c.slice(2, i).trim(), c.slice(i + 1).trim()] }) }
}) : []
for (const b of books) for (const [t, x] of b.pages) need(t && x.length > 8, `Empty page in ${b.slug}: ${t}`)
writeFileSync(here('./booklets/pages.json'), JSON.stringify(books))
writeFileSync(here('../supabase/migrations/20260101002100_level_content.sql'), `-- GENERATED by content/build-update.mjs.
-- 1. Badge work for each level. The old official stage work goes, unless a child has already done some of it: then it is hidden and kept.
create temp table old_work (slug text, body text) on commit drop;
insert into old_work values
${values(old)};
update public.badge_requirements r set retired = true from public.badges b, old_work o where b.id = r.badge_id and o.slug = b.slug and o.body = r.body and r.level_id is null and r.kind = 'requirement' and r.details = '' and r.file_path is null
  and exists (select 1 from public.badge_requirement_completions c where c.requirement_id = r.id);
delete from public.badge_requirements r using public.badges b, old_work o where b.id = r.badge_id and o.slug = b.slug and o.body = r.body and r.level_id is null and r.kind = 'requirement' and r.details = '' and r.file_path is null
  and not exists (select 1 from public.badge_requirement_completions c where c.requirement_id = r.id);
-- Every badge booklet has a page for all seven levels.
update public.badges set level_ids = '{1,2,3,4,5,7,8}';
insert into public.badge_requirements (badge_id, level_id, position, body)
select b.id, v.level_id, v.position, v.body from (values
${values(work)}
) v(slug, level_id, position, body) join public.badges b using (slug);

-- 2. One guidebook for each level: the leaders' chapters move into it, with any changes made to them. The empty manuals are archived.
update public.guidebook_sections s set guidebook_id = k.id, position = s.position + 200, for_leaders = true from public.guidebooks m, public.guidebooks k, unnest(array[${kids.map(q)}]) v
  where m.slug = v || '-leader-guide' and k.slug = v || '-guidebook' and s.guidebook_id = m.id;
update public.guidebook_sections s set position = n.p from (select s.id, row_number() over (partition by s.guidebook_id order by s.position)::int p from public.guidebook_sections s join public.guidebooks g on g.id = s.guidebook_id where g.slug = any (array[${kids.map(k => q(k + '-guidebook'))}])) n where n.id = s.id and n.p <> s.position;
update public.guidebooks set status = 'retired' where slug = any (array[${kids.flatMap(k => [q(k + '-leader-guide'), q(k + '-badge-workbook')])}]) and status = 'published';
-- The level badge booklets are archived too: every badge now has its own.
update public.guidebooks set summary = rtrim(summary, '.') || '. Meeting plans and lessons for leaders at the back.' where slug = any (array[${kids.map(k => q(k + '-guidebook'))}]) and position('for leaders' in summary) = 0;

-- 3. Wording that named the old stages.
update public.guidebook_sections set body = ${swap('body')} where ${any('body')};
update public.levels set advancement_expectations = array(select ${swap('x')} from unnest(advancement_expectations) with ordinality t(x, n) order by n) where ${any("array_to_string(advancement_expectations, '|')")};
update public.award_requirements set description = ${swap('description')} where ${any('description')};
update public.badges set safety = ${swap('safety')}, approval_notes = ${swap('approval_notes')} where ${any("(safety || '|' || approval_notes)")};
${books.length ? `
-- 4. The activity booklets: same books, same addresses, new pages. History keeps the old pages.
create temp table new_pages (slug text, position int, title text, body text) on commit drop;
insert into new_pages values
${values(books.flatMap(b => b.pages.map(([t, x], i) => [b.slug, i + 1, t, x])))};
insert into public.guidebooks (slug, level_id, kind, audience, title, summary, status) values
${values(books.map(b => [b.slug, b.level, 'activity_booklet', b.audience, b.title, b.summary, 'published']))}
on conflict (slug) do update set title = excluded.title, summary = excluded.summary;
delete from public.guidebook_sections s using public.guidebooks g where g.id = s.guidebook_id and g.slug in (select slug from new_pages);
insert into public.guidebook_sections (guidebook_id, position, kind, title, body) select g.id, p.position, 'page', p.title, p.body from new_pages p join public.guidebooks g using (slug);
` : ''}`)
console.log({ work: work.length, books: books.map(b => `${b.slug} ${b.pages.length}`) })
