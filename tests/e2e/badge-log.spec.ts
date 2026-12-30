import { expect, test } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { card, login, ok, person, sys, world } from './helpers'
test('badge log: a meeting, who came, who earned the badge, notes, and the list for ordering', async ({ browser, page }, info) => {
  test.setTimeout(120_000)
  const w = await world(), t = Math.random().toString(36).slice(2, 7), { data: fam } = await sys.from('children').select('family_id').eq('id', w.c).single()
  const { data: two } = await sys.from('children').insert({ family_id: fam!.family_id, first_name: 'Wren', last_name: 'Little', birth_date: '2008-05-05', level_id: 7 }).select('id').single(); await sys.from('group_memberships').insert({ group_id: w.g, child_id: two!.id, status: 'active' })
  const { page: lead, id } = await person(browser, `lg${t}`); await sys.from('group_leaders').insert({ group_id: w.g, user_id: id, role: 'leader', status: 'approved', screening_confirmed_at: new Date().toISOString() })
  await lead.goto(`/leader/${w.g}`); await lead.getByRole('link', { name: 'Badge Log' }).first().click(); await expect(lead).toHaveURL(/badge-log$/)
  const f = card(lead, 'Add a meeting'); await f.getByLabel('Date').fill('2026-03-14'); await f.getByLabel('Badge worked on').selectOption({ label: 'Pottery' }); await f.getByLabel('Stage').selectOption('discover')
  await f.getByLabel('Kit came').check(); await f.getByLabel('Wren Little came').check(); await f.getByLabel('Notes').fill('Clay was too wet.\nBring boards next time.'); await f.getByRole('button', { name: 'Save meeting' }).click(); await ok(lead, 'Meeting saved')
  const log = card(lead, /^Meetings/); await expect(log.getByText('Mar 14, 2026')).toBeVisible(); await expect(log.getByText('Came (2):')).toBeVisible(); await expect(log.getByText('Nobody yet')).toBeVisible(); await expect(log.getByText('Bring boards next time.')).toBeVisible()
  await log.getByRole('link', { name: /Change the meeting/ }).click(); await lead.getByLabel('Kit earned the badge').check()
  lead.once('dialog', d => d.dismiss()); await lead.getByRole('button', { name: 'Save changes' }).click(); expect((await sys.from('earned_badges').select('id').eq('child_id', w.c)).data).toEqual([])
  lead.once('dialog', d => d.accept()); await lead.getByRole('button', { name: 'Save changes' }).click(); await expect(lead.getByText('It cannot be changed, because a child earned it here.')).toBeVisible()
  expect((await sys.from('earned_badges').select('badge_name, earned_on').eq('child_id', w.c)).data).toEqual([{ badge_name: 'Pottery', earned_on: '2026-03-14' }])
  await lead.getByRole('link', { name: 'Back to the badge log' }).click(); await expect(log.getByText('Earned the badge (1):')).toBeVisible()
  const pdf = `/api/pdf/group-badges/${w.g}`; await expect(lead.getByRole('link', { name: 'Badges earned' })).toHaveAttribute('href', pdf); const got = await lead.request.get(pdf); expect(got.headers()['content-type']).toBe('application/pdf'); writeFileSync(info.outputPath('badges.pdf'), await got.body())
  // The family sees the badge, not the log or the group's list
  await login(page, w.child); await page.goto('/journey/achievements'); await expect(page.getByText('Pottery').first()).toBeVisible()
  const mum = await (await browser.newContext()).newPage(); await login(mum, w.parent); for (const u of [pdf, `/leader/${w.g}/badge-log`]) expect(await (await mum.request.get(u)).text()).not.toContain('Clay was too wet'); expect((await mum.request.get(pdf)).headers()['content-type']).not.toBe('application/pdf')
  await lead.setViewportSize({ width: 390, height: 1500 }); await lead.reload(); await expect(log.getByText('Earned the badge (1):')).toBeVisible(); expect(await lead.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1); await lead.screenshot({ path: info.outputPath('log.png'), fullPage: true })
  await lead.goto(await lead.getByRole('link', { name: /Change the meeting/ }).getAttribute('href') as string); lead.once('dialog', d => d.accept()); await lead.getByRole('button', { name: 'Remove meeting' }).click(); await expect(lead.getByText('No meetings here yet.')).toBeVisible(); expect((await sys.from('earned_badges').select('id').eq('child_id', w.c)).data).toHaveLength(1)
})
