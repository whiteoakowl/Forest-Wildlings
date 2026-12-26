// For someone who lost their authenticator. Confirm by phone or in person that it is really them first.
// Usage: npm run reset-two-step -- person@example.org
import { createClient } from '@supabase/supabase-js'
import { existsSync } from 'node:fs'
if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const email = process.argv[2]?.toLowerCase(), { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env
if (!email || !url || !key) { console.error('Give an email, and set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY.'); process.exit(1) }
const s = createClient(url, key, { auth: { persistSession: false } })
let user
for (let page = 1; !user; page++) { const { data, error } = await s.auth.admin.listUsers({ page, perPage: 1000 }); if (error) throw error; user = data.users.find(u => u.email === email); if (data.users.length < 1000) break }
if (!user) { console.error('No account uses that email.'); process.exit(1) }
const { data, error } = await s.auth.admin.mfa.listFactors({ userId: user.id })
if (error) throw error
for (const f of data.factors) { const r = await s.auth.admin.mfa.deleteFactor({ id: f.id, userId: user.id }); if (r.error) throw r.error }
console.log(`Done. ${data.factors.length} removed. They will set it up again at the next log in.`)
