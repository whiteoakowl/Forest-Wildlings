// Turns the files in content/ into an idempotent migration of official content.
import { readFileSync, writeFileSync } from 'node:fs'
import { pillars, categories, levels, traditions, award, world, stories, sections } from './levels.mjs'
import { safety } from './safety.mjs'
import { sources } from './sources.mjs'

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

const age = ids => [levels[ids[0] - 1].min, levels[ids.at(-1) - 1].max]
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
  motifs.add(motif)
  badgeRows.push([slug(name), name, desc, +cat, pillar, ids, lo, hi, motif, list(obj), list(mats), prep[cat], list(acts), show[cat], safety[haz][0], safety[haz][1], [extend[cat]], related.map(slug), 'published'])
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
  books.push([kid, l.id, 'child', `The ${l.name} Guidebook`, `Stories, skills and seasons for ${l.grades.replace('Grades', 'grades')}.`, 'published'],
    [lead, l.id, 'leader', `${l.name} Leader Guide`, 'Planning, teaching, safety and assessment for leaders.', 'published'])
  const body = [['story', 'A story to begin', `${world}\n\n${stories[i]}`], ['introduction', `Welcome, ${l.name}`, `${l.tagline}\n\n${l.description}`],
    ...sections.map(([k, t, b]) => [k, t, b[i]])]
  body.forEach((s, n) => secs.push([kid, n + 1, ...s]))
  const ul = a => a.map(x => `• ${x}`).join('\n')
  const guide = [
    ['objectives', 'What we hope children learn', ul(l.learning)],
    ['teaching', 'How to teach this level', `${l.description}\n\nBegin with free exploration, offer one clear invitation, then step back. Notice what holds attention and build the next meeting from it. Close with a circle where anyone may share and anyone may pass.`],
    ['preparation', 'Before each meeting', ul(['Visit the site and complete a written risk-benefit check', 'Confirm adult numbers, screening and first aid cover', 'Review allergies, permissions and accessibility', 'Check the weather and prepare a second plan', 'Lay out materials and count sharp items'])],
    ['activities', 'Activities, materials and timing', own.map(a => `${a[1]} (${a[10]} minutes, ${a[4] === 'any' ? 'any season' : a[4]})\n${a[5]}\nMaterials: ${a[7].join(', ')}.\nPreparation: ${a[8]}\n${a[9].map((s, n) => `${n + 1}. ${s}`).join('\n')}`).join('\n\n')],
    ['safety', 'Keeping everyone safe', 'At least two screened adults who are not related should be present whenever children are. Keep every conversation with a child in view of others. Set boundaries, signals and head counts before you begin. Fires, tools, water, animals and wilderness travel need close supervision by adults with suitable experience. Stop when conditions change. Report every concern through the safeguarding procedure.'],
    ['differentiation', 'Meeting children where they are', `${own.map(a => `${a[1]}: ${a[14]}.`).join('\n')}\n\nAsk families what helps their child. Offer choices in how to move, speak, record and rest.`],
    ['assessment', 'Assessing badges fairly', 'Look for honest effort and understanding, not polish. Let children show, build, draw, speak or teach. Record each requirement when you have seen it or reviewed evidence. If something is missing, say what remains and make time for another try. Do not lower or add to official requirements; adapt how a child shows them.'],
    ['advancement', 'Ready for the next level', `${ul(l.advance)}\n\nGrade and birthday suggest a level, but they do not decide it. Talk with the child and family, then record the achievements behind the decision.`]]
  guide.forEach((s, n) => secs.push([lead, n + 1, ...s]))
}
const out = `-- GENERATED by content/build-seed.mjs. Edit the files in content/ and run "npm run seed:build".
-- Official Forest Wildlings curriculum. Existing rows are never overwritten.
${insert('pillars', 'key,name,description,position', pillars.map((p, i) => [...p, i + 1]))}
${insert('badge_categories', 'id,slug,name,description,color', categories.map((c, i) => [i, ...c]))}
${insert('levels', 'id,slug,name,grades,min_age,max_age,color,motif,tagline,description,learning_objectives,seasonal_activities,outdoor_challenges,practical_skills,service_opportunities,advancement_expectations,leadership_opportunities',
  levels.map(l => [l.id, l.slug, l.name, l.grades, l.min, l.max, l.color, l.motif, l.tagline, l.description, l.learning, l.seasonal, l.outdoor, l.skills, l.service, l.advance, l.lead]))}
${insert('badges', 'slug,name,description,category_id,pillar_key,level_ids,min_age,max_age,motif,objectives,materials,preparation,activities,assessment,safety,approval_notes,extensions,related_slugs,status', badgeRows)}
insert into public.badge_requirements (badge_id, stage, position, body)
select b.id, v.stage, v.position, v.body from (values
${reqRows.map(r => `(${r.map(q).join(',')})`).join(',\n')}
) v(slug, stage, position, body) join public.badges b using (slug) where not exists (select 1 from public.badge_requirements r where r.badge_id = b.id);
${insert('curriculum_activities', 'slug,title,level_id,pillar_key,season,purpose,objectives,materials,preparation,instructions,minutes,safety,completion,extensions,differentiation,status', activities)}
${insert('guidebooks', 'slug,level_id,audience,title,summary,status', books)}
insert into public.guidebook_sections (guidebook_id, position, kind, title, body)
select g.id, v.position, v.kind, v.title, v.body from (values
${secs.map(r => `(${r.map(q).join(',')})`).join(',\n')}
) v(slug, position, kind, title, body) join public.guidebooks g using (slug) on conflict do nothing;
${insert('traditions', 'slug,name,season,month,summary,description,position', traditions.map((t, i) => [...t, i + 1]))}
${insert('award_requirements', 'id,title,description,evidence', award.map((a, i) => [i + 1, ...a]))}
${insert('research_sources', 'title,author,publication,url,ideas,age_groups,areas_informed,usage_notes,review_status', sources)}`
writeFileSync(here('../supabase/migrations/20260101000700_official_content.sql'), out)
console.log({ badges: badgeRows.length, requirements: reqRows.length, activities: activities.length, books: books.length, sections: secs.length, motifs: motifs.size })
