import { expect, test } from '@playwright/test'
import { login, ok, person, run, sys, world } from './helpers'
test('headquarters edits, versions, restores and publishes curriculum', async ({ browser }) => {
  const hq = (await person(browser, 'editor', 'curriculum_editor')).page, reader = await (await browser.newContext()).newPage(); await login(reader, (await world()).parent)
  await hq.goto('/admin/guidebooks/new'); await hq.getByLabel('Title').fill(`Bog book ${run}`); await hq.getByLabel('Summary').fill('Wet places'); await hq.getByLabel('Edition').fill('First'); await hq.getByRole('button', { name: 'Create book' }).click(); await hq.waitForURL(/guidebooks\/[0-9a-f-]{36}$/); const book = hq.url()
  await hq.getByLabel('Status').selectOption('published'); await hq.getByRole('button', { name: 'Save changes' }).click(); await ok(hq, 'Add at least one chapter')
  await hq.getByText('Add a chapter').click(); await hq.getByLabel('Chapter title').fill('Sphagnum'); await hq.getByRole('textbox', { name: 'Text' }).fill('First words'); await hq.getByRole('button', { name: 'Tick list' }).click(); await expect(hq.getByLabel('Preview').getByText('Second')).toBeVisible(); await hq.getByRole('button', { name: 'Save chapter' }).click(); await hq.waitForURL(/guidebooks\/.+\/.+/)
  await hq.getByRole('textbox', { name: 'Text' }).fill('Second words'); await hq.getByRole('button', { name: 'Save chapter' }).click(); await ok(hq, 'Chapter saved')
  await hq.getByRole('link', { name: 'Version history' }).click(); hq.once('dialog', d => d.accept()); await hq.getByRole('button', { name: 'Restore this version' }).last().click(); await expect(hq.getByText('Version 3')).toBeVisible()
  const slug = (await sys.from('guidebooks').select('slug').eq('id', book.split('/').at(-1)!).single()).data!.slug
  await reader.goto(`/library/${slug}`); await expect(reader.getByText('This trail ends here')).toBeVisible()
  await hq.goto(book); await hq.getByLabel('Status').selectOption('published'); await hq.getByRole('button', { name: 'Save changes' }).click(); await expect(hq.getByText('Published', { exact: true }).first()).toBeVisible()
  await reader.goto(`/library/${slug}`); await expect(reader.getByText('First words')).toBeVisible()
  expect((await hq.request.get(`/api/pdf/book/${slug}`)).status()).toBe(200)
  await hq.goto(book); await hq.getByLabel('Status').selectOption('retired'); await hq.getByRole('button', { name: 'Save changes' }).click(); await expect(hq.getByText('Archived', { exact: true }).first()).toBeVisible()
  await reader.goto(`/library/${slug}`); await expect(reader.getByText('This trail ends here')).toBeVisible()
})

test('badges: a draft disappears from public and member pages, and returns when published', async ({ browser, page }) => {
  test.setTimeout(90_000)
  const t = Math.random().toString(36).slice(2, 7), name = `Moss ${t}`, slug = `moss-${t}`, w = await world(), { data: base } = await sys.from('badges').select('category_id, pillar_key').limit(1).single(), { data: kid } = await sys.from('children').select('level_id').eq('id', w.c).single()
  const id = (await sys.from('badges').insert({ slug, name, description: 'd', category_id: base!.category_id, pillar_key: base!.pillar_key, level_ids: [kid!.level_id!], min_age: 5, max_age: 18, motif: 'leaf', status: 'draft' }).select('id').single()).data!.id
  await sys.from('badges').update({ related_slugs: [slug] }).eq('slug', 'pottery')
  const { page: hq } = await person(browser, `bd${t}`, 'curriculum_editor'); hq.on('dialog', d => d.accept()); await hq.goto(`/admin/badges?status=draft&q=${t}`); const row = hq.getByRole('row').filter({ hasText: name })
  await row.getByRole('button', { name: 'Publish' }).click(); await expect(row.getByText('Add at least one requirement before publishing.')).toBeVisible(); await sys.from('badge_requirements').insert({ badge_id: id, position: 1, body: 'Find moss' })
  await login(page, w.child); await sys.from('earned_badges').insert({ child_id: w.c, badge_id: id, level_id: kid!.level_id!, badge_name: name, requirements_snapshot: [] })
  const out = await (await browser.newContext()).newPage(), seen = async (yes: boolean) => {
    expect((await out.goto(`/badges/${slug}`))!.status()).toBe(yes ? 200 : 404); expect((await out.request.get(`/api/pdf/badge/${slug}`)).status()).toBe(yes ? 200 : 404)
    for (const u of ['/badges', '/badges/pottery']) { await out.goto(u); await expect(out.getByText(name)).toHaveCount(yes ? 1 : 0) }
    await page.goto('/journey/badges'); if (yes) await expect(page.getByText(name).first()).toBeVisible(); else await expect(page.getByText(name)).toHaveCount(0)
  }
  await seen(false); await hq.goto(`/badges/${slug}`); await expect(hq.getByText('This badge is a draft.')).toBeVisible()
  await hq.goto(`/admin/badges?q=${t}`); await row.getByRole('button', { name: 'Publish' }).click(); await expect(row.getByText('published', { exact: false }).first()).toBeVisible(); await expect(row.getByRole('button', { name: 'Move to draft' })).toBeVisible(); await seen(true)
  await row.getByRole('button', { name: 'Move to draft' }).click(); await expect(row.getByRole('button', { name: 'Publish' })).toBeVisible(); await seen(false)
  expect((await sys.from('earned_badges').select('id').eq('badge_id', id)).data).toHaveLength(1)
  await sys.from('badges').update({ related_slugs: [] }).eq('slug', 'pottery'); await sys.from('earned_badges').delete().eq('badge_id', id); await sys.from('badges').delete().eq('id', id)
})
