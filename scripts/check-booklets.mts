// Prints every activity booklet from the writing in content/booklets and checks it: one page for each activity, nothing left out, every drawing known.
// Usage: npx tsx scripts/check-booklets.mts [folder] [filter]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { crossword, make, searchGrid } from '../src/art/make'
import { parse, type Block } from '../src/lib/markup'
import { fromEditor, toEditor } from '../src/site/book'
import { printBook } from '../src/pdf/print'
const [dir = 'exports', only = ''] = process.argv.slice(2), bad: string[] = []
mkdirSync(dir, { recursive: true })
type Book = { slug: string; title: string; summary: string; audience: string; level: number; pages: [string, string][] }
const books = JSON.parse(readFileSync('content/booklets/pages.json', 'utf8')) as Book[]
const level: Record<number, [string, string, string, string]> = { 1: ['Little Wildlings', 'Ages 2, 3 and 4', '#c98a4b', 'fox'], 2: ['Meadow Seedlings', 'Kindergarten and Grade 1', '#729872', 'hedgehog'], 3: ['Wildwood Explorers', 'Grades 2 and 3', '#b37b65', 'raccoon'], 4: ['Oakwood Pathfinders', 'Grades 4 and 5', '#8f6b3f', 'owl'], 5: ['Wilderness Rangers', 'Grades 6–8', '#4f6f7a', 'wolf'], 7: ['Forest Guardians', 'Grades 9–12', '#334239', 'bear'], 8: ['Woodland Elders', 'Adults', '#6b5a7a', 'stag'] }
const known = ['part', 'chart']
for (const b of books.filter(b => new RegExp(only || '.').test(b.slug))) {
  const seen = (l: Block[], page: string): void => l.forEach(x => {
    if (x.t === 'side') { seen(x.a, page); seen(x.b, page) }
    if (x.t !== 'make' || known.includes(x.kind)) return
    const words = x.text.split('\n')
    if (!make(x.kind, x.n, x.text)) bad.push(`${b.slug} “${page}”: ${x.kind} could not be drawn`)
    if (x.kind === 'scene' && !make('scene', 0, words[0])!.alt) bad.push(`${b.slug} “${page}”: no such picture`)
    if (x.kind === 'cross' && crossword(words.map(w => [w.split('=')[0], w])).length !== words.length) bad.push(`${b.slug} “${page}”: a crossword answer did not fit`)
    if (x.kind === 'search' && !searchGrid(words, x.n, x.n >= 12).length) bad.push(`${b.slug} “${page}”: a word search word did not fit`)
    if (['tiles', 'outlines', 'count', 'stickers', 'maze'].includes(x.kind)) for (const w of words) if (!make('picture', 0, w.split(':')[0].trim())) bad.push(`${b.slug} “${page}”: no drawing for ${w}`)
  })
  for (const [t, body] of b.pages) { seen(parse(body), t); if (/^~(?!make |end$|side$|next$|lines \d+$|box .+ \d+$|table .+ x\d+$|grid |art )/m.test(body)) bad.push(`${b.slug} “${t}”: a mark was not understood`) }
  // The editor must give back every page as it found it.
  const again = fromEditor(toEditor(b.pages.map(([title, body]) => ({ id: null, title, body })))); b.pages.forEach(([t, body], i) => { if (JSON.stringify(parse(again[i].body)).replace(/\s+/g, ' ') !== JSON.stringify(parse(body)).replace(/\s+/g, ' ')) bad.push(`${b.slug} “${t}”: the editor changed it`) })
  const [name, grades, color, motif] = level[b.level]
  const pdf = await printBook({ title: b.title, summary: b.summary, kind: 'activity_booklet', edition: 'First edition', reviewed: null, level: { id: b.level, name, grades, color, motif }, sections: b.pages.map(([title, body]) => ({ title, body })), badges: [] }, (tight, over) => { for (const [i, k] of Object.entries(tight)) console.log(`  smaller type ${k.toFixed(2)}: ${b.pages[+i][0]}`); for (const i of over) bad.push(`${b.slug} “${b.pages[i][0]}”: does not fit on one page`) })
  const pages = (pdf.toString('latin1').match(/\/Type \/Page\b(?!s)/g) ?? []).length
  if (pages !== b.pages.length + 2) bad.push(`${b.slug}: ${pages} pages, expected ${b.pages.length + 2}`)
  writeFileSync(`${dir}/${b.slug}.pdf`, pdf); console.log(`${b.slug}: ${pages} pages, ${Math.round(pdf.length / 1024)} KB`)
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
console.log('Every activity booklet is right')
