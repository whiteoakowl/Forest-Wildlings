import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test, mock } from 'node:test'
import { human, looksLikeSpam } from '../../src/lib/guard'
import { scrub } from '../../src/lib/report'
const form = (t?: string) => { const f = new FormData(); if (t) f.set('cf-turnstile-response', t); return f }
test('spam check: only a pass confirmed by Cloudflare gets through', async () => {
  delete process.env.TURNSTILE_SECRET_KEY; assert.equal(await human(form()), true)
  process.env.TURNSTILE_SECRET_KEY = 's'; assert.equal(await human(form()), false)
  const f = mock.method(globalThis, 'fetch', async () => Response.json({ success: true })); assert.equal(await human(form('good')), true)
  const body = String((f.mock.calls[0].arguments as unknown as [string, RequestInit])[1].body); assert.equal(body, 'secret=s&response=good')
  f.mock.mockImplementation(async () => Response.json({ success: false })); assert.equal(await human(form('bad')), false)
  f.mock.mockImplementation(async (u: unknown) => { if (String(u).includes('cloudflare')) throw new Error('down'); return Response.json(null) }); assert.equal(await human(form('x')), false)
  mock.restoreAll()
})
test('junk is recognised, ordinary messages are not', () => {
  for (const t of ['Best SEO service for your site', 'http://a.co http://b.co http://c.co', 'Win at our casino']) assert.ok(looksLikeSpam(t), t)
  for (const t of ['Do you have a group near the river? My blog is https://a.co', 'My specialist says she needs shade']) assert.ok(!looksLikeSpam(t), t)
})
test('error records hold nothing personal', () => {
  const t = scrub('user mum@example.org child 3f2b8c1e-1111-4222-8333-abcdefabcdef key sb_secret_abc123 phone 5550102000 name="Ada Lovelace of the long named family"')
  for (const x of ['mum@', '3f2b8c1e', 'sb_secret', '5550102000', 'Lovelace']) assert.ok(!t.includes(x), t)
})
test('a production build stops when a setting is missing or a secret is exposed', () => {
  const good = { NEXT_PUBLIC_SITE_URL: 'https://a.org', NEXT_PUBLIC_SUPABASE_URL: 'https://b.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'p', SUPABASE_SECRET_KEY: 'k', TURNSTILE_SITE_KEY: 'a', TURNSTILE_SECRET_KEY: 'b' }
  const go = (x: Record<string, string>) => spawnSync(process.execPath, ['scripts/check-env.mjs'], { env: { PATH: process.env.PATH, CONTEXT: 'production', ...good, ...x } as unknown as NodeJS.ProcessEnv }).status
  assert.equal(go({}), 0); assert.equal(go({ TURNSTILE_SECRET_KEY: '' }), 1); assert.equal(go({ NEXT_PUBLIC_X: 'sb_secret_1' }), 1); assert.equal(go({ NEXT_PUBLIC_SITE_URL: 'http://a.org' }), 1); assert.equal(go({ STRIPE_SECRET_KEY: 'sk_test_1' }), 1); assert.equal(go({ TURNSTILE_SITE_KEY: '1x00000000000000000000AA' }), 1)
})
