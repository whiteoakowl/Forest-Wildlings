import { expect, test } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import Stripe from 'stripe'
import { code, login, mail, ok, PASS, person, run, sys } from './helpers'
test.describe.configure({ mode: 'parallel' })
const pub = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } })
const write = async (p: import('@playwright/test').Page, text: string, email = `v${Math.random().toString(36).slice(2)}@example.test`) => { await p.getByLabel('Your name').fill('Sam'); await p.getByLabel('Email').fill(email); await p.getByLabel('Message').fill(text); await p.getByRole('button', { name: 'Send message' }).click(); return email }

test('contact form: limits, junk box, hidden field, and no way round the website', async ({ browser }) => {
  const p = await (await browser.newContext({ extraHTTPHeaders: { 'x-nf-client-connection-ip': `test-${run}` } })).newPage(); await p.goto('/contact')
  const junk = await write(p, 'Best SEO service http://a.co http://b.co http://c.co'); await ok(p, 'Thank you'); expect((await sys.from('contact_messages').select('status').eq('email', junk).single()).data!.status).toBe('spam')
  await p.locator('input[name=website]').evaluate((e: HTMLInputElement) => { e.value = 'http://bot' }); const bot = await write(p, 'I am a bot, truly.'); await ok(p, 'Thank you'); expect((await sys.from('contact_messages').select('id').eq('email', bot)).data).toEqual([])
  await p.goto('/contact'); for (let i = 0; i < 4; i++) { const m = await write(p, `A real question, number ${i}.`); await expect.poll(async () => (await sys.from('contact_messages').select('id').eq('email', m)).data!.length).toBe(1) }
  const sixth = await write(p, 'One message too many today.'); await ok(p, 'Too many attempts'); expect((await sys.from('contact_messages').select('id').eq('email', sixth)).data).toEqual([])
  expect((await pub().from('contact_messages').insert({ name: 'x', email: 'x@x.co', topic: 'x', body: 'direct to the database' })).error?.code).toBe('42501')
})
test('accounts can only start on the website', async ({ page }) => {
  const e = mail(`bot${Math.random().toString(36).slice(2, 7)}`), gone = async () => (await sys.auth.admin.listUsers({ perPage: 1000 })).data.users.filter(u => u.email === e).length
  for (const data of [{}, { pass: crypto.randomUUID() }]) expect((await pub().auth.signUp({ email: e, password: PASS, options: { data } })).error?.message).toContain('Please sign up on the Forest Wildlings website')
  expect((await pub().auth.signInWithOtp({ email: e })).error).not.toBeNull(); expect((await pub().rpc('sign_up_pass' as never)).error?.code).toBe('42501')
  const { data: pass } = await sys.rpc('sign_up_pass'); expect((await pub().auth.signUp({ email: e, password: PASS, options: { data: { pass } } })).error).toBeNull(); expect(await gone()).toBe(1)
  expect((await pub().auth.signUp({ email: `x${e}`, password: PASS, options: { data: { pass } } })).error).not.toBeNull() // each pass works once
  await page.goto('/register'); await page.locator('input[name=website]').evaluate((x: HTMLInputElement) => { x.value = 'http://bot' }); await page.getByLabel('Your full name').fill('Bot'); await page.getByLabel('Email').fill(`y${e}`); await page.getByLabel(/^Password/).first().fill(PASS); for (const c of await page.getByRole('checkbox').all()) await c.check(); await page.getByRole('button', { name: 'Create' }).click(); await ok(page, 'Almost there')
  expect((await sys.auth.admin.listUsers({ perPage: 1000 })).data.users.some(u => u.email === `y${e}`)).toBe(false)
})
test('guessing a password is stopped', async ({ browser }) => {
  const who = `target${Math.random().toString(36).slice(2, 7)}`; await sys.auth.admin.createUser({ email: mail(who), password: PASS, email_confirm: true })
  const p = await (await browser.newContext({ extraHTTPHeaders: { 'x-nf-client-connection-ip': `guess-${who}` } })).newPage(); await p.goto('/login'); await p.getByLabel('Email or child username').fill(mail(who))
  for (let i = 0; i < 10; i++) { await p.getByLabel('Password').fill(`wrong guess ${i}`); await p.getByRole('button', { name: 'Log in' }).click(); await expect(p.getByRole('button', { name: 'Log in' })).toBeEnabled(); await ok(p, 'do not match') }
  await p.getByLabel('Password').fill(PASS); await p.getByRole('button', { name: 'Log in' }).click(); await ok(p, 'Too many attempts')
  await login(await (await browser.newContext({ extraHTTPHeaders: { 'x-nf-client-connection-ip': `home-${who}` } })).newPage(), mail(who)) // the real owner, elsewhere, still gets in
})
test('headquarters needs the second step, on the website and in the database', async ({ browser }) => {
  const who = `chief${Math.random().toString(36).slice(2, 7)}`, a = await person(browser, who, 'org_admin'); await a.page.goto('/admin'); await expect(a.page.getByRole('heading', { name: 'Headquarters' })).toBeVisible()
  const p = await (await browser.newContext()).newPage(); await login(p, mail(who)); await expect(p.getByRole('heading', { name: 'One more step' })).toBeVisible()
  for (const u of ['/admin', '/family', '/library']) { await p.goto(u); await expect(p).toHaveURL(/two-step/) }
  expect(await (await p.request.get('/api/export/admin?type=orders')).text()).not.toContain('Order,')
  const api = pub(); await api.auth.signInWithPassword({ email: mail(who), password: PASS }); expect((await api.from('audit_logs').select('id').limit(1)).data).toEqual([]); expect((await api.auth.updateUser({ password: 'stolen password 99' })).error).not.toBeNull()
  await p.getByLabel('Code').fill('000000'); await p.getByRole('button', { name: 'Continue' }).click(); await ok(p, 'did not match')
  await p.getByLabel('Code').fill(code(a.secret)); await p.getByRole('button', { name: 'Continue' }).click(); await p.waitForURL('**/admin')
  await p.goto('/family/start'); await p.getByLabel('Family name').fill('Chief family'); await p.getByRole('button', { name: 'Set up my family' }).click(); await p.waitForURL('**/children/new'); await p.goto('/family/account')
  const c = p.locator('section.card').filter({ has: p.getByRole('heading', { name: 'Password' }) }); await c.getByLabel('Current password').fill(PASS); await c.getByLabel('New password').fill('a newer mossy path 12'); await c.getByRole('button').click(); await ok(p, 'Password changed')
  await p.goto('/admin'); await expect(p.getByRole('heading', { name: 'Headquarters' })).toBeVisible(); await a.page.goto('/admin'); await expect(a.page).toHaveURL(/login/) // other devices are signed out
})
test('payments: an event interrupted halfway is finished later, not lost', async ({ request }) => {
  const id = `evt_crash_${run}${Math.random().toString(36).slice(2, 6)}`, payload = JSON.stringify({ id, object: 'event', type: 'charge.dispute.created', data: { object: { id: 'dp' } } })
  const send = () => request.post('/api/stripe', { data: payload, headers: { 'content-type': 'application/json', 'stripe-signature': Stripe.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET! }) } })
  await sys.from('stripe_events').insert({ id, type: 'x' }); expect((await send()).status()).toBe(503) // someone is working on it: Stripe will try again
  await sys.from('stripe_events').update({ processed_at: new Date(Date.now() - 120_000).toISOString() }).eq('id', id); const r = await send(); expect(r.status()).toBe(200); expect(await r.json()).toEqual({ received: true })
  expect((await sys.from('stripe_events').select('done_at').eq('id', id).single()).data!.done_at).not.toBeNull(); expect(await (await send()).json()).toMatchObject({ repeat: true })
})
test('problems are recorded for headquarters without personal details', async ({ browser, request }) => {
  expect(await (await request.get('/api/health')).json()).toEqual({ ok: true })
  const tag = `evt_bad_${run}${Math.random().toString(36).slice(2, 6)}`, payload = JSON.stringify({ id: tag, object: 'event', type: 'checkout.session.completed', data: { object: { object: 'checkout.session', payment_status: 'paid', metadata: { order_id: crypto.randomUUID() } } } })
  expect((await request.post('/api/stripe', { data: payload, headers: { 'content-type': 'application/json', 'stripe-signature': Stripe.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET! }) } })).status()).toBe(500)
  const { page: p } = await person(browser, `ops${Math.random().toString(36).slice(2, 7)}`, 'org_admin'); await p.goto('/admin/health'); const row = p.getByRole('row').filter({ hasText: 'stripe checkout.session.completed' }).first(); await expect(row).toBeVisible()
})
test('a form pressed before the page is ready never puts a password in the address', async ({ page }) => {
  await page.route('**/*.js*', async r => { await new Promise(ok => setTimeout(ok, 2500)); await r.continue() }); await page.goto('/login', { waitUntil: 'commit' })
  await page.getByLabel('Email or child username').fill('early@example.test'); await page.getByLabel('Password').fill('not a real one'); await expect(page.getByRole('button', { name: 'Log in' })).toBeDisabled(); await page.keyboard.press('Enter'); await page.waitForTimeout(500); expect(page.url()).toMatch(/\/login$/)
  await page.getByRole('button', { name: 'Log in' }).click({ timeout: 15_000 }); await expect(page.getByRole('status').filter({ hasText: /./ }).first()).toBeVisible(); expect(page.url()).toMatch(/\/login$/); await expect(page.locator('form[method=post]').first()).toBeAttached()
})
