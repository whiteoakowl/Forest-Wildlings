import { expect, test, type Page } from '@playwright/test'
import { ok, person, sys, world, login } from './helpers'
test.describe.configure({ mode: 'parallel' })
const tag = () => Math.random().toString(36).slice(2, 7), picture = 'public/icons/icon-192.png'
/** True once the browser has really loaded the picture, not only been told about it. */
const loads = (p: Page, src: string | null) => p.evaluate(u => new Promise<boolean>(r => { const i = new Image(); i.onload = () => r(i.naturalWidth > 0); i.onerror = () => r(false); i.src = u! }), src)
const choose = async (p: Page, label: string) => { const f = p.getByLabel(label); await expect(f).toBeEnabled(); await f.setInputFiles(picture); await expect(p.getByText('Ready to save')).toBeVisible({ timeout: 10_000 }) }
const pdf = async (p: Page, at: string) => { const r = await p.request.get(at); expect(r.headers()['content-type']).toContain('pdf'); return (await r.body()).toString('latin1').split('/Subtype /Image').length - 1 }

test('a badge picture shows on the site and in the badge book, and can be taken off', async ({ browser, page }) => {
  const { page: p } = await person(browser, `bp${tag()}`, 'org_admin'), { data: c } = await sys.from('badge_categories').select('id').limit(1).single(), t = tag()
  const { data: b } = await sys.from('badges').insert({ slug: `pic-${t}`, name: `Picture ${t}`, description: 'd', category_id: c!.id, pillar_key: 'explore', level_ids: [2], min_age: 5, max_age: 7, motif: 'leaf', objectives: ['Look'], materials: ['Eyes'], preparation: 'None', activities: ['Look'], lesson: ['Look'], discussion: 'What?', assessment: 'Seen', safety: 'Stay close', approval_notes: 'None', status: 'published' }).select('id').single(); await sys.from('badge_requirements').insert({ badge_id: b!.id, stage: 'discover', position: 1, body: 'Look' })
  const before = await pdf(p, '/api/pdf/book/seedlings-badge-workbook')
  await p.goto(`/admin/badges/${b!.id}`); await choose(p, 'Your picture for this badge'); await expect(p.getByAltText('The new picture')).toBeVisible()
  await p.getByRole('button', { name: 'Save changes' }).click(); await ok(p, 'Saved')
  await page.goto(`/badges/pic-${t}`); expect(await loads(page, await page.getByRole('img', { name: `Picture ${t} badge` }).locator('image').getAttribute('href'))).toBe(true)
  expect(await pdf(p, '/api/pdf/book/seedlings-badge-workbook')).toBeGreaterThan(before); expect(await pdf(p, `/api/pdf/badge/pic-${t}`)).toBeGreaterThan(0)
  await p.reload(); await expect(p.getByAltText('The saved picture')).toBeVisible(); await p.getByLabel(/use our drawing again/).check(); await p.getByRole('button', { name: 'Save changes' }).click(); await ok(p, 'Saved')
  await page.reload(); await expect(page.getByRole('img', { name: `Picture ${t} badge` }).locator('image')).toHaveCount(0)
})
test('a cover picture shows to members only, on screen and in print', async ({ browser, page, request }) => {
  const { page: p } = await person(browser, `cv${tag()}`, 'org_admin'), { data: b } = await sys.from('guidebooks').select('id').eq('slug', 'journal-field').single()
  await p.goto(`/admin/guidebooks/${b!.id}`); await expect(p.getByLabel('Level').first()).toHaveValue(''); await choose(p, 'Your picture for the cover'); await p.getByRole('button', { name: 'Save changes' }).first().click(); await ok(p, 'Saved')
  const file = (await sys.from('guidebooks').select('cover_path, level_id').eq('id', b!.id).single()).data!; expect(file.level_id).toBeNull(); expect((await request.get(`/api/book-image/${file.cover_path}`)).status()).toBe(401)
  const w = await world(); await login(page, w.parent); await page.goto('/library'); expect(await loads(page, await page.locator(`img[src$="${file.cover_path}"]`).getAttribute('src'))).toBe(true); expect(await pdf(page, '/api/pdf/book/journal-field')).toBeGreaterThan(0)
  await sys.from('guidebooks').update({ cover_path: null }).eq('id', b!.id)
})
test('mascots: every level has one, and a picture can take its place', async ({ browser, page }) => {
  await page.goto('/levels'); for (const m of ['Fox, Rabbit and Deer', 'Hedgehog', 'Raccoon', 'Owl', 'Wolf', 'Bear', 'Stag and Crow']) await expect(page.getByText(`Mascot: ${m}`, { exact: true })).toBeVisible()
  const shields = await page.locator('main article img[src^="/emblems/"]').evaluateAll(l => l.map(i => i.getAttribute('src'))); expect(new Set(shields).size).toBe(7); for (const u of shields) expect(await loads(page, u)).toBe(true)
  const { page: p } = await person(browser, `mc${tag()}`, 'curriculum_editor')
  await p.goto('/admin/levels/8'); await choose(p, 'Your picture of the mascot'); await p.getByRole('button', { name: 'Save changes' }).click(); await ok(p, 'Saved')
  await page.goto('/levels/elders'); expect(await loads(page, await page.locator('svg image').first().getAttribute('href'))).toBe(true); expect(await pdf(p, '/api/pdf/book/elders-guidebook')).toBeGreaterThan(0)
  await p.reload(); await p.getByLabel(/use our drawing again/).check(); await p.getByRole('button', { name: 'Save changes' }).click(); await ok(p, 'Saved'); await page.reload(); await expect(page.locator('img[src="/emblems/stag-crow.webp"]').first()).toBeVisible(); expect((await sys.from('levels').select('artwork_path').eq('id', 8).single()).data!.artwork_path).toBeNull()
})

test('the award badge and the Forest Wildlings badge show in their places', async ({ page }) => {
  await page.goto('/forest-master'); await expect(page.locator('main').getByAltText('Forest Master Award badge').first()).toBeVisible(); expect(await loads(page, '/emblems/forest-master.webp')).toBe(true)
  await expect(page.locator('footer').getByAltText('Forest Wildlings badge')).toHaveCount(1); expect(await loads(page, '/emblems/forest-wildlings.webp')).toBe(true)
})
