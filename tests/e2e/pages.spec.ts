import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { login, ok, person, sys, world } from './helpers'
test.describe.configure({ mode: 'parallel' })
const sizes = [{ width: 375, height: 760 }, { width: 1280, height: 900 }]
// Safari's engine words a preload that was cancelled by leaving the page as an access error. Only that is ignored.
const cancelled = /[?&]_rsc=\S+ due to access control checks\.$/
async function sweep(p: Page, urls: string[]) {
  await p.route('https://tile.openstreetmap.org/**', r => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>' })) // the map pictures are someone else's service
  const bad: string[] = [], note = (t: string) => { if (!cancelled.test(t)) bad.push(`${p.url()}: ${t}`) }; p.on('pageerror', e => note(e.message)); p.on('console', m => { if (m.type() === 'error') note(m.text()) })
  for (const u of urls) {
    const r = await p.goto(u); if (r!.status() !== 200) bad.push(`${u}: ${r!.status()}`)
    if (await p.getByText(/This trail ends here|Something went wrong/).count()) bad.push(`${u}: error page`)
    for (const s of sizes) { await p.setViewportSize(s); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) bad.push(`${u}: ${over}px too wide at ${s.width}`) }
    const { violations } = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).exclude('.leaflet-container').analyze()
    for (const v of violations) bad.push(`${u}: ${v.id} (${v.nodes.length}) ${v.nodes[0].target} ${v.nodes[0].any[0]?.message ?? ''}`)
  }
  expect(bad).toEqual([])
}
test('public pages: layout, errors and accessibility, first half', ({ page }) => sweep(page, ['/', '/about', '/philosophy', '/pillars', '/levels', '/levels/explorers', '/badges', '/badges/bird-watcher', '/traditions', '/forest-master']))
test('public pages: second half', ({ page }) => sweep(page, ['/groups', '/start-a-group', '/pricing', '/app', '/faq', '/contact', '/privacy', '/login', '/register', '/forgot']))
test('unknown pages answer 404 and private pages ask for sign-in', async ({ page, request }) => {
  expect((await request.get('/badges/nope')).status()).toBe(404); expect((await request.get('/levels/nope')).status()).toBe(404)
  for (const u of ['/family', '/leader', '/journey', '/admin', '/cart', '/library', '/guidebooks', '/events', '/shop', '/shop/anything', '/leader-resources']) { await page.goto(u); await expect(page).toHaveURL(/\/login\?next=/) }
  expect((await request.get('/api/pdf/book/explorers-guidebook')).status()).toBe(401)
  // Guidebooks and events are for members: no menu, shelf, picture or listing for visitors.
  for (const u of ['/', '/pricing', '/levels/explorers']) { await page.goto(u); await expect(page.locator('a[href="/guidebooks"], a[href="/events"], a[href^="/shop"], a[href="/leader-resources"], a[href^="/library"]')).toHaveCount(0) }
  expect((await request.get(`/api/book-image/${crypto.randomUUID()}.jpg`)).status()).toBe(401); expect(await (await request.get('/sitemap.xml')).text()).not.toMatch(/guidebooks|\/events|\/shop|leader-resources/)
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /family'); expect(await (await request.get('/sitemap.xml')).text()).toContain('/badges/bird-watcher')
})
test('family pages', async ({ page }) => { const w = await world(); await login(page, w.parent); await sweep(page, ['/family', '/family/children', `/family/children/${w.c}`, '/family/children/new', '/family/calendar', '/family/news', '/family/messages', '/family/photos', '/family/service', '/family/service/report', '/family/orders', '/family/account', '/cart', '/library', '/library/seedlings-guidebook', '/events', '/shop', '/leader-resources', '/notifications', `/join/${w.g}`]) })
test('Forest Guardians and Woodland Elders', async ({ page, browser }) => {
  await page.goto('/levels/senior'); await expect(page).toHaveURL(/levels\/guardians$/); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Forest Guardians'); await page.goto('/levels/littles'); await expect(page).toHaveURL(/levels\/little-wildlings$/); await expect(page.getByText('Ages 2, 3 and 4', { exact: true })).toBeVisible()
  for (const u of ['/', '/levels', '/levels/stewards', '/levels/guardians', '/badges', '/forest-master', '/traditions', '/start-a-group']) { await page.goto(u); await expect(page.locator('body')).not.toContainText(/senior|pre-k|\blittles\b|forest stewards|woodland rangers|forest explorers/i) }
  // Someone with no children here joins, keeps a promise, and leaves.
  const { page: p } = await person(browser, `elder${Math.random().toString(36).slice(2, 7)}`); await p.goto('/start-a-group'); await expect(p.getByLabel('Forest Guardians')).toBeVisible(); await expect(p.getByLabel('Woodland Elders')).toHaveCount(0)
  await p.goto('/levels/elders'); await p.getByRole('link', { name: 'Join the Woodland Elders' }).click(); await p.getByRole('button', { name: 'Join the Woodland Elders' }).click()
  await p.getByLabel(/Know one place/).check(); await p.getByRole('button', { name: 'Save my path' }).click(); await ok(p, 'Saved'); await p.reload(); await expect(p.getByText('1 of 6 promises kept')).toBeVisible(); await expect(p.getByLabel(/Know one place/)).toBeChecked()
  await sweep(p, ['/levels/elders', '/family/elders', '/library/elders-guidebook']); expect((await p.request.get('/api/pdf/book/elders-guidebook')).headers()['content-type']).toContain('pdf')
  p.once('dialog', d => d.accept()); await p.goto('/family/elders'); await p.getByRole('button', { name: 'Leave the Woodland Elders' }).click(); await expect(p.getByRole('button', { name: 'Join the Woodland Elders' })).toBeVisible()
  const w = await world(), kid = await (await browser.newContext()).newPage(); await login(kid, w.child); await kid.goto('/family/elders'); await expect(kid).toHaveURL(/journey/); expect((await kid.request.get('/api/pdf/book/elders-guidebook')).status()).toBe(404)
  await kid.goto('/library'); await expect(kid.getByLabel('Level').locator('option', { hasText: 'Woodland Elders' })).toHaveCount(0)
})
test('child pages', async ({ page }) => { const w = await world(); await login(page, w.child); await sweep(page, ['/journey', '/journey/badges', '/journey/adventures', '/journey/group', '/journey/journal', '/journey/achievements', '/library', '/library/guardians-guidebook?c=3']) })
test('leader pages', async ({ page, browser }) => {
  const w = await world(), l = await person(browser, `lead${Math.random().toString(36).slice(2, 6)}`); await sys.from('group_leaders').insert({ group_id: w.g, user_id: l.id, role: 'leader', status: 'approved', screening_confirmed_at: new Date().toISOString() }); void page
  await sweep(l.page, ['/leader', ...['', '/group', '/members', `/members/${w.c}`, '/families', '/events', '/announcements', '/news', '/photos', '/messages', '/badges', '/approvals', '/service', '/attendance', '/resources', '/orders', '/reports', '/settings'].map(x => `/leader/${w.g}${x}`)])
})
const hq = ['', '/groups', '/applications', '/leaders', '/regions', '/families', '/children', '/levels', '/levels/3', '/pillars', '/pillars/explore', '/badges', '/categories', '/requirements', '/guidebooks', '/guidebooks/new', '/curriculum', '/sources', '/events', '/announcements', '/inbox', '/photos', '/safety', '/service', '/ceremonies', '/traditions', '/awards', '/award-requirements', '/shop', '/products', '/orders', '/plans', '/payments', '/reports', '/roles', '/settings', '/audit', '/health'].map(x => `/admin${x}`)
for (const half of [0, 1]) test(`headquarters pages ${half + 1}`, async ({ browser }) => {
  const a = await person(browser, `boss${half}`, 'org_admin'), extra = half ? [`/admin/badges/${(await sys.from('badges').select('id').eq('slug', 'pottery').single()).data!.id}`] : [`/admin/guidebooks/${(await sys.from('guidebooks').select('id').eq('slug', 'seedlings-guidebook').single()).data!.id}`]
  await sweep(a.page, [...hq.filter((_, i) => i % 2 === half), ...extra])
})
test('search engines and shared links get the right details', async ({ request }) => {
  const base = process.env.NEXT_PUBLIC_SITE_URL!, get = async (u: string) => (await request.get(u)).text(), canon = (h: string) => [...h.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map(m => m[1])
  const map = [...(await get('/sitemap.xml')).matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]); expect(map.length).toBeGreaterThan(100)
  for (const u of map.filter((x, i) => i < 28 || i % 20 === 0)) expect(canon(await get(new URL(u).pathname)), u).toEqual([u.replace(/\/$/, '')])
  expect(canon(await get('/badges?pillar=grow&level=3'))).toEqual([`${base}/badges`]); expect(canon(await get('/login'))).toEqual([])
  const home = await get('/'), img = home.match(/property="og:image" content="([^"]*)"/)![1]; expect(img.startsWith(base)).toBe(true)
  const r = await request.get(new URL(img).pathname), b = await r.body(); expect(r.headers()['content-type']).toBe('image/png'); expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([1200, 630]); expect(home).toContain('summary_large_image')
  const data = JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]); expect(data['@graph'].map((x: { '@type': string }) => x['@type'])).toEqual(['Organization', 'WebSite']); expect(data['@graph'][0].url).toBe(base)
})
