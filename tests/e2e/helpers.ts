import { expect, type Browser, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../../src/lib/database.types'
process.loadEnvFile('.env.local')
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error('These tests write data. They only run against a local Supabase.')
export const sys = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } })
export const run = Date.now().toString(36), PASS = 'mossy lantern river 42'
export const mail = (who: string) => `${who}-${run}@example.test`
/** The newest message Supabase's local mailbox caught for an address. */
export async function link(to: string) {
  let body = ''
  await expect.poll(async () => {
    const r = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json()
    if (!r.messages?.length) return false
    body = (await (await fetch(`http://127.0.0.1:54324/api/v1/message/${r.messages[0].ID}`)).json()).HTML; return true
  }, { timeout: 15_000 }).toBe(true)
  return body.match(/href="([^"]+)"/)![1].replaceAll('&amp;', '&')
}
export async function login(p: Page, id: string, pass = PASS) {
  await p.goto('/login'); await p.getByLabel('Email or child username').fill(id); await p.getByLabel('Password').fill(pass); await p.getByRole('button', { name: 'Log in' }).click(); await p.waitForURL(u => u.pathname !== '/login')
}
/** A confirmed account made directly, for people whose registration is not what is being tested. */
export async function person(b: Browser, who: string, role?: string) {
  const { data, error } = await sys.auth.admin.createUser({ email: mail(who), password: PASS, email_confirm: true, user_metadata: { full_name: `${who[0].toUpperCase()}${who.slice(1)} Tester` } })
  if (error) throw error
  if (role) await sys.from('role_assignments').insert({ user_id: data.user.id, role_key: role })
  const page = await (await b.newContext()).newPage(); await login(page, mail(who)); return { page, id: data.user.id }
}
export const ok = (p: Page, t: string | RegExp) => expect(p.getByRole('status').filter({ hasText: t }).first()).toBeVisible({ timeout: 8_000 })
export const card = (p: Page, title: string | RegExp) => p.locator('section.card').filter({ has: p.getByRole('heading', { name: title }) }).first()
export const later = (days: number, h = 10) => { const d = new Date(Date.now() + days * 864e5); return `${d.toLocaleDateString('sv')}T${String(h).padStart(2, '0')}:00` }
/** A family, a senior child with a sign-in, and a group, for checks that do not test how those are made. */
export async function world() {
  const u = (n: string, kind = {}) => sys.auth.admin.createUser({ email: `${n}-${run}@${'kind' in kind ? 'child.forestwildlings.invalid' : 'example.test'}`, password: PASS, email_confirm: true, app_metadata: kind, user_metadata: { full_name: n } }).then(r => { if (r.error) throw r.error; return r.data.user.id })
  const id = Math.random().toString(36).slice(2, 7), parent = await u(`p${id}`), child = await u(`c${id}`, { kind: 'child' })
  const g = (await sys.from('groups').insert({ slug: `w-${id}`, name: `World ${id}`, city: 'A', state: 'NC', description: 'd', level_ids: [1, 3, 7], meeting_schedule: 'Sat', latitude: 35.6, longitude: -82.5 }).select('id').single()).data!.id
  const f = (await sys.from('families').insert({ name: `Fam ${id}` }).select('id').single()).data!.id; await sys.from('guardians').insert({ family_id: f, user_id: parent, is_primary: true })
  const c = (await sys.from('children').insert({ family_id: f, first_name: 'Kit', birth_date: '2008-02-02', level_id: 7, auth_user_id: child, username: `c${id}-${run}` }).select('id').single()).data!.id
  await sys.from('consent_records').insert(['data_collection', 'child_account', 'group_messaging'].map(kind => ({ child_id: c, kind, granted_by: parent, policy_version: 't' }))); await sys.from('group_memberships').insert({ group_id: g, child_id: c, status: 'active' })
  return { g, c, parent: `p${id}-${run}@example.test`, child: `c${id}-${run}` }
}
