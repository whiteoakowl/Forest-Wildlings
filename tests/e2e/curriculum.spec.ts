import { expect, test } from '@playwright/test'
import { ok, person, run, sys } from './helpers'
test('headquarters edits, versions, restores and publishes curriculum', async ({ browser }) => {
  const hq = (await person(browser, 'editor', 'curriculum_editor')).page, reader = (await person(browser, 'reader')).page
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
