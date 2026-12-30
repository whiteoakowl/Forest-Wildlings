// Reads the written books in content/guidebooks, content/leaders and content/library.
import { readFileSync, readdirSync } from 'node:fs'
import { leaderExtra } from './leaders/extra.mjs'
const at = f => new URL(f, import.meta.url)
const read = f => readFileSync(at(f), 'utf8')
export const pipe = f => read(f).split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|'))
const chapters = md => md.split(/^# /m).slice(1).map(c => { const i = c.indexOf('\n'); return [c.slice(0, i).trim(), c.slice(i + 1).trim()] })
export const lessons = new Map([...pipe('./badge-lessons-a.txt'), ...pipe('./badge-lessons-b.txt')].map(l => [l[0], { minutes: +l[1], steps: l[2].split(';').map(s => s.trim()), question: l[3] }]))
/** kind → extra chapter text, for one level */
export const guidebookExtras = id => new Map(chapters(read(`./guidebooks/${id}.md`)).map(([k, b]) => [k.replace('+', ''), b]))

/** The long story for a level. Blank lines are added so each line of dialogue is its own paragraph. */
export const longStory = id => new Map(chapters(read('./guidebooks/stories.md'))).get(String(id)).split('\n').join('\n\n').replace(/\*([^*\n]+)\*/g, '$1')

const ul = a => a.map(x => `- ${x}`).join('\n'), ol = a => a.map((x, i) => `${i + 1}. ${x}`).join('\n'), check = a => a.map(x => `[ ] ${x}`).join('\n')
// Forest Guardians spans four years, so its manual joins the notes for grades 9 and 10 with those for 11 and 12.
const [first, last] = leaderExtra.slice(5), both = k => `**Grades 9 and 10.** ${first[k]}\n\n**Grades 11 and 12.** ${last[k]}`
const joined = { ...first, questions: [...first.questions, ...last.questions], family: both('family'), manage: both('manage'), evaluate: both('evaluate') }
const meetings = pipe('./leaders/meetings.txt')
export function leaderManual(l, plans) {
  const x = l.id === 7 ? joined : leaderExtra[l.id - 1], mine = meetings.filter(m => +m[0] === l.id), p = x.plan
  const lesson = m => {
    const [, , title, aim, mats, open, steps, close, badge, vary] = m, [easier, harder] = vary.split(' / ')
    return `### ${title}\n**Aim:** ${aim}.\n**Materials:** ${mats}.\n**Supports badge:** ${badge}.\n${ol([`**Opening circle, ${p[1]} minutes.** ${open}.`, ...steps.split(';').map((s, i) => `${i === 0 ? `**Main work, ${p[2]} minutes.** ` : ''}${s}.`), `**Closing circle, ${p[3]} minutes.** Ask: ${close}`])}\n**Easier:** ${easier}. **Harder:** ${harder}.`
  }
  const supplies = [...new Set([...mine.flatMap(m => m[4].split(/,\s*/)), ...plans.flatMap(a => a[7])].map(s => s.trim().toLowerCase()).map(s => s[0].toUpperCase() + s.slice(1)))].sort()
  return [
    ['objectives', 'What we hope children learn', `${ul(l.learning)}\n\nThese aims are broad on purpose. Choose one or two for a meeting and notice them well.`],
    ['teaching', 'How to teach this level', `${l.description}\n\nBegin with free exploration, offer one clear invitation, then step back. Notice what holds attention and build the next meeting from it.\n\n### Managing the group\n${x.manage}\n! These ratios are our planning advice. Follow the law, your insurer or your site where they ask for more adults.`],
    ['schedule', 'Shape of a meeting', `A meeting at this level lasts about ${x.minutes} minutes.\n${ol([`**Arrive and explore, ${p[0]} minutes.** Free play inside the boundary while adults greet families and check medical notes.`, `**Opening circle, ${p[1]} minutes.** A greeting, the plan, and the safety signal.`, `**Main work, ${p[2]} minutes.** One activity, with a quieter choice beside it.`, `**Closing circle, ${p[3]} minutes.** Snack, one question, one thank-you.`, `**Leave no trace, ${p[4]} minutes.** Count tools, sweep the site and hand over to families.`])}\n\n${mine.length > 12 ? 'Twenty-four meetings follow, six to a season, so members can go two years without a repeat. The first three in each season suit grades 9 and 10, and the last three suit grades 11 and 12, but mix them as your group needs.' : 'Twelve meetings follow, three to a season.'} Meeting more often? Repeat each one with its harder or easier version and use the lesson plans in between. Children enjoy the second time more.`],
    ['preparation', 'Preparation checklist', `### A week before\n${check(['Read the plan and try the activity yourself', 'Confirm the site, permission and a wet-weather place', 'Confirm two or more screened adults and first aid cover', 'Send families the clothing list and any permission form'])}\n### On the day\n${check(['Walk the site and write down hazards and controls', 'Check the forecast and local fire or water warnings', 'Read allergies, medicines and access needs', 'Count sharp tools and lay out materials', 'Agree who watches the edge and who leads'])}\n### Afterward\n${check(['Record attendance, badge progress and service hours', 'Report any injury or concern the same day', 'Write one sentence about what to change'])}`],
    ['supplies', 'Supplies for the year', check(supplies)],
    ...['Autumn', 'Winter', 'Spring', 'Summer'].map(s => [`plan-${s.toLowerCase()}`, `${s} meeting plans`, mine.filter(m => m[1] === s).map(lesson).join('\n\n')]),
    ['activities', `${plans.length > 6 ? 'Twelve' : 'Six'} complete lesson plans`, plans.map(a => `### ${a[1]}\n**Time:** ${a[10]} minutes. **Season:** ${a[4] === 'any' ? 'any' : a[4]}.\n${a[5]}\n**Objectives:** ${a[6].join('; ')}.\n**Materials:** ${a[7].join(', ')}.\n**Preparation:** ${a[8]}\n${ol(a[9])}\n**Vary it:** ${a[14]}.\n**Go further:** ${a[13].join(' ')}\n**It is complete when:** ${a[12]}\n! ${a[11]}`).join('\n\n')],
    ['differentiation', 'Every child, every ability', `Ask the child and family what helps. Then change the task, not the welcome.\n- **Moving:** bring the work to a table or a wide path, choose a spot that wheels can reach, and make carrying a shared job.\n- **Seeing and hearing:** describe aloud, use touch and strong contrast, face the group, and use a visual signal along with a sound.\n- **Attention:** give one instruction at a time, a job for the hands and a clear end.\n- **Senses and worry:** say what will happen next, offer a quiet place and never force touch, taste or dark.\n- **Language:** show first, use pictures and pair with a friend.\n- **Money:** lend gear quietly, and never ask why.`],
    ['safety', 'Keeping everyone safe', `At least two screened adults who are not related are present whenever children are. Keep every conversation with a child in view of others. Set boundaries, signals and head counts before you begin.\n- Fires, tools, water, animals and wilderness travel need adults with suitable training, close by.\n- Stop when weather, ground or behavior changes. Nobody has ever regretted turning back early.\n- Never teach foraging, CPR or rescue as if this book were a certificate.\n- If a child tells you something worrying, listen, do not promise secrecy, write down their words and follow the safeguarding procedure the same day. In danger, call emergency services first.\n! This manual does not replace first aid, safeguarding or specialist training.`],
    ['assessment', 'Assessing badges fairly', `${x.evaluate}\n\nOpen the child's badge in the portal and read the requirements together. Record each one when you have seen it or reviewed evidence. If something is missing, say what remains and make time for another try. Adapt how a child shows a skill, but do not lower or add to an official requirement. The portal allows approval only when every requirement is recorded.`],
    ['discussion', 'Questions worth asking', `${ul(x.questions)}\n\nAsk one, then wait longer than feels comfortable. Follow the answer rather than your list.`],
    ['family', 'Working with families', x.family],
    ['projects', 'Seasonal projects and service', `### Through the year\n${ul(l.seasonal)}\n### Ways to serve\n${ul(l.service)}\n### Outdoor challenges\n${ul(l.outdoor)}`],
    ['advancement', 'Ready for the next level', `${ul(l.advance)}\n\nGrade and birthday suggest a level, but they do not decide it. Talk with the child and family, then record the achievements behind the decision. The Advancement and Ceremony Book has words for the crossing.`],
    ['notes', 'Leader notes', `~table Meeting|What worked|What to change x10\n~lines 6`],
  ]
}
export const libraryBooks = readdirSync(at('./library/')).filter(f => f.endsWith('.md')).sort().map(f => {
  const [head, ...rest] = read(`./library/${f}`).split(/\n(?=# )/), meta = Object.fromEntries(head.split('\n').map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]))
  return { slug: f.replace('.md', ''), ...meta, level: meta.level ? +meta.level : null, sections: chapters('\n' + rest.join('\n')) }
})
