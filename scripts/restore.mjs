// Puts a backup into a NEW, EMPTY Supabase project (after `supabase db push`). It refuses any project that already has accounts.
// Usage: npm run restore -- backups/2026-01-31T09-00-00
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import pg from 'pg'
import { COUNTS, dbUrl, keyFrom, store, unlock } from './vault.mjs'
const dir = process.argv[2]
if (!dir || !existsSync(join(dir, 'manifest.enc'))) { console.error('Name a finished backup folder.'); process.exit(1) }
const key = keyFrom(readFileSync(join(dir, 'salt'))), open = f => { try { return unlock(key, readFileSync(join(dir, f))) } catch { console.error(`${f} could not be opened: wrong passphrase, or the file is damaged.`); process.exit(1) } }
const m = JSON.parse(open('manifest.enc')), sql = open('data.sql.enc').toString()
const db = new pg.Client(dbUrl); await db.connect()
const stop = async t => { console.error(t); await db.end(); process.exit(1) }
if ((await db.query('select 1 from auth.users limit 1')).rowCount) await stop('This project already has accounts. Restore only into a new, empty project.')
const here = (await db.query('select version from supabase_migrations.schema_migrations order by 1')).rows.map(r => r.version)
if (here.join() !== m.versions.join()) await stop(`The project and the backup have different database versions. Check out the code from ${m.made} and push that first.`)
try {
  await db.query('begin'); await db.query('set local session_replication_role = replica') // so copied rows do not trigger notices or limits
  const { rows } = await db.query(`select format('%I.%I', schemaname, tablename) t from pg_tables where schemaname = 'public'`)
  await db.query(`truncate ${rows.map(r => r.t).join(', ')}`) // the starting curriculum, replaced by yours
  await db.query(sql); await db.query('commit')
} catch (e) { await db.query('rollback').catch(() => {}); await stop(`Nothing was changed. ${e.message}`) }
for (const [i, f] of m.files.entries()) { const { error } = await store.from(f.bucket).upload(f.path, open(`files/${i}.enc`), { contentType: f.type, upsert: true }); if (error) await stop(`File ${f.path}: ${error.message}`) }
const now = Object.fromEntries((await db.query(COUNTS)).rows.map(r => [r.t, r.n])), off = Object.keys(m.counts).filter(t => m.counts[t] !== now[t]); await db.end()
if (off.length) { console.error(`Restored, but these counts differ from when the backup began:\n${off.map(t => `- ${t}: ${m.counts[t]} then, ${now[t]} now`).join('\n')}\nA few extra rows are normal if the site was in use.`); process.exit(2) }
console.log(`Restored and checked: ${Object.keys(m.counts).length} tables match, ${m.files.length} files are back.`)
