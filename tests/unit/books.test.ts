import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parse } from '../../src/lib/markup'
import { bookProblems, fromEditor, toEditor, type Chapter } from '../../src/site/book'
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const files = readdirSync('content', { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.md') && !f.endsWith('README.md') && !f.startsWith('booklets'))
const books = files.map(f => ({ f, chapters: readFileSync(`content/${f}`, 'utf8').split(/^# /m).slice(1).map((c, i): Chapter => ({ id: id(i), title: c.split('\n')[0].trim(), body: c.split('\n').slice(1).join('\n').trim(), leaders: i % 5 === 4 })) }))
// The activity booklets are written in a shorter hand. These are their pages as they are stored.
for (const b of JSON.parse(readFileSync('content/booklets/pages.json', 'utf8')) as { slug: string; pages: [string, string][] }[]) books.push({ f: b.slug, chapters: b.pages.map(([title, body], i) => ({ id: id(i), title, body, leaders: false })) })
const words = (s: string) => ({ content: [{ type: 'Chapter', props: { title: 'T', content: [{ type: 'Words', props: { text: s } }] } }] })
test('every book opens in the editor and comes back the same', () => {
  let n = 0; assert.ok(books.length > 10)
  for (const b of books) {
    const again = JSON.parse(JSON.stringify(toEditor(b.chapters))); assert.deepEqual(fromEditor(again, b.chapters), b.chapters, b.f)
    // Even with nothing to compare with, the pieces mean the same.
    fromEditor(again).forEach((c, i) => { assert.deepEqual(toEditor([c]).content[0].props.content, toEditor([b.chapters[i]]).content[0].props.content, `${b.f}: ${c.title}`); n++ })
  }
  assert.ok(n > 100)
})
test('what is written in the editor becomes safe, plain book text', () => {
  const body = (s: string) => fromEditor(words(s))[0].body
  assert.equal(body('<p>One <strong>big</strong> oak<br>tree</p><ul><li><p>a &amp; b</p><ul><li><p>under</p></li></ul></li><li><p>c</p></li></ul><ol><li><p>x</p></li></ol><ol><li><p>y</p></li></ol><p></p><p>End</p>'), 'One **big** oak\ntree\n\n- a & b\n- under\n- c\n\n1. x\n\n1. y\n\nEnd')
  assert.equal(body('<p>Hi<script>alert(1)</script><img src=x onerror=alert(1)></p>'), 'Hi'); assert.equal(body('<p>1 &lt; 2</p>'), '1 < 2')
  const made = fromEditor({ content: [{ type: 'Art', props: { motif: 'evil"><script>', size: 'huge' } }, { type: 'Chapter', props: { section: id(1), title: 'A', content: [{ type: 'Photo', props: { image: '../x.svg' } }, { type: 'Table', props: { items: [{ text: 'a|b' }, { text: 'c' }], rows: '3' } }, { type: 'Side', props: { a: [{ type: 'Heading', props: { text: 'L' } }], b: [{ type: 'Side', props: { a: [{ type: 'Lines', props: { n: '2' } }], b: [] } }] } }, { type: 'Chapter', props: { title: 'inner', content: [{ type: 'Heading', props: { text: 'Kept' } }] } }] } }, { type: 'Chapter', props: { section: id(1), title: 'Copy', content: [] } }] }, [{ id: id(1), title: 'A', body: 'old' }])
  assert.deepEqual(made.map(c => [c.id, c.title]), [[null, 'A new chapter'], [id(1), 'A'], [null, 'Copy']]); assert.equal(made[0].body, '~art leaf')
  assert.equal(made[1].body, '~table a b|c x3\n\n~side\n### L\n~next\n~lines 2\n~end\n\n### Kept'); assert.deepEqual(parse(made[1].body).map(b => b.t), ['table', 'side', 'h'])
  assert.deepEqual(bookProblems(made), ['“Copy” is empty.']); assert.equal(bookProblems([]).length, 1); assert.equal(bookProblems([{ id: null, title: '', body: '~photo 3f2b8c1e-1111-4222-8333-abcdefabcdef.jpg normal ' }]).length, 2)
  for (const junk of [null, 5, {}, { content: 'x' }, { content: [null, { type: 'toString' }] }]) assert.deepEqual(fromEditor(junk), [])
})
