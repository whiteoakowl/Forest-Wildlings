// Runs against the local Supabase database. Everything happens in one transaction that is rolled back.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID as uuid } from 'node:crypto'
import pg from 'pg'

const db = new pg.Client(process.env.TEST_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres')
const U = Object.fromEntries(['admin', 'leader', 'leader2', 'regional', 'mum', 'dad2', 'stranger', 'kid', 'rev1', 'rev2'].map(k => [k, uuid()]))
let G1, G2, F1, F2, C1, C2, EV, badge, reqs, region

let weak = false // true: signed in with a password only
const sys = async (q, p) => { await db.query('reset role'); return (await db.query(q, p)).rows }
async function as(who, q, p) {
  await db.query('savepoint s')
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)`, [JSON.stringify({ aal: weak ? 'aal1' : 'aal2', sub: U[who], role: who ? 'authenticated' : 'anon' }), U[who] ?? ''])
    await db.query(`set local role ${who ? 'authenticated' : 'anon'}`)
    const r = await db.query(q, p)
    await db.query('reset role'); await db.query('release savepoint s')
    return r.rows.length || r.command === 'SELECT' ? r.rows : { n: r.rowCount }
  } catch (e) { await db.query('rollback to savepoint s'); await db.query('reset role'); throw e }
}
const denied = (who, q, p, re = /./) => assert.rejects(as(who, q, p), re)
const none = async (who, q, p) => { const r = await as(who, q, p); assert.equal(r.n ?? r.length, 0) }
const val = async (who, q, p) => Object.values((await as(who, q, p))[0])[0]

before(async () => {
  await db.connect(); await db.query('begin')
  for (const [k, id] of Object.entries(U))
    await sys(`insert into auth.users (id, email, aud, role, raw_app_meta_data, raw_user_meta_data) values ($1,$2,'authenticated','authenticated',$3,$4)`,
      [id, `${k}@test.invalid`, k === 'kid' ? { kind: 'child' } : {}, { full_name: k }])
  region = (await sys(`insert into regions (name) values ('T-North') returning id`))[0].id
  await sys(`insert into role_assignments (user_id, role_key, region_id) values ($1,'org_admin',null),($2,'award_reviewer',null),($3,'award_reviewer',null),($4,'regional_admin',$5)`, [U.admin, U.rev1, U.rev2, U.regional, region])
  await sys(`insert into levels (id,slug,name,grades,min_age,max_age,color,motif,tagline,description) select i,'t'||i,'T'||i,'','2','18','','','','' from generate_series(1,7) i on conflict do nothing`)
  for (const [l, n] of [['leader', 'Tgroup One'], ['leader2', 'Tgroup Two']]) {
    await as(l, `insert into group_applications (applicant_id,group_name,city,state,description,expected_members,level_ids,meeting_schedule,contact_email,contact_phone,agreed_standards,agreed_safeguarding) values ($1,$2,'A','B','d',2,'{1,2,3}','Sat','a@b.c','1',true,true)`, [U[l], n])
  }
  const apps = await sys(`select id, applicant_id from group_applications where applicant_id = any($1)`, [[U.leader, U.leader2]])
  const app = l => apps.find(a => a.applicant_id === U[l]).id
  await denied('leader', `select review_group_application($1,true,'',true,null,'managed')`, [app('leader')], /Not allowed/)
  await denied('admin', `select review_group_application($1,true,'',false,null,'managed')`, [app('leader')], /screening/)
  G1 = await val('admin', `select review_group_application($1,true,'',true,$2,'managed')`, [app('leader'), region])
  G2 = await val('admin', `select review_group_application($1,true,'',true,null,'independent')`, [app('leader2')])
  F1 = await val('mum', `select create_family('Mum fam')`); F2 = await val('dad2', `select create_family('Dad fam')`)
  C1 = await val('mum', `select add_child($1,'Ada','M','2018-01-01','2',3::smallint,'v1')`, [F1])
  C2 = await val('dad2', `select add_child($1,'Bo','D','2018-01-01','2',3::smallint,'v1')`, [F2])
  await sys(`update children set auth_user_id=$1 where id=$2`, [U.kid, C1])
  await as('mum', `select set_consent($1,'child_account',true,'v1')`, [C1])
  await sys(`insert into pillars values ('t','t','t',99)`); await sys(`insert into badge_categories values (99,'t','t','t','#000')`)
  badge = (await sys(`insert into badges (slug,name,description,category_id,pillar_key,level_ids,min_age,max_age,motif,status) values ('t-b','T Badge','d',99,'t','{3}',5,9,'leaf','published') returning id`))[0].id
  reqs = (await sys(`insert into badge_requirements (badge_id,stage,position,body) values ($1,'discover',1,'one'),($1,'discover',2,'two') returning id`, [badge])).map(r => r.id)
})
after(async () => { await db.query('rollback'); await db.end() })

test('every public table has RLS enabled', async () => {
  assert.deepEqual(await sys(`select relname from pg_class where relnamespace='public'::regnamespace and relkind='r' and not relrowsecurity`), [])
})
test('anonymous visitors see no personal tables', async () => {
  for (const t of ['children', 'profiles', 'families', 'guardians', 'group_memberships', 'photos', 'messages', 'orders', 'earned_badges', 'groups', 'group_invitations', 'audit_logs']) await denied(null, `select * from ${t}`, [], /permission denied/)
  const cols = Object.keys((await as(null, `select * from group_directory where id=$1`, [G1]))[0])
  assert.ok(!cols.includes('meeting_place'))
})
test('families are isolated from each other', async () => {
  assert.equal((await as('mum', 'select id from children')).length, 1)
  await none('dad2', 'select * from children where id=$1', [C1])
  await none('dad2', `update children set first_name='X' where id=$1`, [C1])
  await denied('dad2', `select add_child($1,'X','X','2018-01-01','2',3::smallint,'v')`, [F1], /Not your family/)
  await denied('stranger', `insert into guardians values ($1,$2,'x',true,now())`, [F1, U.stranger], /permission denied/)
})
test('no one can grant themselves access', async () => {
  await denied('mum', `insert into role_assignments (user_id,role_key) values ($1,'org_admin')`, [U.mum], /row-level/)
  await denied('admin', `insert into role_assignments (user_id,role_key) values ($1,'shop_manager')`, [U.admin], /row-level/)
  await denied('mum', `update profiles set kind='child' where id=$1`, [U.mum], /permission denied/)
  await denied('mum', `insert into group_leaders (group_id,user_id,status) values ($1,$2,'approved')`, [G1, U.mum], /permission denied/)
  await denied('mum', `update children set level_id=7 where id=$1`, [C1], /permission denied/)
  await denied('kid', `select create_family('x')`, [], /adult/)
})
test('membership: leaders see only their own group', async () => {
  await none('leader', 'select * from children where id=$1', [C1])
  assert.equal(await val('mum', 'select request_membership($1,$2)', [C1, G1]), 'requested')
  await denied('mum', 'select request_membership($1,$2)', [C1, G2], /already/)
  const m = await val('leader', 'select id from group_memberships where child_id=$1', [C1])
  await denied('leader2', `select review_membership($1,'active')`, [m], /Not allowed/)
  await denied('mum', `select review_membership($1,'active')`, [m], /Not allowed/)
  await as('leader', `select review_membership($1,'active')`, [m])
  assert.equal((await as('leader', 'select * from children')).length, 1)
  await none('leader2', 'select * from children where id=$1', [C1])
  assert.equal((await as('regional', 'select * from children')).length, 1)
  const t = await val('leader', `insert into group_invitations (group_id,created_by) values ($1,$2) returning token`, [G1, U.leader])
  assert.equal(await val('dad2', 'select request_membership($1,null,$2)', [C2, t]), 'active')
  await sys(`update groups set capacity=2 where id=$1`, [G1])
})
test('health notes need guardian sharing and an authorised leader', async () => {
  await as('mum', `insert into child_health (child_id,allergies) values ($1,'nuts')`, [C1])
  await none('leader', 'select * from child_health'); await none('admin', 'select * from child_health')
  await as('mum', 'update child_health set share_with_leaders=true where child_id=$1', [C1])
  assert.equal((await as('leader', 'select * from child_health')).length, 1)
  await none('leader2', 'select * from child_health'); await none('kid', 'select * from child_health')
  assert.ok(!JSON.stringify(await sys(`select * from audit_logs where table_name='child_health'`)).includes('nuts'))
})
test('badges: assign, complete, approve, then permanent', async () => {
  await denied('mum', `select assign_badge($1,$2,'discover')`, [C1, badge], /leader/)
  const a = await val('leader', `select assign_badge($1,$2,'discover')`, [C1, badge])
  await denied('leader', 'select approve_badge($1)', [a], /Every requirement/)
  await denied('kid', 'select record_requirement($1,$2,true)', [a, reqs[0]], /leader/)
  for (const r of reqs) await as('leader', 'select record_requirement($1,$2,true)', [a, r])
  await denied('leader2', 'select approve_badge($1)', [a], /leader/)
  await as('leader', 'select approve_badge($1)', [a])
  assert.deepEqual(await val('kid', 'select requirements_snapshot from earned_badges'), ['one', 'two'])
  await denied('leader', 'delete from earned_badges', [], /permission denied/)
  await denied('leader', `update badge_requirements set body='easy' where id=$1 returning id`, [reqs[0]], /./).catch(async () => none('leader', `update badge_requirements set body='easy' where id=$1`, [reqs[0]]))
  assert.equal((await sys('select body from badge_requirements where id=$1', [reqs[0]]))[0].body, 'one')
})
test('events: capacity, waitlist and promotion', async () => {
  EV = await val('leader', `insert into events (group_id,title,kind,starts_at,ends_at,location,capacity) values ($1,'Hike day','hike',now()+interval '3 days',now()+interval '4 days','Wood',1) returning id`, [G1])
  await denied('leader2', `insert into events (group_id,title,kind,starts_at,ends_at,location) values ($1,'Hike day','hike',now(),now()+interval '1 day','x')`, [G1], /row-level/)
  await denied('mum', 'select register_for_event($1,$2,false)', [EV, C1], /permission/)
  await denied('mum', 'select register_for_event($1,$2,true)', [EV, C2], /guardian/)
  assert.equal(await val('mum', 'select register_for_event($1,$2,true)', [EV, C1]), 'registered')
  assert.equal(await val('dad2', 'select register_for_event($1,$2,true)', [EV, C2]), 'waitlisted')
  await as('mum', 'select cancel_registration($1,$2)', [EV, C1])
  assert.equal(await val('dad2', 'select status from event_registrations where child_id=$1', [C2]), 'registered')
  await as('leader', `select record_attendance($1,$2,'present')`, [EV, C2])
  await denied('leader', `select record_attendance($1,$2,'present')`, [EV, C1], /not registered/)
  await none('stranger', 'select * from events where id=$1', [EV])
})
test('photos are hidden until every tagged child has consent', async () => {
  const al = await val('leader', `insert into photo_albums (group_id,title) values ($1,'A') returning id`, [G1])
  const p = await val('leader', `insert into photos (album_id,path) values ($1,$2) returning id`, [al, `${G1}/x.jpg`])
  await none('mum', 'select * from photos')
  await denied('leader', 'insert into photo_children values ($1,$2)', [p, C1], /row-level/)
  await as('mum', `select set_consent($1,'group_photos',true,'v1')`, [C1])
  await as('leader', 'insert into photo_children values ($1,$2)', [p, C1])
  assert.equal((await as('dad2', 'select * from photos')).length, 1)
  await as('mum', `select set_consent($1,'group_photos',false,'v1')`, [C1])
  await none('dad2', 'select * from photos'); await none('stranger', 'select * from photos')
})
test('messaging: supervised, pre-moderated, never one to one', async () => {
  const [ch] = await as('leader', `select id from communication_channels where audience='supervised_youth'`)
  await denied('kid', 'insert into messages (channel_id,body) values ($1,$2)', [ch.id, 'hi'], /row-level/)
  await as('mum', `select set_consent($1,'group_messaging',true,'v1')`, [C1])
  await as('kid', 'insert into messages (channel_id,body) values ($1,$2)', [ch.id, 'hi'])
  await none('dad2', 'select * from messages')
  assert.equal((await as('mum', 'select * from messages')).length, 1)
  const [m] = await as('leader', 'select id,status,author_name from messages'); assert.equal(m.status, 'pending'); assert.equal(m.author_name, 'Ada')
  await denied('mum', `select moderate_message($1,'visible')`, [m.id], /Not allowed/)
  await as('leader', `select moderate_message($1,'visible')`, [m.id])
  assert.equal((await as('dad2', 'select * from messages')).length, 1)
  await none('kid', `select * from communication_channels where audience='adults'`)
  await none('leader2', 'select * from messages')
})
test('service hours need an independent leader', async () => {
  const add = (who, f, c) => val(who, `insert into service_submissions (family_id,child_id,volunteer_name,group_id,project_name,category,served_on,hours) values ($1,$2,'n',$3,'p','trail',current_date,12) returning id`, [f, c, G1])
  await denied('mum', `insert into service_submissions (family_id,child_id,volunteer_name,group_id,project_name,category,served_on,hours,status) values ($1,$2,'n',$3,'p','trail',current_date,2,'approved')`, [F1, C1, G1], /permission denied/)
  const s = await add('mum', F1, C1)
  await denied('mum', `select review_service($1,true,'')`, [s], /Not allowed/)
  await as('leader', `select review_service($1,true,'')`, [s])
  assert.equal(await val('mum', `select title from certificates where kind='service'`), '10 hours of service')
})
test('shop: patches only for own earned badges, prices from the database', async () => {
  const pr = (await sys(`insert into products (slug,name,category_id,badge_id,status) values ('t-p','T Patch',2,$1,'active') returning id`, [badge]))[0].id
  const v = (await sys(`insert into product_variants (product_id,sku,price_cents,stock) values ($1,'t-sku',500,1) returning id`, [pr]))[0].id
  const e = await val('mum', 'select id from earned_badges')
  await denied('dad2', 'insert into cart_items (variant_id,quantity) values ($1,1)', [v], /earned/)
  await denied('dad2', 'insert into cart_items (variant_id,earned_badge_id,quantity) values ($1,$2,1)', [v, e], /earned/)
  await denied('kid', 'insert into cart_items (variant_id,earned_badge_id,quantity) values ($1,$2,1)', [v, e])
  await as('mum', 'insert into cart_items (variant_id,earned_badge_id,quantity) values ($1,$2,1)', [v, e])
  const o = await val('mum', 'select create_order()')
  assert.equal(await val('mum', 'select total_cents from orders'), 500)
  await denied('mum', `update orders set status='paid'`, [], /permission denied/)
  await denied('mum', `select release_order($1,'cancelled')`, [o], /Not allowed/)
  await none('dad2', 'select * from orders')
  await as('admin', `select release_order($1,'cancelled')`, [o])
  assert.equal((await sys('select stock from product_variants where id=$1', [v]))[0].stock, 1)
  assert.equal(await val('mum', 'select patch_status from earned_badges'), 'eligible')
})
test('Forest Master needs verified evidence and two reviewers', async () => {
  await denied('mum', 'select start_award($1)', [C1], /Senior/)
  await denied('mum', `select set_child_level($1,7::smallint,'because I say so')`, [C1], /leader/)
  await as('leader', `select set_child_level($1,7::smallint,'Demonstrated all level expectations')`, [C1])
  await sys(`insert into award_requirements values (90,'t','t','t') on conflict do nothing`)
  const a = await val('kid', 'select start_award($1)', [C1])
  const t = 'A long enough statement of evidence for the panel to read.'
  await denied('kid', `select submit_award($1,'Cap','${t}')`, [a], /verify/)
  for (const r of await as('kid', 'select requirement_id from award_evidence')) {
    await as('kid', 'select save_award_evidence($1,$2,$3)', [a, r.requirement_id, t])
    await denied('mum', 'select verify_award_evidence($1,$2)', [a, r.requirement_id], /leader/)
    await as('leader', 'select verify_award_evidence($1,$2)', [a, r.requirement_id])
  }
  await as('kid', `select submit_award($1,'Cap','${t}')`, [a])
  await as('rev1', 'select schedule_award($1,now())', [a])
  await denied('leader', `select review_award($1,'award','x')`, [a], /Not allowed/)
  assert.equal(await val('rev1', `select review_award($1,'award','x')`, [a]), 'presentation')
  assert.equal(await val('rev1', `select review_award($1,'award','x')`, [a]), 'presentation')
  assert.equal(await val('rev2', `select review_award($1,'award','x')`, [a]), 'awarded')
})
test('history survives leaving a group; the old leader loses access', async () => {
  const m = await val('mum', `select id from group_memberships where status='active'`)
  await as('mum', `select review_membership($1,'ended')`, [m])
  assert.equal((await as('mum', 'select * from earned_badges')).length, 1)
  await none('leader', 'select * from children where id=$1', [C1]); await none('leader', 'select * from journal_entries')
})
test('official edits are versioned', async () => {
  await as('admin', `update badges set description='new' where id=$1`, [badge])
  assert.equal((await as('admin', `select * from content_versions where row_id=$1`, [badge])).length, 2)
  await none('mum', 'select * from content_versions')
})
// Tables anyone signed in may read. A new table with personal data must not need adding here.
const OPEN = ['levels', 'pillars', 'badge_categories', 'badges', 'badge_requirements', 'traditions', 'award_requirements', 'product_categories', 'organization_settings', 'research_sources', 'products', 'product_variants', 'membership_plans', 'guidebooks', 'guidebook_sections', 'curriculum_activities', 'permissions', 'roles', 'role_permissions', 'regions']
test('isolation: a stranger reads and changes nothing personal in any table', async () => {
  const tables = (await sys(`select tablename t from pg_tables where schemaname='public'`)).map(r => r.t).filter(t => !OPEN.includes(t))
  assert.ok(tables.length > 35)
  for (const t of tables) for (const who of ['stranger', null]) {
    let seen = []; try { seen = await as(who, `select * from ${t}`) } catch (e) { assert.match(e.message, /permission denied/) }
    const others = (Array.isArray(seen) ? seen : []).filter(r => ![r.id, r.user_id].includes(U.stranger) && !(['events', 'posts'].includes(t) && !r.group_id))
    assert.deepEqual(others, [], `${who ?? 'a visitor'} can read ${t}`)
  }
  for (const t of [...tables, ...OPEN]) { let n = 0; try { const r = await as('stranger', `delete from ${t}`); n = r.n ?? r.length } catch {} assert.equal(n, 0, `stranger can delete from ${t}`) }
})
test('staff: a password alone gives no headquarters powers', async () => {
  assert.ok((await as('admin', 'select * from children')).length > 0)
  weak = true
  try {
    for (const t of ['children', 'families', 'contact_messages', 'audit_logs', 'orders', 'error_events']) await none('admin', `select * from ${t}`)
    await denied('admin', `insert into role_assignments (user_id, role_key) values ($1,'org_admin')`, [U.stranger])
    await denied('admin', `select set_group_admin($1,'closed',null)`, [G2])
    await none('regional', 'select * from groups where id = $1', [G1])
    // A leader who chose two-step sign-in needs it too; one who has not is unaffected.
    assert.equal((await as('leader2', 'select * from groups where id=$1', [G2])).length, 1); assert.equal(await val('leader2', 'select private.manages_group($1)', [G2]), true)
    await sys(`insert into auth.mfa_factors (id, user_id, status, factor_type, created_at, updated_at) values (gen_random_uuid(), $1, 'verified', 'totp', now(), now())`, [U.leader2])
    assert.equal(await val('leader2', 'select private.manages_group($1)', [G2]), false)
  } finally { weak = false }
  assert.equal(await val('leader2', 'select private.manages_group($1)', [G2]), true)
})
test('abuse: contact form is closed to direct calls, and repeats are capped', async () => {
  for (const who of [null, 'stranger']) await denied(who, `insert into contact_messages (name,email,topic,body) values ('a','a@b.co','x','spam spam spam')`, [], /permission denied/)
  for (const who of [null, 'stranger', 'admin']) for (const f of [`take_slot('k',1,60)`, `notify_staff('shop.manage','x','/')`, `record_error('f','s','m','/')`]) await denied(who, `select ${f}`, [], /permission denied/)
  assert.deepEqual([await sys(`select take_slot('k',2,60) t`), await sys(`select take_slot('k',2,60) t`), await sys(`select take_slot('k',2,60) t`)].map(r => r[0].t), [true, true, false])
  const report = `insert into moderation_reports (reason) values ('test report')`
  let n = 0; try { for (; n < 40; n++) await as('stranger', report) } catch (e) { assert.match(e.message, /many reports/) }
  assert.equal(n, 20)
  const f = (await as('stranger', `select create_family('Bot family') id`))[0].id
  let kids = 0; try { for (; kids < 40; kids++) await as('stranger', `select add_child($1,'Kid','','2018-01-01','',3::smallint,'v1')`, [f]) } catch (e) { assert.match(e.message, /headquarters/) }
  assert.equal(kids, 15)
})
test('nightly tidy removes unconfirmed sign-ups and frees held stock, and nothing else', async () => {
  const bot = uuid(), fresh = uuid(), real = uuid(), before = (await sys('select count(*)::int n from auth.users'))[0].n
  for (const [id, age, ok] of [[bot, '8 days', null], [fresh, '1 day', null], [real, '90 days', new Date()]]) await sys(`insert into auth.users (id,email,aud,role,created_at,email_confirmed_at) values ($1,$2,'authenticated','authenticated',now()-$3::interval,$4)`, [id, `${id}@test.invalid`, age, ok])
  await sys(`update auth.users set email_confirmed_at = now() where id = any($1)`, [Object.values(U)])
  const v = (await sys(`select id, stock from product_variants where sku='t-sku'`))[0], o = (await sys(`insert into orders (user_id,status,subtotal_cents,total_cents,created_at) values ($1,'pending',500,500,now()-interval '2 days') returning id`, [U.mum]))[0].id
  await sys(`insert into order_items (order_id,variant_id,description,quantity,unit_cents) values ($1,$2,'x',1,500)`, [o, v.id])
  await sys('select private.tidy()'); await sys(`select set_config('request.jwt.claims','',true)`)
  const left = (await sys('select id from auth.users')).map(r => r.id); assert.ok(!left.includes(bot) && left.includes(fresh) && left.includes(real)); assert.equal(left.length, before + 2)
  assert.equal((await sys('select status from orders where id=$1', [o]))[0].status, 'cancelled'); assert.equal((await sys('select stock from product_variants where id=$1', [v.id]))[0].stock, v.stock + 1)
  assert.equal((await sys(`select count(*)::int n from cron.job where jobname='tidy'`))[0].n, 1)
})
test('errors: staff are told once, and again only if a fixed problem returns', async () => {
  const told = async () => (await sys(`select count(*)::int n from notifications where user_id=$1 and href='/admin/health'`, [U.admin]))[0].n, go = () => sys(`select record_error('t-fp','test','boom','/x')`)
  await go(); await go(); assert.equal(await told(), 1); await as('admin', `update error_events set resolved_at=now() where fingerprint='t-fp'`); await go(); assert.equal(await told(), 2)
  assert.deepEqual((await sys(`select times, resolved_at from error_events where fingerprint='t-fp'`))[0], { times: 3, resolved_at: null }); await none('leader', 'select * from error_events')
})
