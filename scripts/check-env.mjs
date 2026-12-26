// Runs before a production build on Netlify. Stops a release that would be broken or unsafe.
const e = process.env, bad = []
if (e.CONTEXT !== 'production' && !process.argv.includes('--force')) { console.log('Not a production build: settings not checked.'); process.exit(0) }
for (const k of ['NEXT_PUBLIC_SITE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY']) if (!e[k]) bad.push(`${k} is missing.`)
for (const k of ['NEXT_PUBLIC_SITE_URL', 'NEXT_PUBLIC_SUPABASE_URL']) if (e[k] && !/^https:\/\/[^/]+$/.test(e[k])) bad.push(`${k} must begin with https:// and have no slash at the end.`)
for (const [k, v] of Object.entries(e)) if (k.startsWith('NEXT_PUBLIC_') && (/^(sb_secret_|sk_|rk_|whsec_)/.test(v) || (v && v === e.SUPABASE_SECRET_KEY))) bad.push(`${k} holds a secret, and would be visible to everyone. Change that key now.`)
if (/^[123]x0{10}/.test(e.TURNSTILE_SITE_KEY ?? '') || /^[123]x0{10}/.test(e.TURNSTILE_SECRET_KEY ?? '')) bad.push('The Turnstile keys are Cloudflare’s test keys, which let every bot through.')
if (!!e.STRIPE_SECRET_KEY !== !!e.STRIPE_WEBHOOK_SECRET) bad.push('Set both STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET, or neither.')
if (bad.length) { console.error(`This release was stopped:\n- ${bad.join('\n- ')}`); process.exit(1) }
console.log('Settings look right.')
