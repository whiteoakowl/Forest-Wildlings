import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPage, cleanRich, every, problems } from '../../src/site/clean'
import { defaults } from '../../src/site/defaults'
import { blocks, goodLink, working } from '../../src/site/spec'
const wrap = (...content: unknown[]) => ({ root: { props: { title: 'T' } }, content })
test('nothing that runs or tricks can be saved in a page', () => {
  const bad = '<p onclick="x()" style="position:fixed;text-align:center">Hi<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">a</a><a href="//evil.example">b</a><a href="/\\evil.example">c</a><a href="https://ok.example" target="_top">d</a></p><iframe src="https://x"></iframe><svg/onload=alert(1)>'
  const out = cleanRich(bad); assert.equal(out, '<p style="text-align:center">Hi<a>a</a><a>b</a><a>c</a><a href="https://ok.example" rel="noopener">d</a></p>')
  for (const l of ['javascript:alert(1)', ' javascript:alert(1)', 'JaVaScRiPt:x', '//evil.example', '/\\evil.example', '\\\\evil', 'data:text/html,x', 'http://a.co', 'vbscript:x', 'java\nscript:x']) assert.ok(!goodLink(l), l)
  for (const l of ['/', '/groups?level=3', '#top', 'https://a.org/b', 'mailto:a@b.org', 'tel:+1 555-0100']) assert.ok(goodLink(l), l)
  const d = cleanPage(wrap({ type: 'Buttons', props: { id: 'b', items: [{ label: '<b>x', href: 'javascript:1', look: '"><script>' }] } }, { type: 'Image', props: { id: 'b', image: '../../secret.svg', alt: 5, dangerouslySetInnerHTML: { __html: 'x' } } }, { type: 'constructor' }, { type: 'Script', props: {} }, null, 7), '/about')
  assert.equal(d.content.length, 2); assert.deepEqual((d.content[0].props.items as object[])[0], { label: '<b>x', href: '', look: 'main' }); assert.equal(d.content[1].props.image, ''); assert.ok(!('dangerouslySetInnerHTML' in d.content[1].props)); assert.notEqual(d.content[0].props.id, d.content[1].props.id)
  for (const junk of [null, 5, 'x', [], { content: 'x' }, { root: null, content: [{ type: 'Section', props: null }] }]) assert.ok(cleanPage(junk, '/about').root.props)
  type N = { type: string; props: { id: string; content: N[] } }; let deep: N = { type: 'Section', props: { id: 'z', content: [] } }; for (let i = 0; i < 200; i++) deep = { type: 'Section', props: { id: `n${i}`, content: [deep] } }
  let n = 0; every(cleanPage(wrap(deep), '/about').content, () => n++); assert.ok(n < 12)
})
test('original designs are complete, unchanged by cleaning and ready to publish', () => {
  for (const [path, d] of Object.entries(defaults)) { const same = JSON.parse(JSON.stringify(cleanPage(d, path))); assert.deepEqual(same, JSON.parse(JSON.stringify(d)), path); assert.deepEqual(problems(d), [], path) }
  for (const [t, b] of Object.entries(blocks)) assert.deepEqual(Object.keys(b.d).sort(), Object.keys(b.f).sort(), t)
})
test('the working part of a page cannot be lost or doubled, and unfinished pages are explained', () => {
  const count = (path: string, ...c: unknown[]) => { let n = 0; every(cleanPage(wrap(...c), path).content, i => { if (i.type === 'Main') n++ }); return n }
  for (const p of Object.keys(working)) { assert.equal(count(p), 1); assert.equal(count(p, { type: 'Main' }, { type: 'Section', props: { content: [{ type: 'Main' }] } }), 1) } assert.equal(count('/about', { type: 'Main' }), 0)
  const p = problems(cleanPage(wrap({ type: 'Hero' }, { type: 'Hero' }, { type: 'Buttons', props: { items: [{ label: 'Go', href: '' }] } }, { type: 'Image', props: { image: '3f2b8c1e-1111-4222-8333-abcdefabcdef.jpg' } }), '/about')); assert.equal(p.length, 3)
})
