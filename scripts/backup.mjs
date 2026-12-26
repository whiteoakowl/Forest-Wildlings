// Saves the whole database, accounts and uploaded files into one encrypted folder on this computer.
// Needs Docker. Usage: npm run backup -- [folder]
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import pg from 'pg'
import { COUNTS, dbUrl, keyFrom, lock, store } from './vault.mjs'
const dir = join(process.argv[2] ?? 'backups', new Date().toISOString().slice(0, 19).replaceAll(':', '-'))
if (existsSync(dir)) throw new Error(`${dir} already exists`)
mkdirSync(join(dir, 'files'), { recursive: true, mode: 0o700 })
const salt = randomBytes(16), key = keyFrom(salt), save = (name, data) => writeFileSync(join(dir, name), lock(key, data), { mode: 0o600 })
writeFileSync(join(dir, 'salt'), salt)
const db = new pg.Client(dbUrl); await db.connect()
const counts = Object.fromEntries((await db.query(COUNTS)).rows.map(r => [r.t, r.n])), versions = (await db.query('select version from supabase_migrations.schema_migrations order by 1')).rows.map(r => r.version)
await db.end()
// Left out: files' own records (they are uploaded again), open sessions, one-use codes and short-lived counters.
const skip = ['storage.buckets', 'storage.objects', 'storage.s3_multipart_uploads', 'storage.s3_multipart_uploads_parts', 'auth.sessions', 'auth.refresh_tokens', 'auth.mfa_amr_claims', 'auth.mfa_challenges', 'auth.flow_state', 'auth.one_time_tokens', 'auth.audit_log_entries', 'private.slots', 'cron.job', 'cron.job_run_details']
const sql = await new Promise((done, fail) => { const p = spawn('npx', ['supabase', 'db', 'dump', '--db-url', dbUrl, '--data-only', ...skip.flatMap(t => ['-x', t])], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, DO_NOT_TRACK: '1' } }), out = []; p.stdout.on('data', b => out.push(b)); p.on('close', c => c ? fail(new Error('The database could not be read')) : done(Buffer.concat(out))) })
if (!sql.includes('RESET ALL')) throw new Error('The database copy is incomplete')
save('data.sql.enc', sql)
const files = []
async function walk(bucket, path) {
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await store.from(bucket).list(path, { limit: 1000, offset }); if (error) throw error
    for (const f of data) {
      const full = path ? `${path}/${f.name}` : f.name
      if (!f.id) { await walk(bucket, full); continue }
      const got = await store.from(bucket).download(full); if (got.error) throw got.error
      save(`files/${files.length}.enc`, Buffer.from(await got.data.arrayBuffer())); files.push({ bucket, path: full, type: f.metadata?.mimetype })
    }
    if (data.length < 1000) return
  }
}
const { data: buckets, error } = await store.listBuckets(); if (error) throw error
for (const b of buckets) await walk(b.name, '')
save('manifest.enc', Buffer.from(JSON.stringify({ made: new Date().toISOString(), versions, counts, files }))) // written last: its presence means the backup finished
console.log(`Saved ${dir}: ${counts['auth.users']} accounts, ${counts['public.children']} children, ${files.length} files.\nKeep a copy away from this computer, and the passphrase somewhere else. Without the passphrase it cannot be opened.`)
