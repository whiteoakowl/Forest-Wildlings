import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { looksLikeSpam } from '../../src/lib/guard'
import { scrub } from '../../src/lib/report'
test('junk is recognised, ordinary messages are not', () => {
  for (const t of ['Best SEO service for your site', 'http://a.co http://b.co http://c.co', 'Win at our casino']) assert.ok(looksLikeSpam(t), t)
  for (const t of ['Do you have a group near the river? My blog is https://a.co', 'My specialist says she needs shade']) assert.ok(!looksLikeSpam(t), t)
})
test('error records hold nothing personal', () => {
  const t = scrub('user mum@example.org child 3f2b8c1e-1111-4222-8333-abcdefabcdef key sb_secret_abc123 phone 5550102000 name="Ada Lovelace of the long named family"')
  for (const x of ['mum@', '3f2b8c1e', 'sb_secret', '5550102000', 'Lovelace']) assert.ok(!t.includes(x), t)
})
test('a production build stops when a setting is missing or a secret is exposed', () => {
  const good = { NEXT_PUBLIC_SITE_URL: 'https://a.org', NEXT_PUBLIC_SUPABASE_URL: 'https://b.co', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'p', SUPABASE_SECRET_KEY: 'k' }
  const go = (x: Record<string, string>) => spawnSync(process.execPath, ['scripts/check-env.mjs'], { env: { PATH: process.env.PATH, CONTEXT: 'production', ...good, ...x } as unknown as NodeJS.ProcessEnv }).status
  assert.equal(go({}), 0); assert.equal(go({ SUPABASE_SECRET_KEY: '' }), 1); assert.equal(go({ NEXT_PUBLIC_X: 'sb_secret_1' }), 1); assert.equal(go({ NEXT_PUBLIC_SITE_URL: 'http://a.org' }), 1); assert.equal(go({ STRIPE_SECRET_KEY: 'sk_test_1' }), 1)
})
