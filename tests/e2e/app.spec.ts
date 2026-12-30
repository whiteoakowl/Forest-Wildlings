import { expect, test } from '@playwright/test'
import { login, world } from './helpers'
test('installable: Chrome finds no problem with the manifest, icons or worker', async ({ page }) => {
  await page.goto('/app'); await page.evaluate(() => navigator.serviceWorker.ready)
  const cdp = await page.context().newCDPSession(page), m = await cdp.send('Page.getAppManifest'); expect(m.errors).toEqual([]); expect(JSON.parse(m.data!).start_url).toBe('/start')
  // Playwright's private windows can never install, so that one reason is expected here.
  expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.map(e => e.errorId).filter(e => e !== 'in-incognito')).toEqual([])
  for (const i of JSON.parse(m.data!).icons) { const r = await page.request.get(i.src); expect(r.headers()['content-type']).toBe('image/png'); const b = await r.body(); expect(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`).toBe(i.sizes) }
  await expect(page.locator('link[rel=apple-touch-icon]')).toHaveCount(1)
})
test('the install button appears when offered and starts the install', async ({ page }) => {
  await page.goto('/app'); await expect(page.getByRole('button', { name: 'Install the app' })).toHaveCount(0)
  await expect(async () => { // the page may still be waking up, so offer again until it hears
    await page.evaluate(() => { const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { document.title = 'asked' } }); dispatchEvent(e) })
    await expect(page.getByRole('button', { name: 'Install the app' })).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Install the app' }).click(); await expect(page).toHaveTitle('asked')
})
test('opens the right portal, and shows only the offline page without a connection', async ({ page, context }) => {
  await page.goto('/start'); await expect(page).toHaveURL(/login/)
  const w = await world(); await login(page, w.child); await page.goto('/start'); await expect(page).toHaveURL(/journey/); await page.evaluate(() => navigator.serviceWorker.ready)
  expect(await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).map(r => new URL(r.url).pathname)))).flat())).toEqual(['/offline.html'])
  await page.reload(); await context.setOffline(true); await page.goto('/journey'); await expect(page.getByRole('heading', { name: 'No connection out here' })).toBeVisible(); await expect(page.getByText('Kit')).toHaveCount(0)
  await context.setOffline(false); await page.getByRole('link', { name: 'Try again' }).click(); await expect(page.getByRole('heading', { name: 'Kit' })).toBeVisible()
})
test('in the installed iPhone app, a PDF opens the share sheet instead of trapping the reader', async ({ page }) => {
  await page.addInitScript(() => { Object.assign(navigator, { standalone: true }); navigator.canShare = () => true; navigator.share = async d => { document.title = `${d!.files![0].name} ${d!.files![0].type}` } })
  await page.goto('/badges/bird-watcher'); await page.getByRole('link', { name: /^Print the .* booklet/ }).click(); await page.getByRole('button', { name: 'Save, print or share' }).click(); await expect(page).toHaveTitle(/\.pdf application\/pdf/); expect(page.url()).toContain('/badges/bird-watcher')
})
test('each person is offered the app at first sign-in on a device, once, and never inside it', async ({ page, browser }) => {
  const w = await world(), card = page.getByRole('region', { name: 'Would you like the app?' }); await login(page, w.child); await expect(card).toBeVisible()
  await card.getByRole('button', { name: 'Not now' }).click(); await expect(card).toHaveCount(0); await expect.poll(async () => (await page.context().cookies()).some(c => c.name.startsWith('app-offer-'))).toBe(true)
  await page.reload(); await expect(page.getByRole('heading', { name: 'Kit' })).toBeVisible(); await expect(card).toHaveCount(0)
  await page.getByRole('button', { name: 'Log out' }).first().click(); await page.waitForURL(u => !u.pathname.startsWith('/journey')); await login(page, w.child); await expect(page.getByRole('heading', { name: 'Kit' })).toBeVisible(); await expect(card).toHaveCount(0)
  await page.getByRole('button', { name: 'Log out' }).first().click(); await page.waitForURL(u => !u.pathname.startsWith('/journey')); await login(page, w.parent); await expect(card).toBeVisible() // someone else on the same device
  await page.evaluate(() => { dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { document.title = 'asked' } })) })
  await card.getByRole('button', { name: 'Install the app' }).click(); await expect(page).toHaveTitle('asked'); await expect(card).toHaveCount(0)
  const app = await (await browser.newContext()).newPage(); await app.addInitScript(() => { Object.assign(navigator, { standalone: true }) }); await login(app, w.parent); await expect(app.getByRole('button', { name: 'Log out' }).first()).toBeVisible(); await app.waitForLoadState('networkidle'); await expect(app.getByRole('region', { name: 'Would you like the app?' })).toHaveCount(0)
})
