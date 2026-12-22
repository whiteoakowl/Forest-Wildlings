import { expect, test, type Browser } from '@playwright/test'
import { card, later, login, ok, person, sys, world } from './helpers'
test.describe.configure({ mode: 'parallel' })
const yes = (p: import('@playwright/test').Page) => p.on('dialog', d => d.accept())
const leaderOf = async (b: Browser, g: string, n: string) => { const l = await person(b, `${n}${Math.random().toString(36).slice(2, 6)}`); await sys.from('group_leaders').insert({ group_id: g, user_id: l.id, role: 'leader', status: 'approved', screening_confirmed_at: new Date().toISOString() }); return l.page }
test('Forest Master Award from application to two-person panel', async ({ page, browser }) => {
  const w = await world(); await login(page, w.child); await page.getByRole('button', { name: 'Begin my application' }).click(); await page.getByRole('link', { name: 'Open my application' }).click(); await page.waitForURL(/award/); const url = page.url(), app = url.split('/').at(-1)!
  await page.getByLabel('Your evidence').first().fill('I planned and led four creek days; Mr. Oak can confirm.'); await page.getByRole('button', { name: 'Save evidence' }).first().click(); await ok(page, 'Saved'); await expect(page.getByRole('button', { name: 'Send to the review panel' })).toBeDisabled()
  const lead = await leaderOf(browser, w.g, 'verifier'); yes(lead); await lead.goto(url); await lead.getByRole('button', { name: /I have checked/ }).first().click(); await expect(lead.getByText('Verified', { exact: true })).toHaveCount(1)
  await sys.from('award_evidence').update({ statement: 'Evidence recorded for the test.', verified_at: new Date().toISOString() }).eq('application_id', app)
  await page.reload(); await page.getByLabel('Project title').fill('Creek restoration'); await page.getByLabel('Project summary').fill('We planted three hundred native plugs with two partner groups and handed the plan to the town.'); await page.getByRole('button', { name: 'Send to the review panel' }).click(); await expect(page.getByText('Submitted')).toBeVisible()
  for (const [i, n] of ['reva', 'revb'].entries()) {
    const r = (await person(browser, `${n}${Math.random().toString(36).slice(2, 6)}`, 'award_reviewer')).page; yes(r); await r.goto('/admin/awards'); const c = r.locator('li').filter({ has: r.locator(`a[href="/award/${app}"]`) })
    if (!i) { await c.getByLabel('Final presentation').fill(later(5)); await c.getByRole('button', { name: 'Set presentation' }).click() }
    await c.getByLabel('Comments').fill('Careful, useful and lasting work.'); await c.getByRole('button', { name: 'Record my decision' }).click(); await expect(c.getByText(i ? 'Awarded' : 'Careful, useful').first()).toBeVisible()
  }
  await page.goto('/journey/achievements'); const href = await page.getByRole('link', { name: /Forest Master Award/ }).getAttribute('href'); expect((await page.request.get(href!)).status()).toBe(200)
})
test('invitation links: group place, second guardian and assistant leader', async ({ page, browser }) => {
  const w = await world(); await login(page, w.parent); const lead = await leaderOf(browser, w.g, 'inviter')
  await lead.goto(`/leader/${w.g}/members`); await lead.getByLabel('Who is it for?').fill('The Lees'); await lead.getByRole('button', { name: 'Make a link' }).click(); await expect(lead.getByRole('button', { name: 'Copy link' })).toBeVisible()
  const token = (await sys.from('group_invitations').select('token').eq('group_id', w.g).single()).data!.token
  await page.goto('/family/children/new'); await page.getByLabel('First name').fill('Bea'); await page.getByLabel('Birth date').fill('2019-01-01'); await page.getByLabel(/legal guardian/).check(); await page.getByRole('button', { name: 'Add my child' }).click(); await page.waitForURL(/children\/[0-9a-f-]{36}$/)
  await page.goto(`/join/${w.g}?token=${token}`); await page.getByLabel('Which child?').selectOption({ label: 'Bea' }); await page.getByRole('button', { name: 'Accept invitation' }).click(); await ok(page, 'Welcome')
  await page.getByRole('button', { name: 'Accept invitation' }).click(); await expect(page.locator('main form [role=status]')).not.toContainText('Welcome')
  await page.goto('/family/account'); await page.getByRole('button', { name: 'Create a link' }).click(); await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible()
  const fam = (await sys.from('children').select('family_id').eq('id', w.c).single()).data!.family_id, inv = (await sys.from('family_invitations').select('token').eq('family_id', fam).single()).data!.token
  const two = (await person(browser, `gran${Math.random().toString(36).slice(2, 6)}`)).page; await two.goto(`/family/invite/${inv}`); await two.getByLabel(/relationship/).fill('Grandparent'); await two.getByRole('button', { name: 'Join this family' }).click(); await two.waitForURL('**/family'); await expect(two.getByRole('link', { name: 'Bea' })).toBeVisible()
  const help = (await person(browser, `help${Math.random().toString(36).slice(2, 6)}`)).page; await help.goto(`/join/${w.g}/leader`); await help.getByLabel(/Tell us about yourself/).fill('I have led garden clubs for ten years and love the rain.'); await help.getByRole('button', { name: 'Send my offer' }).click(); await ok(help, 'Thank you'); await help.goto(`/leader/${w.g}`); await expect(help.getByText('This trail ends here')).toBeVisible()
})
test('waiting list, contact form, password change and level advancement', async ({ page, browser }) => {
  const w = await world(), lead = await leaderOf(browser, w.g, 'planner'); yes(lead); await login(page, w.parent)
  await lead.goto(`/leader/${w.g}/members/${w.c}`); await lead.getByLabel('New level').selectOption('6'); await lead.getByLabel(/What has this child achieved/).fill('Led the spring creek survey.'); await lead.getByRole('button', { name: 'Record new level' }).click(); await expect(lead.getByText('Led the spring creek survey.', { exact: false }).last()).toBeVisible()
  const e = (await sys.from('events').insert({ group_id: w.g, title: 'Tiny hike', kind: 'hike', starts_at: new Date(Date.now() + 1e8).toISOString(), ends_at: new Date(Date.now() + 2e8).toISOString(), location: 'Gate', capacity: 1, requires_permission: false }).select('id').single()).data!.id
  const x = await world(); await sys.from('group_memberships').delete().eq('child_id', x.c); await sys.from('group_memberships').insert({ child_id: x.c, group_id: w.g, status: 'active' }); await sys.from('event_registrations').insert({ event_id: e, child_id: x.c, status: 'registered' })
  await page.goto(`/family/calendar/${e}`); await page.getByRole('button', { name: 'Sign up Kit' }).click(); await expect(page.getByText('Waitlisted')).toBeVisible()
  const q = await (await browser.newContext()).newPage(); await login(q, x.parent); yes(q); await q.goto(`/family/calendar/${e}`); await q.getByRole('button', { name: 'Cancel sign-up' }).click(); await expect(q.getByRole('button', { name: 'Sign up Kit' })).toBeVisible(); await page.reload(); await expect(page.getByText('Registered')).toBeVisible()
  await page.goto('/family/account'); const c = card(page, 'Password'); await c.getByLabel('Current password').fill('wrong'); await c.getByLabel('New password').fill('another mossy path 9'); await c.getByRole('button').click(); await ok(page, 'not right')
  await page.goto('/contact'); await page.getByLabel('Your name').fill('Sam'); await page.getByLabel('Email').fill(`sam${Date.now()}@example.test`); await page.getByLabel('Message').fill('Do you have a group near the river?'); await page.getByRole('button', { name: 'Send message' }).click(); await ok(page, 'Thank you')
})
