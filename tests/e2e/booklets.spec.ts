import { createClient } from '@supabase/supabase-js'
import { expect, test } from '@playwright/test'
import { login, ok, person, sys, world } from './helpers'
const anon = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } })
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF')

test('a badge booklet: levels, work for one level, a document, and finishing the badge', async ({ browser, page }) => {
  test.setTimeout(120_000)
  const w = await world(), t = Math.random().toString(36).slice(2, 7), name = `Moss ${t}`, { data: c } = await sys.from('badge_categories').select('id').limit(1).single()
  const { data: b } = await sys.from('badges').insert({ slug: `moss-${t}`, name, description: 'd', category_id: c!.id, pillar_key: 'explore', level_ids: [2, 3], min_age: 5, max_age: 9, motif: 'leaf', status: 'published' }).select('id').single()
  await sys.from('badge_requirements').insert({ badge_id: b!.id, position: 1, body: 'Find some moss' })
  // Not for this child's level yet
  const kid = page; await login(kid, w.child); await kid.goto('/journey/badges'); await expect(kid.getByRole('heading', { name: 'Explore badges for your level' })).toBeVisible(); await expect(kid.getByRole('link', { name })).toHaveCount(0)

  const { page: hq } = await person(browser, `hb${t}`, 'curriculum_editor'); await hq.goto(`/admin/badges/${b!.id}`)
  await expect(hq.getByText('Add work for Forest Guardians')).toHaveCount(0)
  await hq.getByLabel('Forest Guardians').check(); await hq.getByRole('button', { name: 'Save levels' }).click(); await ok(hq, 'Levels saved')
  expect((await sys.from('badges').select('min_age, max_age, level_ids').eq('id', b!.id).single()).data).toEqual({ min_age: 5, max_age: 19, level_ids: [2, 3, 7] })
  const add = async (level: string, kind: string, what: string, more = '', file = false) => {
    const box = hq.locator('#requirements details.panel').filter({ has: hq.getByRole('heading', { name: level }) }), link = box.getByText(`Add work for ${level}`)
    if (!(await link.isVisible())) await box.getByRole('heading', { name: level }).click()
    const f = box.locator('form').last(); if (!(await f.isVisible())) await link.click()
    await f.getByLabel('Kind').selectOption({ label: kind }); await f.getByLabel('What to do').fill(what); await f.getByLabel('Instructions').fill(more)
    if (file) { await f.getByLabel('Document (optional)').setInputFiles({ name: 'Moss chart.pdf', mimeType: 'application/pdf', buffer: pdf }); await expect(f.getByText('Ready to save')).toBeVisible() }
    await f.getByRole('button', { name: 'Add to the booklet' }).click(); await expect(box.locator('summary').filter({ hasText: what })).toBeVisible()
  }
  await add('Forest Guardians', 'Assignment', 'Map every moss in the park', 'Work in pairs.\nBring a hand lens.'); await add('Forest Guardians', 'Document', 'Fill in the moss chart', '', true); await add('Meadow Seedlings', 'Activity', 'Stroke soft moss')

  // The child now sees the badge, with the work for each level and their own level marked
  await kid.goto('/journey/badges'); await kid.getByRole('link', { name }).click(); const card = kid.locator('section.card').filter({ has: kid.getByRole('heading', { name: /This is your level/ }) })
  await expect(card.getByText('Map every moss in the park')).toBeVisible(); await expect(card.getByText('Bring a hand lens.')).toBeVisible(); await expect(card.getByText('Stroke soft moss')).toHaveCount(0); await expect(kid.getByText('Stroke soft moss')).toBeVisible()
  const href = (await card.getByRole('link', { name: 'Moss chart.pdf' }).getAttribute('href'))!, got = await kid.request.get(href); expect(got.headers()['content-type']).toBe('application/pdf'); expect((await got.body()).equals(pdf)).toBe(true)
  expect((await (await kid.request.get(`/api/pdf/badge/moss-${t}?level=7`)).body()).length).toBeGreaterThan(1000)

  // Visitors see the short list and nothing more
  const out = await (await browser.newContext()).newPage(); await out.goto(`/badges/moss-${t}`); await expect(out.getByText('Find some moss')).toBeVisible(); await expect(out.getByText('Map every moss in the park')).toHaveCount(0); await expect(out.getByText('Stroke soft moss')).toHaveCount(0)
  expect((await out.request.get(href)).status()).toBe(401); expect((await anon().from('badge_requirements').select('body').eq('badge_id', b!.id)).data).toEqual([{ body: 'Find some moss' }])
  const { data: row } = await sys.from('badge_requirements').select('file_path').eq('badge_id', b!.id).eq('kind', 'document').single(); expect((await anon().storage.from('booklet-files').download(row!.file_path!)).data).toBeNull()

  // The leader gives it, and it is ready only when the shared work and this level's work are done
  const { page: lead, id } = await person(browser, `lb${t}`); await sys.from('group_leaders').insert({ group_id: w.g, user_id: id, role: 'leader', status: 'approved', screening_confirmed_at: new Date().toISOString() })
  await lead.goto(`/leader/${w.g}/badges`); await lead.getByLabel('Badge').selectOption({ label: name }); await lead.getByLabel(/Kit/).check(); await lead.getByRole('button', { name: 'Assign' }).click(); await ok(lead, 'Assigned to 1')
  await expect(lead.getByText('Stroke soft moss')).toHaveCount(0); await expect(lead.getByRole('button', { name: 'Mark done' })).toHaveCount(3)
  for (let n = 1; n <= 3; n++) { await expect(lead.getByRole('button', { name: 'Approve badge' })).toHaveCount(0); await lead.getByRole('button', { name: 'Mark done' }).first().click(); await expect(lead.getByRole('button', { name: 'Undo' })).toHaveCount(n) }
  await expect(lead.getByRole('button', { name: 'Approve badge' })).toBeVisible()
  // Something added later has to be done too
  await add('Forest Guardians', 'Activity', 'Teach a friend about moss'); await lead.reload(); await expect(lead.getByRole('button', { name: 'Approve badge' })).toHaveCount(0)
  await lead.getByRole('button', { name: 'Mark done' }).click(); lead.once('dialog', d => d.accept()); await lead.getByRole('button', { name: 'Approve badge' }).click()
  await expect.poll(async () => (await sys.from('earned_badges').select('requirements_snapshot').eq('child_id', w.c).eq('badge_id', b!.id).maybeSingle()).data?.requirements_snapshot).toHaveLength(4)
  await kid.goto('/journey/badges'); await expect(kid.getByRole('heading', { name: 'Earned' })).toBeVisible(); await expect(kid.getByRole('link', { name }).first()).toBeVisible()
  await hq.setViewportSize({ width: 360, height: 780 }); await hq.reload(); expect(await hq.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await sys.from('badges').update({ status: 'retired' }).eq('id', b!.id)
})
