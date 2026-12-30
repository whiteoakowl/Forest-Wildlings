import { expect, test, type Page } from '@playwright/test'
import { login, person, sys, world } from './helpers'
const phone = { width: 360, height: 780 }
/** Nothing may hang off the side: not the page, and not a table inside it. */
const fits = async (p: Page, url: string) => { await p.goto(url); await expect(p.locator('main h1').first()).toBeVisible(); expect(await p.evaluate(() => [document.documentElement, ...document.querySelectorAll('.scroll')].map(e => e.scrollWidth - e.clientWidth).filter(x => x > 1)), url).toEqual([]) }

test('badges: every portal lists them all, and headquarters has one page for badges, categories and requirements', async ({ browser, page }) => {
  test.setTimeout(120_000)
  const w = await world(), n = async () => (await sys.from('badges').select('id', { count: 'exact', head: true }).eq('status', 'published').lt('created_at', new Date(Date.now() - 36e5).toISOString())).count ?? 0
  await login(page, w.parent); await page.goto('/family'); await page.getByRole('link', { name: 'Badges', exact: true }).first().click(); await expect(page).toHaveURL(/family\/badges$/); await expect(page.getByRole('link', { name: 'Bird Watcher' })).toBeVisible(); expect(await page.locator('.grid-badges a svg').count()).toBeGreaterThanOrEqual(await n())
  await page.getByLabel('Search').fill('pottery'); await page.getByRole('button', { name: 'Show badges' }).click(); await expect(page).toHaveURL(/family\/badges\?/); await expect(page.locator('.grid-badges a')).toHaveCount(1)
  const t = Math.random().toString(36).slice(2, 7), { page: lead, id } = await person(browser, `bl${t}`); await sys.from('group_leaders').insert({ group_id: w.g, user_id: id, role: 'leader', status: 'approved', screening_confirmed_at: new Date().toISOString() })
  await lead.goto(`/leader/${w.g}`); await lead.getByRole('link', { name: 'Badges', exact: true }).first().click(); await expect(lead).toHaveURL(/all-badges$/); await expect(lead.getByRole('link', { name: 'Bird Watcher' })).toBeVisible()
  const { page: hq } = await person(browser, `bh${t}`, 'org_admin')
  for (const old of ['/admin/categories', '/admin/requirements']) { await hq.goto(old); await expect(hq).toHaveURL(/admin\/badges$/) }
  const row = hq.getByRole('row').filter({ hasText: 'Bird Watcher' }); await expect(row.locator('svg').first()).toBeVisible(); await row.locator('summary').click(); const { data: r } = await sys.from('badge_requirements').select('body, badges!inner(slug)').eq('badges.slug', 'bird-watcher').eq('retired', false).limit(1).single(); await expect(row.getByText(r!.body)).toBeVisible()
  await hq.getByLabel('Badge name or words').fill(r!.body.slice(0, 24)); await hq.getByRole('button', { name: 'Search' }).click(); await expect(row.getByText(r!.body)).toBeVisible()
  await row.getByRole('link', { name: 'Change requirements' }).click(); await expect(hq.getByRole('heading', { name: 'Requirements' })).toBeVisible(); await expect(hq.locator('h1 svg')).toBeVisible()
  await hq.goto('/admin/badges'); await hq.getByRole('link', { name: /Change the category/ }).first().click(); await expect(hq.getByLabel('Color (hex)')).toBeVisible()

  for (const p of [page, lead, hq]) await p.setViewportSize(phone)
  for (const u of ['badges', 'orders', 'service', 'children', 'calendar']) await fits(page, `/family/${u}`)
  for (const u of ['all-badges', 'badges', 'members', 'families', 'attendance', 'orders', 'service']) await fits(lead, `/leader/${w.g}/${u}`)
  for (const u of ['badges', 'levels', 'guidebooks', 'curriculum', 'products', 'plans', 'pillars', 'sources', 'groups', 'leaders', 'families', 'children', 'orders', 'payments', 'roles', 'audit', 'health', 'service', 'reports', 'shop', 'applications', 'safety']) await fits(hq, `/admin/${u}`)
})
