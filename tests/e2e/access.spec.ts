import { expect, test } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import Stripe from 'stripe'
import { code, login, mail, ok, PASS, person, run, sys, world } from './helpers'
test.describe.configure({ mode: 'parallel' })
const api = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } })
const nick = (n: string) => `${n}${Math.random().toString(36).slice(2, 7)}`

/** Pages start arriving before the check finishes, so a refusal can come inside a 200. This marker is the refusal itself. */
const opens = async (p: import('@playwright/test').Page, u: string) => { const r = await p.request.get(u); return r.status() === 200 && r.url().includes(u) && !(await r.text()).includes('NEXT_HTTP_ERROR_FALLBACK;404') }
test('every headquarters page and export, tried by every role', async ({ browser }) => {
  test.setTimeout(120_000)
  const pages: Record<string, string> = { regions: 'groups', levels: 'curriculum', pillars: 'curriculum', badges: 'curriculum', categories: 'curriculum', curriculum: 'curriculum', sources: 'curriculum', requirements: 'curriculum', 'award-requirements': 'curriculum', traditions: 'content', products: 'shop', plans: 'shop', service: 'content', reports: 'content', announcements: 'content', applications: 'groups', audit: 'audit', awards: 'awards', ceremonies: 'content', children: 'members', events: 'content', families: 'members', groups: 'groups', guidebooks: 'curriculum', health: 'settings', inbox: 'content', leaders: 'groups', orders: 'shop', payments: 'shop', photos: 'safety', roles: 'roles', safety: 'safety', settings: 'settings', shop: 'shop' }
  const roles: Record<string, string[]> = { curriculum_editor: ['content', 'curriculum'], shop_manager: ['shop'], award_reviewer: ['awards'] }
  await Promise.all(Object.entries(roles).map(async ([role, may]) => {
    const { page } = await person(browser, nick(role.slice(0, 4)), role)
    for (const [u, needs] of Object.entries(pages)) expect(await opens(page, `/admin/${u}`), `${role} opens ${u}`).toBe(may.includes(needs))
    for (const [t, needs] of [['orders', 'shop'], ['payments', 'shop'], ['groups', 'groups'], ['service', 'groups']]) expect((await page.request.get(`/api/export/admin?type=${t}`)).status(), `${role} exports ${t}`).toBe(may.includes(needs) ? 200 : 404)
  }))
  // Pages for one record, with a real record, so a refusal is about the role and not a missing page.
  const one = async (t: 'badges' | 'guidebooks') => (await sys.from(t).select('id').limit(1).single()).data!.id
  const item = nick('item'), product = (await sys.from('products').insert({ slug: item, name: item, description: 'd', category_id: 1, status: 'draft' }).select('id').single()).data!.id
  const [badge, book] = [await one('badges'), await one('guidebooks')], { data: section } = await sys.from('guidebook_sections').select('id').eq('guidebook_id', book).limit(1).single()
  const w = await world(), buyer = (await sys.auth.admin.listUsers({ perPage: 1000 })).data.users.find(x => x.email === w.parent)!.id
  const { data: order } = await sys.from('orders').insert({ user_id: buyer, status: 'paid', subtotal_cents: 100, total_cents: 100 }).select('id').single()
  const single: Record<string, string> = { [`badges/${badge}`]: 'curriculum', [`guidebooks/${book}/${section!.id}`]: 'curriculum', [`products/${product}`]: 'shop', [`orders/${order!.id}`]: 'shop' }
  const { data: region } = await sys.from('regions').select('id').limit(1).maybeSingle(), area = region ?? (await sys.from('regions').insert({ name: nick('Region') }).select('id').single()).data!
  await Promise.all([...Object.entries(roles), ['regional_admin', []] as [string, string[]]].map(async ([role, may]) => {
    const { page, id } = await person(browser, nick('one'), role === 'regional_admin' ? undefined : role)
    if (role === 'regional_admin') { expect((await sys.from('role_assignments').insert({ user_id: id, role_key: role, region_id: area.id })).error).toBeNull(); for (const u of Object.keys(pages)) expect(await opens(page, `/admin/${u}`), `${role} opens ${u}`).toBe(false) }
    for (const [u, needs] of Object.entries(single)) expect(await opens(page, `/admin/${u}`), `${role} opens ${u}`).toBe(may.includes(needs))
  }))
  for (const who of [w.parent, w.child]) { const p = await (await browser.newContext()).newPage(); await login(p, who); for (const u of [...Object.keys(pages), ...Object.keys(single)]) expect(await opens(p, `/admin/${u}`), `${who} opens ${u}`).toBe(false) }
})
test('losing a role ends open sessions, on the website and in the database', async ({ browser }) => {
  const who = nick('gone'), a = await person(browser, who, 'org_admin'), direct = api()
  const { data } = await direct.auth.signInWithPassword({ email: mail(who), password: PASS }); const { data: f } = await direct.auth.mfa.listFactors(); expect((await direct.auth.mfa.challengeAndVerify({ factorId: f!.totp[0].id, code: code(a.secret, Date.now() + 30_000) })).error).toBeNull()
  expect(data.user!.id).toBe(a.id); expect((await direct.from('role_assignments').select('id')).data!.length).toBeGreaterThan(0)
  await sys.from('role_assignments').delete().eq('user_id', a.id)
  const after = await direct.from('profiles').select('id'); expect(after.data ?? []).toEqual([]); expect((await direct.storage.from('group-photos').list('x')).data ?? []).toEqual([])
  expect((await direct.from('levels').select('id')).data!.length).toBe(7) // public things still open
  await a.page.goto('/admin'); await expect(a.page).toHaveURL(/login/); await a.page.goto('/badges'); await expect(a.page.getByRole('heading', { level: 1 })).toBeVisible()
})
test('an administrator switches an account off and on', async ({ browser }) => {
  const w = await world(), boss = (await person(browser, nick('boss'), 'org_admin')).page, p = await (await browser.newContext()).newPage(); boss.on('dialog', d => d.accept())
  await login(p, w.parent); await expect(p.getByText('Kit').first()).toBeVisible(); const direct = api(); await direct.auth.signInWithPassword({ email: w.parent, password: PASS }); expect((await direct.from('children').select('id')).data!.length).toBe(1)
  await boss.goto('/admin/roles'); await boss.getByLabel('The account’s email').fill(w.parent); await boss.getByRole('button', { name: 'Switch off' }).click(); await ok(boss, 'Switched off')
  expect((await direct.from('children').select('id')).data ?? []).toEqual([]); await p.goto('/family/children'); await expect(p).toHaveURL(/login/)
  await p.getByLabel('Email or child username').fill(w.parent); await p.getByLabel('Password').fill(PASS); await p.getByRole('button', { name: 'Log in' }).click(); await ok(p, 'paused')
  expect((await sys.from('children').select('id').eq('id', w.c)).data!.length).toBe(1) // nothing was lost
  const row = boss.getByRole('row').filter({ hasText: w.parent.split('-')[0] }); await row.getByRole('button', { name: 'Switch on' }).click(); await expect(row).toHaveCount(0); await login(p, w.parent); await expect(p.getByText('Kit').first()).toBeVisible()
})
test('payments: forged messages refused, and the same event sent five times at once counts once', async ({ request }) => {
  const w = await world(), { data: u } = await sys.from('guardians').select('user_id, children:families(children(id))').limit(1).order('user_id'); expect(u).toBeTruthy()
  const parent = (await sys.auth.admin.listUsers({ perPage: 1000 })).data.users.find(x => x.email === w.parent)!.id, pay = `pi_${nick('x')}`
  const { data: o } = await sys.from('orders').insert({ user_id: parent, status: 'pending', subtotal_cents: 700, total_cents: 700 }).select('id').single()
  const payload = JSON.stringify({ id: `evt_${run}${nick('s')}`, object: 'event', type: 'checkout.session.completed', data: { object: { object: 'checkout.session', payment_status: 'paid', payment_intent: pay, amount_total: 700, currency: 'usd', metadata: { order_id: o!.id } } } })
  const send = (secret: string, body = payload) => request.post('/api/stripe', { data: body, headers: { 'content-type': 'application/json', 'stripe-signature': Stripe.webhooks.generateTestHeaderString({ payload, secret }) } })
  const status = async () => (await sys.from('orders').select('status').eq('id', o!.id).single()).data!.status
  expect((await send('whsec_wrong')).status()).toBe(400); expect((await send(process.env.STRIPE_WEBHOOK_SECRET!, payload.replace('700', '701'))).status()).toBe(400); expect((await request.post('/api/stripe', { data: payload })).status()).toBe(400); expect(await status()).toBe('pending')
  const all = await Promise.all(Array.from({ length: 5 }, () => send(process.env.STRIPE_WEBHOOK_SECRET!))); for (const r of all) expect([200, 503]).toContain(r.status()); expect(all.some(r => r.status() === 200)).toBe(true)
  expect(await status()).toBe('paid'); expect((await sys.from('payments').select('id').eq('order_id', o!.id)).data!.length).toBe(1); expect((await sys.from('notifications').select('id').eq('user_id', parent).like('title', 'Thank you%')).data!.length).toBe(1)
})
test('two checkouts at the same moment make one order', async () => {
  const w = await world(), a = api(), b = api(); await a.auth.signInWithPassword({ email: w.parent, password: PASS }); const { data: me } = await b.auth.signInWithPassword({ email: w.parent, password: PASS })
  const sku = nick('sku'), { data: p } = await sys.from('products').insert({ slug: sku, name: sku, description: 'd', category_id: 1, status: 'active' }).select('id').single(), { data: v } = await sys.from('product_variants').insert({ product_id: p!.id, sku, price_cents: 500, stock: 10 }).select('id').single()
  await sys.from('cart_items').insert({ user_id: me.user!.id, variant_id: v!.id, quantity: 1 })
  const r = await Promise.all([a.rpc('create_order'), b.rpc('create_order'), a.rpc('create_order')]); expect(r.filter(x => !x.error).length).toBe(1); expect(r.filter(x => x.error?.code === '23505').length).toBe(2)
  expect((await sys.from('product_variants').select('stock').eq('id', v!.id).single()).data!.stock).toBe(9); await sys.from('products').update({ status: 'draft' }).eq('id', p!.id)
})
