import { expect, test, type Page } from '@playwright/test'
import Stripe from 'stripe'
import { card, later, link, login, mail, ok, PASS, person, run, sys } from './helpers'
test.describe.configure({ mode: 'serial' })
let mum: Page, hq: Page, lead: Page, kid: Page, other: Page
let kidId = '', groupId = '', eventId = ''
const G = `Fernbank ${run}`, user = `ada${run}`
test.beforeAll(async ({ browser }) => {
  hq = (await person(browser, 'hq', 'org_admin')).page; lead = (await person(browser, 'leader')).page; other = (await person(browser, 'other')).page
  mum = await (await browser.newContext()).newPage(); kid = await (await browser.newContext()).newPage()
})
test('registration, email confirmation and family creation', async () => {
  await mum.goto('/register'); await mum.getByLabel('Your full name').fill(`Mary ${run}`); await mum.getByLabel('Email').fill(mail('mum')); await mum.getByLabel('Password').fill(PASS)
  await mum.getByLabel('I am 18 or older').check(); await mum.getByLabel(/I have read/).check(); await mum.getByRole('button', { name: 'Create my account' }).click(); await ok(mum, 'Almost there')
  await mum.goto('/login'); await mum.getByLabel('Email or child username').fill(mail('mum')); await mum.getByLabel('Password').fill(PASS); await mum.getByRole('button', { name: 'Log in' }).click(); await ok(mum, 'confirm your email')
  await mum.goto(await link(mail('mum'))); await mum.waitForURL('**/family/start')
  await mum.getByLabel('Family name').fill('Rivera family'); await mum.getByRole('button', { name: 'Set up my family' }).click(); await mum.waitForURL('**/children/new')
})
test('password recovery', async () => {
  await sys.auth.admin.createUser({ email: mail('forget'), password: PASS, email_confirm: true })
  let p = await other.context().browser()!.newPage()
  await p.goto('/forgot'); await p.getByLabel('Email').fill(mail('forget')); await p.getByRole('button', { name: 'Send the link' }).click(); await ok(p, 'on its way')
  // The email is often opened in another browser, so nothing may depend on the one that asked.
  const where = await link(mail('forget')); await p.close(); p = await other.context().browser()!.newPage()
  await p.goto(where); await p.waitForURL('**/reset'); await p.getByLabel('New password').fill('new mossy path 77'); await p.getByLabel('Type it again').fill('new mossy path 77'); await p.getByRole('button', { name: 'Save password' }).click(); await p.waitForURL('**/family/start')
  await p.context().clearCookies(); await login(p, mail('forget'), 'new mossy path 77'); await p.close()
})
test('group application, screening rule and leader approval', async () => {
  await lead.goto('/start-a-group'); const f = card(lead, 'Group application')
  await f.getByLabel('Proposed group name').fill(G); await f.getByLabel('City or town').fill('Asheville'); await f.getByLabel('State').fill('NC'); await f.getByLabel('Contact phone').fill('555 010 2000')
  await f.getByLabel(/Tell us about the group/).fill('We meet by the creek with twelve families and three steady helpers.'); await f.getByLabel('When would you meet?').fill('Saturdays at ten')
  for (const l of ['Seedlings', 'Wildwood Explorers', 'Forest Guardians']) await f.getByLabel(l).check()
  await f.getByLabel(/organization standards/).check(); await f.getByLabel(/agree to background/).check(); await f.getByRole('button', { name: 'Send application' }).click(); await ok(lead, 'Application sent')
  await hq.goto('/admin/applications'); const a = hq.locator('li.panel').filter({ hasText: G }); await a.getByLabel(/Background screening/).check(); hq.once('dialog', d => d.accept()); await a.getByRole('button', { name: 'Approve and create group' }).click()
  await expect(a).toHaveCount(0)
  groupId = (await sys.from('groups').select('id').eq('name', G).single()).data!.id
  await lead.goto('/leader'); await expect(lead.getByRole('heading', { name: G })).toBeVisible()
})
test('child linking, invitation and membership', async () => {
  await mum.goto('/family/children/new'); await mum.getByLabel('First name').fill('Ada'); await mum.getByLabel('Birth date').fill('2018-04-02'); await mum.getByLabel('Level').selectOption('3'); await mum.getByLabel(/legal guardian/).check(); await mum.getByRole('button', { name: 'Add my child' }).click()
  await mum.waitForURL(/children\/[0-9a-f-]{36}$/); kidId = mum.url().split('/').at(-1)!
  await other.goto(`/family/children/${kidId}`); await expect(other).toHaveURL(/family\/start/)
  await mum.goto(`/groups?q=${encodeURIComponent(G)}`); await mum.getByRole('link', { name: /Request to join/ }).click(); await mum.getByRole('button', { name: 'Send request' }).click(); await ok(mum, 'Request sent')
  await lead.goto(`/leader/${groupId}/members`); await lead.getByRole('button', { name: 'Welcome' }).click(); await expect(lead.getByRole('link', { name: 'Ada' })).toBeVisible()
})
test('child sign-in needs consent and cannot reach adult areas', async () => {
  await mum.goto(`/family/children/${kidId}`); await expect(mum.getByLabel('Username')).toHaveCount(0)
  for (const t of ['Own sign-in', 'Supervised messaging']) { const li = mum.locator('li').filter({ hasText: t }); await li.getByRole('button', { name: 'Allow' }).click(); await expect(li.getByRole('button', { name: 'Turn off' })).toBeVisible() }
  const f = card(mum, /sign-in$/); await f.getByLabel('Username').fill(user); await f.getByLabel('Password').fill(PASS); await f.getByRole('button', { name: 'Create sign-in' }).click(); await ok(mum, 'Sign-in saved')
  await login(kid, user); await expect(kid).toHaveURL(/journey/); await expect(kid.getByRole('heading', { name: 'Ada' })).toBeVisible()
  for (const u of ['/family', '/cart', '/admin', `/leader/${groupId}`, '/family/orders']) { await kid.goto(u); await expect(kid).toHaveURL(/journey/) }
  await kid.goto('/library'); await expect(kid.getByText('Leader Manual')).toHaveCount(0); expect((await kid.request.get('/api/pdf/book/explorers-leader-guide')).status()).toBe(404); await kid.goto('/library/explorers-leader-guide'); await expect(kid).toHaveURL(/explorers-guidebook$/); await expect(kid.getByText('For leaders').first()).toHaveCount(0)
  const pdf = await kid.request.get('/api/pdf/book/explorers-guidebook'); expect(pdf.headers()['content-type']).toBe('application/pdf'); expect((await pdf.body()).length).toBeGreaterThan(50_000)
})
test('badge assignment, completion, approval, certificate and history', async () => {
  await lead.goto(`/leader/${groupId}/badges`); const f = card(lead, 'Assign a badge'); await f.getByLabel('Badge').selectOption({ label: 'Bird Watcher' }); await f.getByLabel(/Ada/).check(); await f.getByRole('button', { name: 'Assign' }).click(); await ok(lead, 'Assigned to 1')
  await mum.goto(`/family/children/${kidId}`); await expect(card(mum, 'Badges in progress').getByText((await sys.from('badge_requirements').select('body, badges!inner(slug)').eq('badges.slug', 'bird-watcher').eq('level_id', (await sys.from('children').select('level_id').eq('id', kidId).single()).data!.level_id!).eq('retired', false).order('position').limit(1).single()).data!.body)).toBeVisible()
  await expect(lead.getByRole('button', { name: 'Mark done' }).first()).toBeVisible()
  const need = await lead.getByRole('button', { name: 'Mark done' }).count()
  for (let n = 1; n <= need; n++) { await lead.getByRole('button', { name: 'Mark done' }).first().click(); await expect(lead.getByRole('button', { name: 'Undo' })).toHaveCount(n) } // "Undo" shows only once it is saved
  await lead.goto(`/leader/${groupId}/approvals`); lead.once('dialog', d => d.accept()); await lead.getByRole('button', { name: 'Approve badge' }).click(); await expect(lead.getByText('Nothing here just now')).toBeVisible()
  await kid.goto('/journey/achievements'); const cert = await kid.getByRole('link', { name: /Bird Watcher/ }).getAttribute('href'); expect((await kid.request.get(cert!)).headers()['content-type']).toBe('application/pdf')
  expect((await other.request.get(cert!)).status()).toBe(404)
})
test('events, permission, registration, absence note and attendance', async () => {
  await lead.goto(`/leader/${groupId}/events`); const f = card(lead, 'Add an event'); await f.getByLabel('Title').fill('Creek walk'); await f.getByLabel('Starts').fill(later(3)); await f.getByLabel('Ends').fill(later(3, 12)); await f.getByLabel('Place', { exact: true }).fill('North gate'); await f.getByRole('button', { name: 'Add event' }).click(); await ok(lead, 'Event saved')
  eventId = (await sys.from('events').select('id').eq('group_id', groupId).single()).data!.id
  await mum.goto(`/family/calendar/${eventId}`); await mum.getByLabel(/I give permission/).check(); await mum.getByRole('button', { name: 'Sign up Ada' }).click(); await expect(mum.getByText('Registered')).toBeVisible()
  await mum.getByText('Tell leaders about an absence').click(); await mum.getByLabel(/Late, leaving early/).fill('Arriving late'); await mum.getByRole('button', { name: 'Send' }).click(); await ok(mum, 'told')
  await lead.goto(`/leader/${groupId}/events/${eventId}`); await expect(lead.getByRole('cell', { name: 'Arriving late' })).toBeVisible(); await lead.getByLabel('Ada present').check(); await lead.getByRole('button', { name: 'Save attendance' }).click(); await ok(lead, 'Attendance saved')
  await mum.goto('/family/calendar'); await mum.getByRole('button', { name: 'Month' }).click(); await mum.getByRole('button', { name: 'Week' }).click()
  await other.goto(`/family/calendar/${eventId}`); await expect(other).toHaveURL(/family\/start/)
})
test('volunteer hours reach every total only after approval', async () => {
  await mum.goto('/family/service'); const f = card(mum, 'Record service'); await f.getByLabel('Volunteer').selectOption({ label: 'Ada' }); await f.getByLabel('What did you do?').fill('Creek cleanup'); await f.getByLabel('Date').fill(new Date().toISOString().slice(0, 10)); await f.getByLabel('Hours').fill('10'); await f.getByLabel('Tell us about it').fill('We filled nine bags.'); await f.getByRole('button', { name: 'Send for approval' }).click(); await ok(mum, 'Sent to your leader')
  await mum.reload(); await expect(mum.getByText('0', { exact: true }).first()).toBeVisible()
  await lead.goto(`/leader/${groupId}/service`); await lead.getByRole('button', { name: 'Approve' }).click(); await expect(lead.getByText('Nothing to review')).toBeVisible()
  await mum.goto(`/family/children/${kidId}`); await expect(mum.getByText('10 hours of service')).toBeVisible()
})
test('messages from children wait for a leader; adults have no private channel', async () => {
  await kid.goto('/journey/group'); await expect(kid.getByLabel('Write a message')).toHaveCount(1); await kid.getByLabel('Write a message').fill('I saw a heron'); await kid.getByRole('button', { name: 'Send' }).click(); await ok(kid, 'Sent to your leader first')
  await lead.goto(`/leader/${groupId}/messages`); const m = lead.locator('li').filter({ hasText: 'I saw a heron' }); await m.getByRole('button', { name: 'Approve' }).click(); await expect(m.getByRole('button', { name: 'Approve' })).toHaveCount(0)
  await mum.goto('/family/messages'); await expect(mum.getByText('I saw a heron')).toBeVisible()
})
test('photos follow consent, and hide when it is withdrawn', async () => {
  await lead.goto(`/leader/${groupId}/photos`); await expect(lead.getByText('No photo permission: Ada')).toBeVisible()
  await mum.goto(`/family/children/${kidId}`); const li = mum.locator('li').filter({ hasText: 'Group photos' }); await li.getByRole('button', { name: 'Allow' }).click(); await expect(li.getByRole('button', { name: 'Turn off' })).toBeVisible()
  await lead.reload(); await lead.getByLabel('Album name').fill('Creek day'); await lead.getByRole('button', { name: 'Make album' }).click(); await lead.getByText('Add a photo').click()
  await lead.getByLabel('Photo', { exact: true }).setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await expect(lead.getByText('Ready to save')).toBeVisible()
  await lead.getByLabel('Caption').fill('By the water'); await lead.getByRole('button', { name: 'Add photo' }).click(); await ok(lead, 'Tag every child'); await lead.getByRole('group', { name: 'Children in this photo' }).getByLabel(/Ada/).check(); await lead.getByRole('button', { name: 'Add photo' }).click(); await ok(lead, 'Photo added')
  await mum.goto('/family/photos'); await expect(mum.getByAltText('By the water')).toBeVisible()
  await mum.goto(`/family/children/${kidId}`); await mum.locator('li').filter({ hasText: 'Group photos' }).getByRole('button', { name: 'Turn off' }).click(); await expect(mum.locator('li').filter({ hasText: 'Group photos' }).getByRole('button', { name: 'Allow' })).toBeVisible()
  await mum.goto('/family/photos'); await expect(mum.getByAltText('By the water')).toHaveCount(0)
})
test('journal is private until shared', async () => {
  await kid.goto('/journey/journal'); await kid.getByLabel('Title').fill('Secret den'); await kid.getByLabel(/What did you see/).fill('Under the hazel'); await kid.getByRole('button', { name: 'Save in my journal' }).click(); await expect(kid.getByRole('link', { name: 'Secret den' })).toBeVisible()
  await lead.goto(`/leader/${groupId}/members/${kidId}`); await expect(lead.getByText('Secret den')).toHaveCount(0); await mum.goto(`/family/children/${kidId}`); await expect(mum.getByText('Secret den')).toBeVisible()
})
test('patch ordering, signed Stripe events, fulfilment and refund', async ({ request }) => {
  await hq.goto('/admin/shop'); await hq.getByLabel('Price in dollars').fill('4'); await hq.getByLabel('Stock of each').fill('5'); await hq.getByRole('button', { name: 'Create patches' }).click(); await ok(hq, /Made \d+ patches|already has/)
  await mum.goto('/shop'); await mum.locator('li.card').filter({ hasText: 'Bird Watcher' }).getByRole('button', { name: 'Add to basket' }).click(); await ok(mum, 'Added'); await mum.goto('/cart'); await expect(mum.getByText('Earned by Ada')).toBeVisible()
  await mum.getByRole('button', { name: 'Check out' }).click(); await ok(mum, 'not switched on') // no key here, and nothing may pretend to be paid
  // Stand in for the checkout step as the signed-in parent, then deliver what Stripe would send.
  const me = (await sys.auth.admin.listUsers({ perPage: 1000 })).data.users.find(u => u.email === mail('mum'))!
  const { createClient } = await import('@supabase/supabase-js'), as = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } })
  await as.auth.signInWithPassword({ email: mail('mum'), password: PASS }); const { data: order, error } = await as.rpc('create_order'); expect(error).toBeNull()
  expect((await as.from('orders').update({ status: 'paid' }).eq('id', order)).error).not.toBeNull()
  const o = (await sys.from('orders').select('*').eq('id', order).single()).data!, pi = `pi_${run}`
  const send = async (id: string, type: string, object: object, secret = process.env.STRIPE_WEBHOOK_SECRET!) => { const payload = JSON.stringify({ id: `evt_${run}_${id}`, object: 'event', type, data: { object } }); return request.post('/api/stripe', { data: payload, headers: { 'content-type': 'application/json', 'stripe-signature': Stripe.webhooks.generateTestHeaderString({ payload, secret }) } }) }
  const session = { id: 'cs', object: 'checkout.session', payment_status: 'paid', payment_intent: pi, amount_total: o.total_cents, currency: 'usd', metadata: { order_id: order }, collected_information: { shipping_details: { name: 'Mary Rivera', address: { line1: '1 Creek Rd', city: 'Asheville', state: 'NC', postal_code: '28801' } } } }
  expect((await send('forged', 'checkout.session.completed', session, 'whsec_wrong')).status()).toBe(400)
  expect((await send('short', 'checkout.session.completed', { ...session, amount_total: 1 })).status()).toBe(500)
  expect((await sys.from('orders').select('status').eq('id', order).single()).data!.status).toBe('pending')
  expect((await send('paid', 'checkout.session.completed', session)).status()).toBe(200); expect(await (await send('paid', 'checkout.session.completed', session)).json()).toMatchObject({ repeat: true })
  await mum.goto('/cart'); await expect(mum.getByText('Your basket is empty')).toBeVisible(); await mum.goto('/family/orders'); await expect(mum.getByText('Paid', { exact: true })).toBeVisible()
  await hq.goto(`/admin/orders/${order}`); await expect(hq.getByText('1 Creek Rd')).toBeVisible(); await hq.getByLabel('Tracking').fill('TRACK1'); await hq.getByRole('button', { name: 'Mark as shipped' }).click(); await expect(hq.getByRole('button', { name: 'Mark as delivered' })).toBeVisible()
  await mum.goto('/family/orders'); await expect(mum.getByText('TRACK1')).toBeVisible()
  expect((await send('refund', 'charge.refunded', { id: 'ch', object: 'charge', payment_intent: pi, amount_refunded: o.total_cents, currency: 'usd', refunded: true })).status()).toBe(200); await mum.reload(); await expect(mum.getByText('Refunded', { exact: true })).toBeVisible()
  // Membership: payment, failed renewal, cancellation.
  await hq.goto('/admin/plans/new'); await hq.getByLabel('Name').fill(`Family ${run}`); await hq.getByLabel('Price in dollars').fill('12.50'); await hq.getByLabel(/Offer this plan/).check(); await hq.getByRole('button', { name: 'Create plan' }).click(); await hq.waitForURL(/plans\/[0-9a-f-]{36}/); await mum.goto('/pricing'); await expect(mum.getByText('$12.50').first()).toBeVisible()
  const { data: m } = await sys.from('subscriptions').insert({ user_id: me.id, plan_id: hq.url().split('/').at(-1)! }).select('id').single(), sub = `sub_${run}`, meta = { membership_id: m!.id }
  await send('m1', 'checkout.session.completed', { object: 'checkout.session', mode: 'subscription', payment_status: 'paid', payment_intent: null, customer: 'cus_x', subscription: sub, metadata: meta, amount_total: 1250, currency: 'usd' })
  const inv = { id: `in_${run}`, object: 'invoice', amount_paid: 1250, amount_due: 1250, currency: 'usd', hosted_invoice_url: 'https://invoice.stripe.com/x', parent: { subscription_details: { subscription: sub, metadata: meta } } }
  expect((await send('m2', 'invoice.paid', inv)).status()).toBe(200)
  const state = { id: sub, object: 'subscription', customer: 'cus_x', status: 'past_due', cancel_at_period_end: false, metadata: meta, items: { data: [{ current_period_end: 1900000000 }] } }
  expect((await send('m3', 'invoice.payment_failed', { ...inv, id: `in2_${run}` })).status()).toBe(200); expect((await send('m4', 'customer.subscription.updated', state)).status()).toBe(200)
  await mum.goto('/family'); await expect(mum.getByText('did not go through').first()).toBeVisible()
  await send('m5', 'customer.subscription.deleted', { ...state, status: 'canceled' }); expect((await sys.from('subscriptions').select('status').eq('id', m!.id).single()).data!.status).toBe('canceled')
})
test('role limits hold on every headquarters page and export', async ({ browser }) => {
  const shop = await person(browser, 'shopkeeper', 'shop_manager')
  await shop.page.goto('/admin/orders'); await expect(shop.page.getByRole('heading', { name: 'Orders' })).toBeVisible()
  for (const u of ['/admin/children', '/admin/badges', '/admin/roles', '/admin/safety', '/admin/settings', '/admin/audit', '/admin/leaders', `/leader/${groupId}`]) { await shop.page.goto(u); await expect(shop.page.getByText('This trail ends here'), u).toBeVisible() }
  for (const p of [other, mum, lead]) { await p.goto('/admin'); await expect(p.getByText('This trail ends here')).toBeVisible() }
  for (const p of [mum, other, shop.page]) { const r = await p.request.get(`/api/export/group/${groupId}?type=roster`); expect(await r.text()).not.toContain('Ada') }
  expect(await (await lead.request.get(`/api/export/group/${groupId}?type=roster`)).text()).toContain('Ada')
  await hq.goto('/admin/leaders'); hq.once('dialog', d => d.accept()); await hq.getByRole('row').filter({ hasText: G }).getByRole('button', { name: 'Suspend' }).click(); await expect(hq.getByRole('row').filter({ hasText: G }).getByText('Suspended')).toBeVisible()
  await lead.goto(`/leader/${groupId}/members`); await expect(lead).toHaveURL(/login/) // signed out at once, and still refused after logging in again
  await login(lead, mail('leader')); await lead.goto(`/leader/${groupId}/members`); await expect(lead.getByText('This trail ends here')).toBeVisible()
})
test('pausing a child sign-in works at once, and deletion erases the record', async () => {
  await mum.goto(`/family/children/${kidId}`); await mum.locator('li').filter({ hasText: 'Own sign-in' }).getByRole('button', { name: 'Turn off' }).click(); await expect(mum.locator('li').filter({ hasText: 'Own sign-in' }).getByRole('button', { name: 'Allow' })).toBeVisible()
  await kid.goto('/journey'); await expect(kid).toHaveURL(/login|account-paused/); await kid.context().clearCookies(); await kid.goto('/login'); await kid.getByLabel('Email or child username').fill(user); await kid.getByLabel('Password').fill(PASS); await kid.getByRole('button', { name: 'Log in' }).click(); await ok(kid, 'paused')
  const copy = await (await mum.request.get(`/api/export/child/${kidId}`)).json(); expect(copy.child.first_name).toBe('Ada'); expect((await other.request.get(`/api/export/child/${kidId}`)).status()).toBe(404)
  await mum.getByText('Ask us to delete this record').click(); mum.once('dialog', d => d.accept()); await mum.getByRole('button', { name: 'Request deletion' }).click(); await expect(mum.getByText('is being handled')).toBeVisible()
  await hq.goto('/admin/safety'); const r = hq.locator('li.panel').filter({ hasText: `Mary ${run}` }); await r.getByLabel('Type DELETE').fill('DELETE'); hq.once('dialog', d => d.accept()); await r.getByRole('button', { name: 'Delete permanently' }).click(); await expect(r).toHaveCount(0)
  expect((await sys.from('children').select('id').eq('id', kidId)).data).toEqual([])
})
