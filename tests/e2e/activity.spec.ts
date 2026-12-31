import { expect, test } from '@playwright/test'
import { login, person, sys, world } from './helpers'
const books = [['little-wildlings', 'My First Woodland Adventures', 36], ['seedlings', 'Growing Little Nature Explorers', 38], ['explorers', 'Discovering the Secrets of the Forest', 39], ['pathfinders', 'Learning the Ways of the Woodland', 41], ['rangers', 'Mastering the Wilderness', 44], ['guardians', 'Protecting and Preserving Our Woodlands', 42], ['elders', 'Wisdom, Stewardship and Guiding the Next Generation', 41]] as const
test.describe.configure({ mode: 'parallel' })
test('the library lists all seven activity booklets, and each opens and downloads', async ({ page }) => {
  test.setTimeout(90_000)
  const w = await world(); await login(page, w.parent); await page.goto('/library')
  for (const [s] of books) await expect(page.locator(`a[href="/library/activity-${s}"]`).first()).toBeVisible()
  for (const [s, title, n] of books) {
    await page.goto(`/library/activity-${s}`); await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
    await expect(page.locator('article h2').first()).toBeVisible(); const link = page.locator(`a[href^="/api/pdf/book/activity-${s}"]`).first(); await expect(link).toBeVisible()
    const r = await page.request.get((await link.getAttribute('href'))!), body = (await r.body()).toString('latin1'); expect(r.headers()['content-type']).toBe('application/pdf')
    // The cover, the contents, and then one page for each activity
    expect(Math.max(...[...body.matchAll(/\/Count (\d+)/g)].map(m => Number(m[1]))), s).toBe(n + 2)
  }
})
test('drawings, puzzles and charts show on screen and fit a phone', async ({ page }) => {
  const w = await world(); await login(page, w.child); await page.setViewportSize({ width: 360, height: 780 })
  for (const [s, c, what] of [['little-wildlings', 1, 'svg[role="img"]'], ['little-wildlings', 25, 'svg[role="img"]'], ['explorers', 39, 'svg[role="img"]'], ['guardians', 6, 'svg[role="img"]'], ['guardians', 9, 'table']] as const) { await page.goto(`/library/activity-${s}?c=${c}`); await expect(page.locator(`article ${what}`).first()).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), s).toBeLessThanOrEqual(1) }
})
test('one guidebook for each level, with a leader part only leaders see', async ({ browser, page }) => {
  const { data } = await sys.from('guidebooks').select('slug, kind, level_id').eq('status', 'published').not('level_id', 'is', null); expect(data!.filter(b => b.kind === 'guidebook')).toHaveLength(7); expect(data!.filter(b => ['leader_manual', 'badge_workbook'].includes(b.kind))).toEqual([])
  const w = await world(); await login(page, w.parent); await page.goto('/library/rangers-guidebook'); await expect(page.locator('article h2').first()).toBeVisible(); await expect(page.locator('main ol a')).toHaveCount(16)
  const { page: lead, id } = await person(browser, `gb${Math.random().toString(36).slice(2, 7)}`); await sys.from('group_leaders').insert({ group_id: w.g, user_id: id, role: 'leader', status: 'approved', screening_confirmed_at: new Date().toISOString() })
  await lead.goto('/library/rangers-guidebook'); await expect(lead.locator('main ol a')).toHaveCount(34)
})
test('books are for official members: a new account is shown how to join, and leaders find their pages first', async ({ browser }) => {
  const { page: p, id } = await person(browser, 'newcomer'); await p.goto('/library/explorers-guidebook'); await expect(p).toHaveURL(/\/library$/); await expect(p.getByRole('heading', { name: 'Guidebooks open when your family joins' })).toBeVisible()
  await expect(p.locator('a[href^="/api/pdf/book"]')).toHaveCount(0); expect((await p.request.get('/api/pdf/book/explorers-guidebook')).status()).toBe(404)
  const w = await world(); await sys.from('group_leaders').insert({ user_id: id, group_id: w.g, role: 'leader', status: 'approved', screening_confirmed_at: new Date().toISOString() }); await p.goto('/library/explorers-guidebook')
  await expect(p.getByText('Families and children do not see this chapter')).toBeVisible(); await expect(p.locator('main ol p').first()).toHaveText('For leaders'); await expect(p.locator('main ol p').nth(1)).toHaveText('For everyone')
})
