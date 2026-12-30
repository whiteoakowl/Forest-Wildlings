// Turns the files in content/ into an idempotent migration of official content, for a brand new database.
// A database that is already in use never runs that file again: write a new migration for it as well (see 20260101001600).
import { readFileSync, writeFileSync } from 'node:fs'
import { pillars, categories, levels, elders, traditions, award, world, stories, sections } from './levels.mjs'
import { safety } from './safety.mjs'
import { sources } from './sources.mjs'
import { guidebookExtras, longStory, leaderManual, lessons, libraryBooks } from './library.mjs'

const here = f => new URL(f, import.meta.url)
const rows = f => readFileSync(here(f), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|'))
const q = v => v == null ? 'null' : typeof v === 'number' ? String(v) : Array.isArray(v)
  ? (typeof v[0] === 'number' ? `'{${v}}'` : v.length ? `array[${v.map(q)}]` : `'{}'`) : `'${String(v).replaceAll("'", "''")}'`
const list = s => (s ?? '').split(/;\s*/).map(x => x.trim()).filter(Boolean)
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const insert = (t, cols, data) => `insert into public.${t} (${cols}) values\n${data.map(r => `(${r.map(q).join(',')})`).join(',\n')}\non conflict do nothing;\n`

const prep = ['Prepare a calm, child-height space and invite caregivers to join in.', 'Visit the site beforehand and gather reference guides for your region.', 'Check gear, forecast, permissions and adult numbers.', 'Match crops, animals and tasks to your climate and season.', 'Make a sample, inspect tools and set out one station per small group.', 'Test the investigation and prepare simple record sheets.', 'Confirm permission and priorities with the land manager.', 'Check individual needs and review the emergency plan.', 'Speak with the community partner about what is truly useful.', 'Choose roles that stretch each child without overwhelming them.']
const show = ['The child plays, shows or tells in their own way while a familiar adult watches.', 'The child shares notes, sketches or a guided walk and explains the evidence.', 'The child demonstrates the skill in a realistic setting and explains the choices made.', 'The child shows the living result or care log and explains what they would change.', 'The child presents finished work and explains materials, method and repairs.', 'The child explains question, method, results and limits.', 'The child shows the place before and after and explains who or what benefits.', 'The child demonstrates calmly and explains when to get help.', 'The child reflects on need, contribution and result, with partner feedback where possible.', 'The child gives examples and reflects on feedback from others.']
const extend = ['Repeat it in another season and notice what is different.', 'Compare your findings with another habitat or time of year.', 'Teach one part to a friend under supervision.', 'Keep a season log and share it with next year’s group.', 'Make one for somebody else.', 'Change one variable and test again.', 'Return in three months and record what lasted.', 'Practice with your household.', 'Invite a friend to join next time.', 'Set a new goal with someone you trust.']

const level = id => levels.find(l => l.id === id), age = ids => [level(ids[0]).min, level(ids.at(-1)).max]
const badges = rows('./badges.txt')
const names = new Set(badges.map(b => b[0]))
const need = (ok, msg) => { if (!ok) throw new Error(msg) }
const motifs = new Set()
const badgeRows = [], reqRows = []
for (const b of badges) {
  const [name, cat, pillar, lv, motif, desc, obj, mats, acts, d1, d2, d3, haz, rel] = b
  need(b.length === 14 && safety[haz], `Bad badge row: ${name}`)
  const ids = lv.split(',').map(Number), [lo, hi] = age(ids)
  const related = list(rel).filter(r => names.has(r)); need(related.length === list(rel).length, `Unknown related badge in ${name}`)
  const lesson = lessons.get(name); need(lesson, `No lesson for ${name}`)
  motifs.add(motif)
  badgeRows.push([slug(name), name, desc, +cat, pillar, ids, lo, hi, motif, list(obj), list(mats), prep[cat], list(acts), show[cat], safety[haz][0], safety[haz][1], [extend[cat]], related.map(slug), lesson.steps, lesson.minutes, lesson.question, 'published'])
  for (const [stage, s] of [['discover', d1], ['develop', d2], ['master', d3]]) list(s).forEach((t, i) => reqRows.push([slug(name), stage, i + 1, t[0].toUpperCase() + t.slice(1)]))
}
const activities = rows('./activities.txt').map(a => {
  const [title, lv, pillar, season, min, purpose, obj, mats, pre, steps, haz, done, ext, diff] = a
  need(a.length === 14 && safety[haz], `Bad activity row: ${title}`)
  return [slug(title), title, +lv, pillar, season, purpose, list(obj), list(mats), pre, list(steps), +min, safety[haz][0], done, [ext], diff, 'published']
})
const books = [], secs = []
for (const l of levels) {
  const i = l.id - 1, kid = `${l.slug}-guidebook`, lead = `${l.slug}-leader-guide`
  const own = activities.filter(a => a[2] === l.id)
  const extra = guidebookExtras(l.id), more = k => extra.has(k) ? `\n\n${extra.get(k)}` : ''
  const tidy = t => t.replace(/^• /gm, '- ')
  books.push([kid, l.id, 'guidebook', 'child', `The ${l.name} Guidebook`, `Stories, lessons, projects and journal pages for ${l.grades.replace('Grades', 'grades').replace('Ages', 'ages').replace('Kinder', 'kinder').replace('Grade ', 'grade ')}.`, 'published'],
    [lead, l.id, 'leader_manual', 'leader', `${l.name} Leader Manual`, `${own.length > 6 ? 'Twenty-four meeting plans, twelve' : 'Twelve meeting plans, six'} full lessons, supplies, safety and badge assessment.`, 'published'],
    [`${l.slug}-badge-workbook`, l.id, 'badge_workbook', 'child', `${l.name} Badge Workbook`, 'Every badge open to this level, with its requirements, a step-by-step lesson and space for evidence.', 'published'])
  const body = [['story', l.id === 7 ? 'Two stories to begin' : 'A story to begin', [world, ...(l.id === 7 ? [stories[5], longStory(6)] : []), stories[i], longStory(l.id)].join('\n\n')], ['introduction', `Welcome, ${l.name}`, `${l.tagline}\n\n${l.description}${more('introduction')}`],
    ...sections.map(([k, t, b]) => [k, t, (l.id === 7 ? `${tidy(b[5])}\n\n` : '') + tidy(b[i]) + more(k)])]
  for (const k of extra.keys()) need(k === 'introduction' || sections.some(s => s[0] === k), `Unknown chapter ${k} in level ${l.id}`)
  body.forEach((s, n) => secs.push([kid, n + 1, ...s]))
  leaderManual(l, own).forEach((s, n) => secs.push([lead, n + 1, ...s]))
  ;[['How to use this workbook', `Pick a badge that makes you curious. Read all three stages first, then begin with Discover.\n1. Do the step-by-step lesson with an adult present.\n2. Work through the requirements in any order your leader agrees to.\n3. Draw, write or stick in evidence.\n4. Show your leader, who records each requirement and approves the stage in the portal.\n5. Ask your family to order the patch from your achievements page.\n\nYou do not need every badge. A few, done slowly, are worth more than a full sash.\n! Read the safety note on each page with an adult before you start. Badge work is never done alone, and it is not professional certification.`],
    ['My badge plan', `Three badges I want to try, and why:\n~table Badge|Why it calls to me|Who can help me x3\nPillars I have tried so far:\n~grid compass:Explore, sprout:Cultivate, yarn:Create, shield:Protect, mountain:Grow, hands:Serve\nWhat I am proud of already:\n~lines 4`]].forEach(([t, b], n) => secs.push([`${l.slug}-badge-workbook`, n + 1, 'text', t, b]))
}
for (const b of libraryBooks) {
  books.push([b.slug, b.level, b.kind, b.audience, b.title, b.summary, 'published'])
  b.sections.forEach(([t, x], n) => secs.push([b.slug, n + 1, 'text', t, x]))
}
need(new Set(books.map(b => b[0])).size === books.length, 'Duplicate book')
for (const s of secs) need(s[4]?.trim().length > 8, `Empty chapter: ${s[0]} / ${s[3]}`)
const out = `-- GENERATED by content/build-seed.mjs. Edit the files in content/ and run "npm run seed:build".
-- Official Forest Wildlings curriculum. Existing rows are never overwritten.
${insert('pillars', 'key,name,description,position', pillars.map((p, i) => [...p, i + 1]))}
${insert('badge_categories', 'id,slug,name,description,color', categories.map((c, i) => [i, ...c]))}
${insert('levels', 'id,slug,name,grades,min_age,max_age,color,motif,tagline,description,learning_objectives,seasonal_activities,outdoor_challenges,practical_skills,service_opportunities,advancement_expectations,leadership_opportunities',
  [...levels, elders].map(l => [l.id, l.slug, l.name, l.grades, l.min, l.max, l.color, l.motif, l.tagline, l.description, l.learning, l.seasonal, l.outdoor, l.skills, l.service, l.advance, l.lead]))}
${insert('badges', 'slug,name,description,category_id,pillar_key,level_ids,min_age,max_age,motif,objectives,materials,preparation,activities,assessment,safety,approval_notes,extensions,related_slugs,lesson,lesson_minutes,discussion,status', badgeRows)}
insert into public.badge_requirements (badge_id, stage, position, body)
select b.id, v.stage, v.position, v.body from (values
${reqRows.map(r => `(${r.map(q).join(',')})`).join(',\n')}
) v(slug, stage, position, body) join public.badges b using (slug) where not exists (select 1 from public.badge_requirements r where r.badge_id = b.id);
${insert('curriculum_activities', 'slug,title,level_id,pillar_key,season,purpose,objectives,materials,preparation,instructions,minutes,safety,completion,extensions,differentiation,status', activities)}
${insert('guidebooks', 'slug,level_id,kind,audience,title,summary,status', books)}
insert into public.guidebook_sections (guidebook_id, position, kind, title, body)
select g.id, v.position, v.kind, v.title, v.body from (values
${secs.map(r => `(${r.map(q).join(',')})`).join(',\n')}
) v(slug, position, kind, title, body) join public.guidebooks g using (slug) on conflict do nothing;
${insert('traditions', 'slug,name,season,month,summary,description,position', traditions.map((t, i) => [...t, i + 1]))}
${insert('award_requirements', 'id,title,description,evidence', award.map((a, i) => [i + 1, ...a]))}
${insert('research_sources', 'title,author,publication,url,ideas,age_groups,areas_informed,usage_notes,review_status', sources)}`
writeFileSync(here('../supabase/migrations/20260101000700_official_content.sql'), out)
console.log({ badges: badgeRows.length, requirements: reqRows.length, activities: activities.length, books: books.length, sections: secs.length, words: secs.reduce((n, s) => n + s[4].split(/\s+/).length, 0), motifs: motifs.size })
