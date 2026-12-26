// Shared by backup and restore: settings and encryption (AES-256-GCM, key from your passphrase).
import { createClient } from '@supabase/supabase-js'
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { existsSync } from 'node:fs'
if (existsSync('.env.local')) process.loadEnvFile('.env.local')
export const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret, SUPABASE_DB_URL: dbUrl, BACKUP_PASSPHRASE: pass } = process.env
if (!url || !secret || !dbUrl || (pass ?? '').length < 16) { console.error('Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_DB_URL (Supabase > Connect > Session pooler) and BACKUP_PASSPHRASE (at least 16 characters).'); process.exit(1) }
export const store = createClient(url, secret, { auth: { persistSession: false } }).storage
export const keyFrom = salt => scryptSync(pass, salt, 32, { N: 1 << 16, maxmem: 1 << 27 })
export function lock(key, data) { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key, iv), body = Buffer.concat([c.update(data), c.final()]); return Buffer.concat([iv, c.getAuthTag(), body]) }
export function unlock(key, b) { const d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]) }
export const COUNTS = `select n.nspname || '.' || c.relname as t, (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from %I.%I', n.nspname, c.relname), false, true, '')))[1]::text::int as n
  from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and (n.nspname = 'public' or (n.nspname = 'auth' and c.relname in ('users','identities','mfa_factors'))) order by 1`
