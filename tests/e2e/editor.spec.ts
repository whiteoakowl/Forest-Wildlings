import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { login, person, sys, world } from './helpers'
test.describe.configure({ mode: 'parallel' })
const tag = () => Math.random().toString(36).slice(2, 7), canvas = (p: Page) => p.frameLocator('iframe').first(), state = (p: Page, t: string) => expect(p.getByRole('region', { name: /editor$/ }).getByRole('status').filter({ hasText: t }).first()).toBeVisible({ timeout: 10_000 })
const idOf = async (path: string) => (await sys.from('site_pages').select('id').eq('path', path).single()).data!.id
async function open(p: Page, path: string) { await p.setViewportSize({ width: 1440, height: 900 }); await p.goto(`/admin/pages/${await idOf(path)}`); await expect(canvas(p).locator('h1')).toBeVisible({ timeout: 15_000 }) }
/** A real drag with the mouse, from the list of blocks to a place on the page. */
async function drag(p: Page, from: Locator, to: Locator) {
  // The canvas is a page of its own: wait until both ends are laid out and have stopped moving.
  let last = ''; await expect.poll(async () => { const now = JSON.stringify([await from.boundingBox(), await to.boundingBox()]), still = now === last && !now.includes('null'); last = now; return still }, { intervals: [150] }).toBe(true)
  const [a, b] = JSON.parse(last) as { x: number; y: number; width: number; height: number }[], x = b.x + b.width / 2, y = b.y + b.height / 2
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + a.width / 2 + 15, a.y + a.height / 2 + 5, { steps: 4 }); await p.mouse.move(x, y, { steps: 25 }); await p.waitForTimeout(300); await p.mouse.move(x, y + 3, { steps: 3 }); await p.waitForTimeout(200); await p.mouse.up()
}
const block = (p: Page, name: string) => p.getByTestId(`drawer-item:${name}`)
const retitle = async (p: Page, t: string) => { const w = canvas(p).locator('h1 span'); await w.click(); await expect(w).toHaveAttribute('contenteditable', 'plaintext-only'); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type(t) }
const add = async (p: Page, title: string, address: string) => { await p.goto('/admin/pages'); await p.getByText('Add a page').click(); await p.getByLabel('Name', { exact: true }).fill(title); await p.getByLabel('Address').fill(address); await p.getByRole('button', { name: 'Make the page' }).click() }

test('make a page, drag blocks in, publish it, change it and go back', async ({ browser, page: visitor }) => {
  test.setTimeout(80_000)
  const { page: p } = await person(browser, `ed${tag()}`, 'org_admin'), at = `camp-${tag()}`; await p.setViewportSize({ width: 1440, height: 900 }); p.on('dialog', d => d.accept())
  await add(p, 'About', 'about'); await expect(p.getByText('The site already uses that address')).toBeVisible(); await p.getByLabel('Address').fill(at); await p.getByRole('button', { name: 'Make the page' }).click()
  await expect(canvas(p).locator('h1')).toHaveText('About', { timeout: 15_000 }); expect((await visitor.request.get(`/${at}`)).status()).toBe(404)
  await drag(p, block(p, 'Checklist'), canvas(p).getByText('Write here, or drag blocks')); await expect(canvas(p).getByText('First thing')).toBeVisible()
  await p.getByRole('button', { name: 'Undo' }).click(); await expect(canvas(p).getByText('First thing')).toHaveCount(0); await p.getByRole('button', { name: 'Redo' }).click(); await expect(canvas(p).getByText('First thing')).toBeVisible()
  await drag(p, block(p, 'Buttons'), canvas(p).getByText('First thing')); await expect(canvas(p).getByText('Learn more')).toBeVisible()
  // Type straight on the page.
  await retitle(p, 'Camp under the pines'); await expect(canvas(p).locator('h1')).toHaveText('Camp under the pines')
  await state(p, 'Changes not saved yet'); await p.getByRole('button', { name: 'Save draft' }).click(); await state(p, 'Draft saved'); expect((await visitor.request.get(`/${at}`)).status()).toBe(404)
  const [look] = await Promise.all([p.context().waitForEvent('page'), p.getByRole('button', { name: 'Preview' }).click()]); await expect(look.getByText('This is your draft')).toBeVisible({ timeout: 10_000 }); await expect(look.locator('h1')).toHaveText('Camp under the pines')
  await p.getByRole('button', { name: 'Publish' }).click(); await state(p, 'Published')
  await visitor.goto(`/${at}`); await expect(visitor.locator('h1')).toHaveText('Camp under the pines'); await expect(visitor.getByText('First thing')).toBeVisible(); await expect(visitor.getByRole('link', { name: 'Learn more' })).toHaveAttribute('href', '/about'); await expect(visitor).toHaveTitle(/^About/)
  expect((await new AxeBuilder({ page: visitor }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]); expect(await (await visitor.request.get('/sitemap.xml')).text()).toContain(`/${at}<`)
  // Change it, then bring the old one back.
  await retitle(p, 'A mistake'); await p.getByRole('button', { name: 'Publish' }).click(); await state(p, 'Published'); await visitor.reload(); await expect(visitor.locator('h1')).toHaveText('A mistake')
  await p.goto(`/admin/pages/${await idOf(`/${at}`)}/history`); await p.getByRole('button', { name: 'Open in the editor' }).nth(1).click(); await expect(canvas(p).locator('h1')).toHaveText('Camp under the pines', { timeout: 15_000 }); await visitor.reload(); await expect(visitor.locator('h1')).toHaveText('A mistake')
  await p.getByRole('button', { name: 'Publish' }).click(); await state(p, 'Published'); await visitor.reload(); await expect(visitor.locator('h1')).toHaveText('Camp under the pines')
  await p.goto('/admin/pages'); const row = p.getByRole('listitem').filter({ hasText: `/${at}` }); await row.getByRole('button', { name: 'Take down' }).click(); await expect.poll(async () => (await visitor.request.get(`/${at}`)).status()).toBe(404)
  await row.getByRole('button', { name: 'Delete' }).click(); await expect(p.getByText(`/${at}`)).toHaveCount(0)
})
test('unfinished pages do not go live, a working part stays, and two people do not overwrite each other', async ({ browser }) => {
  test.setTimeout(60_000)
  const { page: p } = await person(browser, `pe${tag()}`, 'page_editor'); p.on('dialog', d => d.accept())
  await p.goto('/admin/inbox'); await expect(p.getByText('This trail ends here')).toBeVisible()
  await add(p, 'Unfinished', `half-${tag()}`); await expect(canvas(p).locator('h1')).toHaveText('Unfinished', { timeout: 15_000 }); await expect(p.getByRole('button', { name: 'Delete' })).toHaveCount(0)
  const second = await p.context().newPage(); await second.setViewportSize({ width: 1440, height: 900 }); await second.goto(p.url()); await expect(canvas(second).locator('h1')).toBeVisible({ timeout: 15_000 })
  await p.setViewportSize({ width: 1440, height: 900 }); await drag(p, block(p, 'Buttons'), canvas(p).getByText('Write here, or drag')); await canvas(p).locator('[data-puck-component^="Buttons"]').click()
  await p.getByRole('button', { name: /Learn more/ }).filter({ visible: true }).first().click(); const to = p.getByLabel('Goes to').filter({ visible: true }); await to.fill('javascript:alert(1)'); await expect(p.getByText('Start with / for a page here').filter({ visible: true })).toBeVisible()
  await p.getByRole('button', { name: 'Publish' }).click(); await expect(p.getByRole('alert').filter({ hasText: '“Learn more” does not go anywhere yet' })).toBeVisible({ timeout: 10_000 }); await p.getByRole('button', { name: 'Close this' }).click()
  await second.getByRole('button', { name: 'Save draft' }).click(); await state(second, 'Someone else changed this page')
  await open(p, '/badges'); await canvas(p).getByRole('button', { name: 'Show badges' }).click({ force: true }); await expect(p.getByRole('heading', { name: 'Working part: badge search' }).filter({ visible: true })).toBeVisible(); await expect(canvas(p).getByRole('button', { name: 'Choose the block around this one' })).toBeVisible(); await expect(canvas(p).getByRole('button', { name: 'Delete' })).toHaveCount(0)
  await canvas(p).getByRole('button', { name: 'Choose the block around this one' }).click(); await expect(p.getByRole('heading', { name: 'Section', exact: true }).filter({ visible: true })).toBeVisible(); await expect(canvas(p).getByRole('button', { name: 'Delete' })).toHaveCount(0); await expect(p).toHaveURL(/admin\/pages/)
})
test('pictures: permission first, then shown to visitors', async ({ browser }) => {
  test.setTimeout(60_000)
  const { page: p } = await person(browser, `pi${tag()}`, 'org_admin'), at = `pic-${tag()}`; p.on('dialog', d => d.accept()); await add(p, 'Pictures', at); await expect(canvas(p).locator('h1')).toBeVisible({ timeout: 15_000 }); await p.setViewportSize({ width: 1440, height: 900 })
  await p.getByRole('button', { name: 'Pictures', exact: true }).click(); await block(p, 'Image').scrollIntoViewIfNeeded(); await drag(p, block(p, 'Image'), canvas(p).getByText('Write here, or drag')); await canvas(p).locator('[data-puck-component^="Image"]').click()
  const file = p.getByLabel(/^Upload/).filter({ visible: true }); await expect(file).toBeDisabled(); await p.getByLabel(/No child can be recognized/).filter({ visible: true }).check(); await file.setInputFiles('public/icons/icon-192.png'); await expect(canvas(p).locator('figure img')).toBeVisible({ timeout: 10_000 })
  await p.getByRole('button', { name: 'Publish' }).click(); await expect(p.getByRole('alert').filter({ hasText: 'has no description' })).toBeVisible({ timeout: 10_000 }); await p.getByRole('button', { name: 'Close this' }).click()
  await p.getByLabel(/What the picture shows/).filter({ visible: true }).fill('A small forest'); await p.getByRole('button', { name: 'Publish' }).click(); await state(p, 'Published')
  const v = await (await browser.newContext()).newPage(); await v.goto(`/${at}`); const img = v.getByRole('img', { name: 'A small forest' }); await expect(img).toBeVisible(); expect(await img.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(50)
  await sys.from('site_pages').delete().eq('path', `/${at}`)
})
test('families, leaders and children cannot reach the page editor', async ({ browser }) => {
  const w = await world(), id = await idOf('/about')
  for (const who of [w.parent, w.child]) { const p = await (await browser.newContext()).newPage(); await login(p, who); for (const u of ['/admin/pages', `/admin/pages/${id}`, `/admin/pages/${id}/preview`, `/admin/pages/${id}/history`]) { await p.goto(u); await expect(p.locator('iframe')).toHaveCount(0); await expect(p.getByText('This is your draft')).toHaveCount(0); await expect(p.getByText(/Old versions of/)).toHaveCount(0) } }
})
test('every public page opens in the editor without errors', async ({ browser }) => {
  test.setTimeout(80_000)
  const { page: p } = await person(browser, `al${tag()}`, 'org_admin'), bad: string[] = []; p.on('pageerror', e => bad.push(`${p.url()} ${e.message}`)); p.on('console', m => { if (m.type() === 'error') bad.push(m.text()) })
  const { data } = await sys.from('site_pages').select('path').eq('builtin', true); expect(data).toHaveLength(17)
  for (const x of data!) await open(p, x.path); expect(bad).toEqual([])
})
test('a page altered behind the editor’s back still cannot run anything', async ({ page }) => {
  const at = `bad-${tag()}`, evil = '<p>Hello<img src=x onerror="window.hit=1"><script>window.hit=1</script><a href="javascript:window.hit=1">go</a></p>'
  const { error } = await sys.from('site_pages').insert({ path: `/${at}`, title: '<script>window.hit=1</script>', menu: 'top', data: { root: { props: { title: '</title><script>window.hit=1</script>' } }, content: [{ type: 'Hero', props: { id: 'a', title: '<img src=x onerror="window.hit=1">', text: evil, content: [] } }, { type: 'Buttons', props: { id: 'b', items: [{ label: 'Press', href: 'javascript:window.hit=1' }] } }, { type: 'Nope', props: {} }] } }); expect(error).toBeNull()
  await page.goto(`/${at}`); await expect(page.getByText('Hello')).toBeVisible(); await expect(page.locator('main script, main img')).toHaveCount(0); await expect(page.getByText('Press')).toHaveCount(0); await expect(page.locator('main a')).not.toHaveAttribute('href', /./); expect(await page.evaluate(() => (window as unknown as { hit?: number }).hit)).toBeUndefined()
  await sys.from('site_pages').delete().eq('path', `/${at}`)
})

test('guidebooks: drag pieces in, move a chapter, check the draft and print it, then update the book', async ({ browser }) => {
  test.setTimeout(90_000)
  const t = tag(), g = (await sys.from('guidebooks').insert({ slug: `drag-${t}`, kind: 'guidebook', audience: 'child', title: `Drag ${t}`, summary: 's', status: 'published' }).select('id').single()).data!.id
  await sys.from('guidebook_sections').insert([{ guidebook_id: g, position: 1, kind: 'story', title: 'First chapter', body: 'An **old** oak.\n\n~lines 3', for_leaders: false }, { guidebook_id: g, position: 2, kind: 'chapter', title: 'Second chapter', body: '- moss\n- fern', for_leaders: true }])
  const w = await world(), kid = await (await browser.newContext()).newPage(); await login(kid, w.child); await kid.goto(`/library/drag-${t}`); await expect(kid.getByText('First chapter').first()).toBeVisible()
  const { page: p } = await person(browser, `bk${tag()}`, 'org_admin'); await p.setViewportSize({ width: 1440, height: 900 }); p.on('dialog', d => d.accept())
  await p.goto(`/admin/guidebooks/${g}`); await p.getByRole('link', { name: 'Open the book editor' }).click(); await expect(canvas(p).getByText('old', { exact: true })).toBeVisible({ timeout: 15_000 })
  await drag(p, block(p, 'Safety'), canvas(p).getByText('An old oak.')); await expect(canvas(p).getByText('What a grown-up should watch for.')).toBeVisible()
  await block(p, 'Hunt').scrollIntoViewIfNeeded(); await drag(p, block(p, 'Hunt'), canvas(p).getByText('fern')); await expect(canvas(p).getByText('Snail')).toBeVisible()
  // Swap the chapters with a drag on the page itself.
  const two = canvas(p).locator('h2', { hasText: 'Second chapter' })
  const b = (await two.boundingBox())!, a = (await canvas(p).locator('h2', { hasText: 'First chapter' }).boundingBox())!, x = b.x + b.width * .8
  await p.mouse.move(x, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(x, b.y - 10, { steps: 6 }); await p.mouse.move(x, a.y - 15, { steps: 30 }); await p.waitForTimeout(400); await p.mouse.up(); await expect(canvas(p).locator('h2').first()).toHaveText('Second chapter')
  const words = canvas(p).locator('h2 span').first(); await words.click(); await expect(words).toHaveAttribute('contenteditable', 'plaintext-only'); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type('Ferns first')
  await p.getByRole('button', { name: 'Save draft' }).click(); await state(p, 'Draft saved'); await kid.reload(); await expect(kid.getByText('Ferns first')).toHaveCount(0); expect((await kid.request.get(`/api/pdf/book/drag-${t}?draft`)).status()).toBe(404)
  const [look] = await Promise.all([p.context().waitForEvent('page'), p.getByRole('button', { name: 'Preview' }).click()]); await expect(look.getByRole('heading', { name: 'Ferns first' })).toBeVisible({ timeout: 10_000 }); expect((await p.request.get(`/api/pdf/book/drag-${t}?draft`)).headers()['content-type']).toContain('pdf')
  await p.getByRole('button', { name: 'Update the book' }).click(); await state(p, 'Book updated')
  const { data } = await sys.from('guidebook_sections').select('title, body, kind, for_leaders').eq('guidebook_id', g).order('position'); expect(data!.map(c => c.for_leaders)).toEqual([true, false]); expect(data!.map(c => [c.title, c.kind])).toEqual([['Ferns first', 'chapter'], ['First chapter', 'story']]); expect(data![0].body).toContain('- moss\n- fern'); expect(data![0].body).toContain('~grid leaf:Leaf, bird:Bird'); expect(data![1].body).toMatch(/An \*\*old\*\* oak\./); expect(data![1].body).toContain('! What a grown-up'); expect(data![1].body).toContain('~lines 3')
  await kid.reload(); await expect(kid.getByText('First chapter').first()).toBeVisible(); await expect(kid.getByText('Ferns first')).toHaveCount(0); await sys.from('guidebook_sections').update({ for_leaders: false }).eq('guidebook_id', g); await kid.reload(); await expect(kid.getByText('Ferns first').first()).toBeVisible(); await kid.goto(`/admin/guidebooks/${g}/edit`); await expect(kid.locator('iframe')).toHaveCount(0)
  await sys.from('guidebooks').delete().eq('id', g)
})
test('the longest book opens quickly, and pictures and two columns print', async ({ browser }) => {
  test.setTimeout(60_000)
  const { page: p } = await person(browser, `lg${tag()}`, 'curriculum_editor'), bad: string[] = []; p.on('pageerror', e => bad.push(e.message)); await p.setViewportSize({ width: 1440, height: 900 })
  const id = (await sys.from('guidebooks').select('id').eq('slug', 'guardians-guidebook').single()).data!.id, t0 = Date.now(); await p.goto(`/admin/guidebooks/${id}/edit`); await expect(canvas(p).locator('h2')).toHaveCount(34, { timeout: 20_000 }); expect(Date.now() - t0).toBeLessThan(15_000); await canvas(p).locator('h2').first().click({ position: { x: 5, y: 5 } }); await expect(p.getByRole('heading', { name: 'Chapter', exact: true }).filter({ visible: true })).toBeVisible(); expect(bad).toEqual([])
  const t = tag(), pic = `${crypto.randomUUID()}.jpg`, jpg = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d')!; x.fillStyle = '#516f55'; x.fillRect(0, 0, 300, 200); return c.toDataURL('image/jpeg').split(',')[1] }); expect((await sys.storage.from('book-images').upload(pic, Buffer.from(jpg, 'base64'), { contentType: 'image/jpeg' })).error).toBeNull()
  const g = (await sys.from('guidebooks').insert({ slug: `side-${t}`, kind: 'guidebook', audience: 'child', title: 'S', summary: 's', status: 'published' }).select('id').single()).data!.id, make = async (body: string) => { await sys.from('guidebook_sections').upsert({ guidebook_id: g, id: g, position: 1, kind: 'chapter', title: 'T', body }); const r = await p.request.get(`/api/pdf/book/side-${t}`); expect(r.status()).toBe(200); return (await r.body()).toString('latin1') }
  expect(await make('Hello')).not.toContain('/DCTDecode'); expect(await make(`~side\nLeft words\n~next\n~photo ${pic} normal A green square\n~end\n\n~art tree small`)).toContain('/DCTDecode')
  await p.goto(`/library/side-${t}`); await expect(p.getByRole('img', { name: 'A green square' })).toBeVisible(); await expect(p.getByText('Left words')).toBeVisible(); await sys.from('guidebooks').delete().eq('id', g); await sys.storage.from('book-images').remove([pic])
})
