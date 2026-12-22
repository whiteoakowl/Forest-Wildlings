// Gives the first person headquarters access. They must register and confirm their email first.
// Usage: npm run make-admin -- person@example.org
import { createClient } from '@supabase/supabase-js'
import { existsSync } from 'node:fs'
if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const email = process.argv[2]?.toLowerCase(), { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env
if (!email || !url || !key) { console.error('Give an email, and set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY.'); process.exit(1) }
const s = createClient(url, key, { auth: { persistSession: false } })
let user
for (let page = 1; !user; page++) { const { data, error } = await s.auth.admin.listUsers({ page, perPage: 1000 }); if (error) throw error; user = data.users.find(u => u.email === email); if (data.users.length < 1000) break }
if (!user?.email_confirmed_at) { console.error('No confirmed account uses that email. Register on the website first.'); process.exit(1) }
const { error } = await s.from('role_assignments').insert({ user_id: user.id, role_key: 'org_admin' })
if (error && error.code !== '23505') throw error
console.log('Done. That account is now an organization administrator.')
