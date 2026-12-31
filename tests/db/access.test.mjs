// Runs against the local Supabase database. Everything happens in one transaction that is rolled back.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID as uuid } from 'node:crypto'
import pg from 'pg'

const db = new pg.Client(process.env.TEST_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres')
const U = Object.fromEntries(['admin', 'leader', 'leader2', 'regional', 'mum', 'dad2', 'stranger', 'kid', 'rev1', 'rev2'].map(k => [k, uuid()]))
let G1, G2, F1, F2, C1, C2, EV, badge, reqs, region

let live = {} // people with a live sign-in, which stored pictures ask for
let weak = false // true: signed in with a password only
const sys = async (q, p) => { await db.query('reset role'); return (await db.query(q, p)).rows }
async function as(who, q, p) {
  await db.query('savepoint s')
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)`, [JSON.stringify({ aal: weak ? 'aal1' : 'aal2', sub: U[who], session_id: live[who], role: who ? 'authenticated' : 'anon' }), U[who] ?? ''])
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
  reqs = (await sys(`insert into badge_requirements (badge_id,position,body) values ($1,1,'one'),($1,2,'two') returning id`, [badge])).map(r => r.id)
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
  await denied('mum', `select assign_badge($1,$2)`, [C1, badge], /leader/)
  const a = await val('leader', `select assign_badge($1,$2)`, [C1, badge])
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
test('badge booklets: each level does its own work, and only members read it', async () => {
  const ed = await holder('curriculum_editor'), add = (level, body, kind = 'activity') => sys(`insert into badge_requirements (badge_id,position,body,kind,level_id) values ($1,1,$2,$3,$4) returning id`, [bk, body, kind, level]).then(r => r[0].id)
  const lvl = (await sys('select level_id from children where id=$1', [C1]))[0].level_id, other = lvl === 2 ? 3 : 2
  const bk = (await sys(`insert into badges (slug,name,description,category_id,pillar_key,level_ids,min_age,max_age,motif,status) select 't-booklet','T booklet','d',category_id,pillar_key,array[$1::int]::smallint[],1,99,'leaf','published' from badges limit 1 returning id`, [other]))[0].id
  const shared = await add(null, 'Shared', 'requirement'), mine = await add(lvl, 'Mine'), theirs = await add(other, 'Theirs')
  assert.deepEqual((await as(null, 'select body from badge_requirements where badge_id=$1', [bk])).map(r => r.body), ['Shared']); assert.equal((await as('mum', 'select id from badge_requirements where badge_id=$1', [bk])).length, 3)
  await denied('leader', `select assign_badge($1,$2)`, [C1, bk], /not open to this child/)
  for (const w of ['mum', 'kid', 'leader']) { assert.equal(await affected(w, 'update badges set level_ids=$2 where id=$1', [bk, [lvl]]), 0); await denied(w, `insert into badge_requirements (badge_id,position,body) values ($1,9,'x')`, [bk]) }
  await denied(ed, `update badges set level_ids='{}' where id=$1`, [bk], /at least one level/); await denied(ed, `insert into badge_requirements (badge_id,position,body,kind) values ($1,9,'x','document')`, [bk], /document_has_file/)
  assert.equal(await affected(ed, 'update badges set level_ids=$2 where id=$1', [bk, [lvl, other]]), 1); assert.deepEqual((await sys('select b.min_age = min(l.min_age) and b.max_age = max(l.max_age) as ok from badges b join levels l on l.id = any(b.level_ids) where b.id=$1 group by b.id', [bk]))[0], { ok: true })
  const a = await val('leader', `select assign_badge($1,$2)`, [C1, bk]), state = async () => (await sys('select status from badge_assignments where id=$1', [a]))[0].status
  await denied('leader', 'select record_requirement($1,$2,true)', [a, theirs], /does not belong/); await as('leader', 'select record_requirement($1,$2,true)', [a, shared]); assert.equal(await state(), 'in_progress')
  await as('leader', 'select record_requirement($1,$2,true)', [a, mine]); assert.equal(await state(), 'ready'); await add(other, 'More for them'); assert.equal(await state(), 'ready')
  await add(lvl, 'One more'); assert.equal(await state(), 'in_progress'); await denied('leader', 'select approve_badge($1)', [a], /must be complete/)
  await denied('mum', 'select private.work_left(a) from badge_assignments a')
})
test('every badge has work for all seven levels, and the adult level opens nothing else', async () => {
  assert.deepEqual(await sys(`select b.slug, l.id from badges b cross join (select unnest(array[1,2,3,4,5,7,8]) id) l where b.slug in (select slug from badges b2 join badge_requirements r on r.badge_id=b2.id where r.level_id=8) and (not l.id = any(b.level_ids) or not exists (select 1 from badge_requirements r where r.badge_id=b.id and r.level_id=l.id and not r.retired))`), [])
  assert.equal((await sys(`select count(distinct badge_id)::int n from badge_requirements where level_id=8`))[0].n, 114)
  await denied('leader', `update groups set level_ids='{8}' where id=$1`, [G1], /Unknown level/)
})
const joined = c => sys(`insert into group_memberships (group_id,child_id,status) select $1,$2,'active' where not exists (select 1 from group_memberships where child_id=$2 and status='active')`, [G1, c])
test('only official members, leaders and headquarters can open the books', async () => {
  await db.query('savepoint bk'); await sys(`delete from group_memberships where child_id = any($1)`, [[C1, C2]])
  const n = async w => (await as(w, `select id from guidebooks where status='published'`)).length, own = 'elders-guidebook'
  const pic = (await sys(`insert into storage.objects (bucket_id,name) values ('book-images','t.jpg') returning id`))[0].id, pics = async w => (await as(w, 'select id from storage.objects where id=$1', [pic])).length
  for (const w of ['mum', 'dad2', 'kid', 'stranger', 'leader', 'admin']) live[w] = (await sys('insert into auth.sessions (id,user_id) values ($1,$2) returning id', [uuid(), U[w]]))[0].id
  for (const w of ['mum', 'dad2', 'kid', 'stranger']) { assert.equal(await n(w), 0, w); assert.equal((await as(w, 'select id from guidebook_sections')).length, 0, w); assert.equal(await pics(w), 0, w) }
  for (const w of ['leader', 'admin']) { assert.ok(await n(w) > 20, w); assert.equal(await pics(w), 1, w) }
  // Asking to join is not enough. A leader's yes is, for the whole family. Leaving closes the books again.
  await sys(`insert into group_memberships (group_id,child_id,status) values ($1,$2,'requested')`, [G1, C1]); assert.equal(await n('mum'), 0)
  await sys(`update group_memberships set status='active' where child_id=$1`, [C1]); assert.ok(await n('mum') > 20); assert.ok(await n('kid') > 15); assert.equal(await pics('mum'), 1); assert.equal(await n('dad2'), 0)
  await none('kid', 'select id from guidebooks where slug=$1', [own]); await none('mum', 'select id from guidebook_sections where for_leaders')
  await sys(`update group_memberships set status='ended' where child_id=$1`, [C1]); assert.equal(await n('mum'), 0); assert.equal(await n('kid'), 0)
  // A paid family membership opens them too, until it ends. An unfinished checkout does not.
  const plan = (await sys(`insert into membership_plans (name,audience,billing,price_cents) values ('T','family','year',100) returning id`))[0].id
  await sys(`insert into subscriptions (user_id,plan_id,status) values ($1,$2,'incomplete')`, [U.dad2, plan]); assert.equal(await n('dad2'), 0)
  await sys(`update subscriptions set status='active' where user_id=$1`, [U.dad2]); assert.ok(await n('dad2') > 20); await sys(`update subscriptions set status='canceled' where user_id=$1`, [U.dad2]); assert.equal(await n('dad2'), 0)
  // An Elder who is not a family member has the Elders books and nothing else.
  await as('stranger', 'insert into elders (user_id) values ($1)', [U.stranger]); assert.deepEqual((await as('stranger', 'select distinct level_id from guidebooks')).map(r => r.level_id), [8])
  live = {}; await sys('reset role'); await db.query('rollback to savepoint bk')
})
test('one guidebook for each level: the leader chapters in it are for leaders and headquarters', async () => {
  const g = (await sys(`insert into guidebooks (slug,kind,audience,title,summary,status) values ('t-one','guidebook','child','T','s','published') returning id`))[0].id, ed = await holder('curriculum_editor')
  await sys(`insert into guidebook_sections (guidebook_id,position,kind,title,body,for_leaders) values ($1,1,'chapter','Everyone','x',false),($1,2,'chapter','Leaders','y',true)`, [g])
  const sees = async w => (await as(w, 'select title from guidebook_sections where guidebook_id=$1 order by position', [g])).map(r => r.title)
  await joined(C1)
  for (const w of ['mum', 'kid']) assert.deepEqual(await sees(w), ['Everyone'], w)
  for (const w of ['leader', ed]) assert.deepEqual(await sees(w), ['Everyone', 'Leaders'], w)
  assert.equal(await affected('mum', 'update guidebook_sections set for_leaders=false where guidebook_id=$1', [g]), 0)
})
test('a badge is earned once at each level', async () => {
  const [{ level_id: lvl }] = await sys('select level_id from children where id=$1', [C1]), next = lvl === 5 ? 7 : lvl + 1
  const b = (await sys(`insert into badges (slug,name,description,category_id,pillar_key,level_ids,min_age,max_age,motif,status) select 't-twice','T twice','d',category_id,pillar_key,array[$1::int,$2::int]::smallint[],1,99,'leaf','published' from badges limit 1 returning id`, [lvl, next]))[0].id
  const [mine, later] = await Promise.all([lvl, next].map((l, i) => sys(`insert into badge_requirements (badge_id,position,body,level_id) values ($1,$2,$3,$4) returning id`, [b, i + 1, `level ${l}`, l]).then(r => r[0].id)))
  const earn = async r => { const a = await val('leader', 'select assign_badge($1,$2)', [C1, b]); await as('leader', 'select record_requirement($1,$2,true)', [a, r]); await as('leader', 'select approve_badge($1)', [a]) }
  await earn(mine); await denied('leader', 'select assign_badge($1,$2)', [C1, b], /already has this badge at their level/)
  await sys('update children set level_id=$2 where id=$1', [C1, next]); await earn(later)
  assert.deepEqual((await sys('select level_id, requirements_snapshot s from earned_badges where badge_id=$1 order by level_id', [b])), [{ level_id: lvl, s: [`level ${lvl}`] }, { level_id: next, s: [`level ${next}`] }])
  await sys('update children set level_id=$2 where id=$1', [C1, lvl]); await sys('delete from earned_badges where badge_id=$1', [b])
})
test('badge log: only the group’s leaders keep it, and an earned badge is the official one', async () => {
  const lvl = (await sys('select level_id from children where id=$1', [C1]))[0].level_id
  const lb = (await sys(`insert into badges (slug,name,description,category_id,pillar_key,level_ids,min_age,max_age,motif,status) select 't-log','T log','d',category_id,pillar_key,array[$1::int]::smallint[],1,99,'leaf','published' from badges limit 1 returning id`, [lvl]))[0].id
  await sys(`insert into badge_requirements (badge_id,position,body) values ($1,1,'a'),($1,2,'b')`, [lb])
  const save = (who, { id = null, g = G1, on = '2026-01-10', b = lb, came = [C1], won = [], notes = 'Quiet day' } = {}) => val(who, 'select save_badge_meeting($1,$2,$3,$4,$5,$6,$7)', [id, g, on, b, notes, came, won])
  for (const w of ['mum', 'kid', 'leader2', 'stranger']) await assert.rejects(save(w), /Only this group/)
  await assert.rejects(save('leader', { came: [uuid()] }), /not in this group/); await assert.rejects(save('leader', { b: null, won: [C1] }), /Choose the badge/); await assert.rejects(save('leader', { on: '2099-01-01' }), /future/)
  const m = await save('leader'), held = () => sys('select earned_on::text d, requirements_snapshot s from earned_badges where child_id=$1 and badge_id=$2', [C1, lb]); assert.deepEqual(await held(), [])
  await assert.rejects(save('leader2', { id: m }), /Only this group/); await save('leader', { id: m, won: [C1] }); assert.deepEqual(await held(), [{ d: '2026-01-10', s: ['a', 'b'] }])
  await assert.rejects(save('leader', { id: m, b: null }), /cannot be changed/); await save('leader', { id: m, came: [], notes: 'Changed' }); assert.deepEqual(await sys('select attended, earned from badge_meeting_children where meeting_id=$1', [m]), [{ attended: false, earned: true }])
  await save('leader', { won: [C1], on: '2026-02-01' }); assert.equal((await held())[0].d, '2026-01-10')
  await none('mum', 'select * from badge_meetings'); await none('kid', 'select * from badge_meetings'); await none('leader2', 'select * from badge_meetings'); assert.equal((await as('mum', 'select * from badge_meeting_children')).length, 2); await none('leader2', 'select * from badge_meeting_children')
  for (const w of ['mum', 'leader2']) await none(w, 'delete from badge_meetings'); await denied('leader', `insert into badge_meeting_children values ($1,$2,true,true)`, [m, C1], /permission denied/); await denied('leader', `update badge_meetings set notes='x'`, [], /permission denied/); await denied(null, 'select * from badge_meetings', [], /permission denied/)
  await as('leader', 'delete from badge_meetings where id=$1', [m]); assert.equal((await held()).length, 1)
  await sys('delete from earned_badges where badge_id=$1', [lb]) // later tests count this child's badges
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
  await denied('mum', 'select start_award($1)', [C1], /Forest Guardians/)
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
/** Someone new, holding one headquarters role and nothing else. */
async function holder(role) {
  const k = `only_${role}`; if (U[k]) return k
  U[k] = uuid(); await sys(`insert into auth.users (id,email,aud,role,email_confirmed_at) values ($1,$2,'authenticated','authenticated',now())`, [U[k], `${k}@test.invalid`])
  await sys(`insert into role_assignments (user_id, role_key) values ($1,$2)`, [U[k], role]); return k
}
const affected = async (who, q, p) => { try { const r = await as(who, q, p); return r.n ?? r.length } catch { return 0 } }
test('limited roles: money and sensitive details only for those who need them', async () => {
  const v = (await sys(`select id from product_variants where sku='t-sku'`))[0].id, o = (await sys(`insert into orders (user_id,status,subtotal_cents,total_cents) values ($1,'paid',500,500) returning id`, [U.dad2]))[0].id
  await sys(`insert into order_items (order_id,variant_id,description,quantity,unit_cents) values ($1,$2,'x',1,500)`, [o, v]); await sys(`insert into payments (user_id,order_id,kind,amount_cents,status,stripe_ref) values ($1,$2,'order',500,'succeeded','t-pay')`, [U.dad2, o])
  const money = ['orders', 'order_items', 'payments', 'subscriptions'], personal = ['children', 'child_health', 'emergency_contacts', 'families', 'guardians', 'consent_records', 'journal_entries', 'messages', 'contact_messages', 'group_applications', 'data_requests', 'moderation_reports', 'audit_logs']
  const seen = async (who, t) => { try { return (await as(who, `select * from ${t}`)).length } catch (e) { assert.match(e.message, /permission denied/); return 0 } }
  for (const r of ['curriculum_editor', 'award_reviewer']) for (const t of money) assert.equal(await seen(await holder(r), t), 0, `${r} reads ${t}`)
  for (const w of ['leader2', 'regional']) for (const t of money) assert.deepEqual((await as(w, `select * from ${t}`)).filter(x => x.user_id !== U[w]), [], `${w} reads ${t}`)
  const shop = await holder('shop_manager'); for (const t of ['orders', 'payments']) assert.ok(await seen(shop, t) > 0)
  for (const t of personal) { assert.equal(await seen(shop, t), 0, `shop manager reads ${t}`); if (t !== 'contact_messages') assert.equal(await seen('only_curriculum_editor', t), 0, `editor reads ${t}`) }
})
test('nobody can raise their own access, whatever their role', async () => {
  const who = ['stranger', 'mum', 'kid', 'leader2', 'regional', await holder('curriculum_editor'), await holder('shop_manager'), await holder('award_reviewer')]
  for (const w of who) for (const [q, p] of [
    [`insert into role_assignments (user_id, role_key) values ($1,'org_admin')`, [U[w]]], [`insert into role_assignments (user_id, role_key) values ($1,'org_admin')`, [U.stranger]], [`update role_assignments set role_key='org_admin' where user_id=$1`, [U[w]]], [`delete from role_assignments where user_id=$1`, [U.admin]],
    [`insert into role_permissions values ('shop_manager','roles.manage')`], [`insert into roles (key,name) values ('x','x')`], [`update profiles set kind='adult' where id=$1`, [U[w]]], [`update profiles set deactivated_at=null where id=$1`, [U[w]]],
    [`insert into group_leaders (group_id,user_id,status) values ($1,$2,'approved')`, [G1, U[w]]], [`update group_leaders set status='approved', can_view_health=true where user_id=$1`, [U[w]]], [`insert into guardians (family_id,user_id) values ($1,$2)`, [F1, U[w]]], [`update children set auth_user_id=$1 where id=$2`, [U[w], C1]],
    [`select set_account_active($1,false)`, [U.admin]], [`select end_sessions($1)`, [U.admin]]]) assert.equal(await affected(w, q, p), 0, `${w}: ${q}`)
  await denied('admin', `insert into role_assignments (user_id, role_key) values ($1,'shop_manager')`, [U.admin])
})
test('deleting official records needs its own permission', async () => {
  const w = await holder('curriculum_editor'), sec = async () => (await sys(`insert into guidebook_sections (guidebook_id,position,kind,title,body) select id, 29000, 'chapter', 'T', 'body' from guidebooks limit 1 returning id`))[0].id
  const post = (await sys(`insert into posts (title,body,kind) values ('Test post','body','announcement') returning id`))[0].id, id = await sec()
  await sys(`delete from role_permissions where permission_key='records.delete' and role_key='curriculum_editor'`)
  assert.equal(await affected(w, `update guidebook_sections set title='T2' where id=$1`, [id]), 1)
  assert.equal(await affected(w, `delete from guidebook_sections where id=$1`, [id]), 0); assert.equal(await affected(w, `delete from posts where id=$1`, [post]), 0)
  await sys(`insert into role_permissions values ('curriculum_editor','records.delete')`)
  assert.equal(await affected(w, `delete from guidebook_sections where id=$1`, [id]), 1); assert.equal(await affected(w, `delete from posts where id=$1`, [post]), 1)
})
test('switching off an account: at once, everywhere, history kept', async () => {
  const session = async k => (await sys(`insert into auth.sessions (id,user_id,created_at,updated_at,aal) values (gen_random_uuid(),$1,now(),now(),'aal1') returning id`, [U[k]]))[0].id
  const good = async (k, sid) => { await sys(`select set_config('request.jwt.claims',$1,true), set_config('request.jwt.claim.sub',$2,true)`, [JSON.stringify({ sub: U[k], role: 'authenticated', session_id: sid }), U[k]]); return (await sys('select private.session_ok() ok'))[0].ok }
  const left = async k => (await sys(`select count(*)::int n from auth.sessions where user_id=$1`, [U[k]]))[0].n
  const s = await session('dad2'); assert.equal(await good('dad2', s), true); assert.equal(await good('mum', s), false, 'someone else’s session'); assert.equal(await good('dad2', uuid()), false)
  await denied('admin', 'select set_account_active($1,false)', [U.admin], /your own/); await denied('admin', 'select set_account_active($1,false)', [U.kid], /guardian/); weak = true; try { await denied('admin', 'select set_account_active($1,false)', [U.dad2], /Not allowed/) } finally { weak = false }
  await as('admin', 'select set_account_active($1,false)', [U.dad2]); assert.equal(await left('dad2'), 0); assert.equal(await good('dad2', s), false)
  assert.ok((await sys('select banned_until > now() b from auth.users where id=$1', [U.dad2]))[0].b); assert.equal((await sys('select id from children where id=$1', [C2])).length, 1); assert.ok((await sys(`select id from audit_logs where row_id=$1 and table_name='profiles' and actor_id=$2`, [U.dad2, U.admin])).length)
  const again = await session('dad2'); assert.equal(await good('dad2', again), false, 'off even with a new session')
  await as('admin', 'select set_account_active($1,true)', [U.dad2]); assert.equal(await good('dad2', again), true)
  const lead = (await sys(`insert into group_leaders (group_id,user_id,role,status,screening_confirmed_at) values ($1,$2,'assistant','approved',now()) returning id`, [G2, U.dad2]))[0].id
  await sys(`update group_leaders set can_view_health=true where id=$1`, [lead]); assert.equal(await left('dad2'), 1); await as('admin', `select review_leader($1,'suspended',false,false)`, [lead]); assert.equal(await left('dad2'), 0)
  const w = await holder('shop_manager'); await session(w); await as('admin', `delete from role_assignments where user_id=$1`, [U[w]]); assert.equal(await left(w), 0)
  await session('kid'); await as('mum', `select set_consent($1,'child_account',false,'v1')`, [C1]); assert.equal(await left('kid'), 0); await as('mum', `select set_consent($1,'child_account',true,'v1')`, [C1])
})
test('health notes close when the group is suspended', async () => {
  const k = uuid(); U.nurse = k; await sys(`insert into auth.users (id,email,aud,role) values ($1,'nurse@test.invalid','authenticated','authenticated')`, [k])
  const g = (await sys(`insert into groups (slug,name,city,state,description,level_ids,meeting_schedule) values ('t-h','TH','A','NC','d','{3}','Sat') returning id`))[0].id, c = (await sys(`insert into children (family_id,first_name,birth_date,level_id) values ($1,'H','2018-01-01',3) returning id`, [F2]))[0].id
  await sys(`insert into group_leaders (group_id,user_id,status,can_view_health,screening_confirmed_at) values ($1,$2,'approved',true,now())`, [g, k]); await sys(`insert into group_memberships (group_id,child_id,status) values ($1,$2,'active')`, [g, c]); await sys(`insert into child_health (child_id,allergies,share_with_leaders) values ($1,'nuts',true)`, [c])
  assert.equal((await as('nurse', 'select * from child_health where child_id=$1', [c])).length, 1); await sys(`update groups set status='suspended' where id=$1`, [g]); await none('nurse', 'select * from child_health where child_id=$1', [c])
})
test('saves with several steps finish completely or not at all', async () => {
  const book = (await sys(`insert into guidebooks (slug,title,summary,kind,audience,edition,status) select 't-bk','T','s',kind,audience,'1','draft' from guidebooks limit 1 returning id`))[0].id
  await sys(`insert into guidebook_sections (guidebook_id,position,kind,title,body) values ($1,1,'chapter','A','a'),($1,2,'chapter','B','b')`, [book])
  const order = async () => (await sys('select title from guidebook_sections where guidebook_id=$1 order by position', [book])).map(r => r.title).join('')
  const a = (await sys(`select id from guidebook_sections where guidebook_id=$1 and title='A'`, [book]))[0].id
  await as('admin', 'select move_section($1,1)', [a]); assert.equal(await order(), 'BA'); await affected('stranger', 'select move_section($1,-1)', [a]); assert.equal(await order(), 'BA')
  const n = await val('admin', 'select copy_guidebook($1)', [book]); assert.equal((await sys('select id from guidebook_sections where guidebook_id=$1', [n])).length, 2); await denied('stranger', 'select copy_guidebook($1)', [book]); await sys(`insert into badges (slug,name,description,category_id,pillar_key,level_ids,min_age,max_age,motif,status) values ('t-new','T New','d',99,'t','{3}',5,9,'leaf','published')`); await denied('stranger', 'select make_patches(500,5)'); assert.ok(await val('admin', 'select make_patches(500,5)') >= 1); assert.equal((await sys(`select v.stock from product_variants v join products p on p.id = v.product_id where p.slug='patch-t-new'`))[0].stock, 5)
  // Erasing a child, stopped halfway on purpose.
  const c = (await sys(`insert into children (family_id,first_name,birth_date,level_id) values ($1,'Gone','2018-01-01',3) returning id`, [F1]))[0].id
  await sys(`insert into service_submissions (family_id,child_id,group_id,volunteer_name,project_name,category,served_on,hours,description,submitted_by) values ($1,$2,$3,'','P','other','2025-01-01',1,'d',$4)`, [F1, c, G1, U.mum])
  const rq = (await sys(`insert into data_requests (child_id,kind,requested_by) values ($1,'delete',$2) returning id`, [c, U.mum]))[0].id
  const kept = async () => [(await sys('select id from children where id=$1', [c])).length, (await sys('select id from service_submissions where child_id=$1', [c])).length, (await sys('select status from data_requests where id=$1', [rq]))[0].status]
  await sys(`create function pg_temp.boom() returns trigger language plpgsql as $$ begin raise exception 'boom'; end $$`); await sys('create trigger zz_boom before delete on children for each row execute function pg_temp.boom()')
  await denied('admin', 'select erase_child($1)', [rq], /boom/); assert.deepEqual(await kept(), [1, 1, 'open']); await sys('drop trigger zz_boom on children')
  await denied('stranger', 'select erase_child($1)', [rq], /Not allowed/); await as('admin', 'select erase_child($1)', [rq]); assert.deepEqual(await kept(), [0, 0, 'completed']); await denied('admin', 'select erase_child($1)', [rq], /already/)
})
test('links between tables are real', async () => {
  // Outside references, history that must outlive what it describes, and lists checked by a trigger. Anything new must have a foreign key.
  const known = ['audit_logs.actor_id', 'audit_logs.row_id', 'badges.level_ids', 'certificates.source_id', 'content_versions.changed_by', 'content_versions.row_id', 'events.level_ids', 'group_applications.level_ids', 'groups.level_ids', 'guidebooks.reviewed_by', 'orders.stripe_session_id', 'subscriptions.stripe_customer_id', 'subscriptions.stripe_session_id', 'subscriptions.stripe_subscription_id']
  const r = await sys(`select c.table_name||'.'||c.column_name x from information_schema.columns c join information_schema.tables t using (table_schema,table_name) where table_type='BASE TABLE' and table_schema='public' and column_name ~ '(_id|_by|_ids)$' and not exists (select 1 from pg_constraint k join pg_attribute a on a.attrelid=k.conrelid and a.attnum=any(k.conkey) where k.contype='f' and k.conrelid=(c.table_schema||'.'||c.table_name)::regclass and a.attname=c.column_name) order by 1`)
  assert.deepEqual(r.map(x => x.x), known)
  await sys('savepoint l'); await assert.rejects(sys(`update groups set level_ids='{1,99}' where id=$1`, [G1]), /Unknown level/); await db.query('rollback to savepoint l')
  await sys(`insert into orders (user_id,status,subtotal_cents,total_cents) values ($1,'pending',1,1)`, [U.leader]); await sys('savepoint o'); await assert.rejects(sys(`insert into orders (user_id,status,subtotal_cents,total_cents) values ($1,'pending',1,1)`, [U.leader]), /one_open_order/); await db.query('rollback to savepoint o')
})
test('Woodland Elders: private, for adults only, and no way in to anything else', async () => {
  U.newElder = uuid(); await sys(`insert into auth.users (id,email,aud,role) values ($1,'elder@test.invalid','authenticated','authenticated')`, [U.newElder])
  const adult = (await sys(`select id from levels where audience='adult'`)).map(r => r.id); assert.deepEqual(adult, [8])
  await as('newElder', 'insert into elders (user_id) values ($1)', [U.newElder]); await as('newElder', `update elders set steps='{a,b}' where user_id=$1`, [U.newElder])
  assert.deepEqual((await as('newElder', 'select steps from elders'))[0].steps, ['a', 'b']); for (const w of ['mum', 'leader', 'admin', 'kid']) await none(w, 'select * from elders')
  await denied('kid', 'insert into elders (user_id) values ($1)', [U.kid], /row-level/); await denied('mum', 'insert into elders (user_id) values ($1)', [U.dad2], /row-level/); assert.equal(await affected('mum', `update elders set steps='{x}'`), 0)
  for (const t of ['children', 'child_health', 'emergency_contacts', 'group_memberships']) await none('newElder', `select * from ${t}`)
  await denied('admin', `select set_child_level($1,8::smallint,'Trying the adult level')`, [C1], /for adults/)
  await db.query('savepoint e'); await assert.rejects(sys(`update groups set level_ids='{3,8}' where id=$1`, [G1]), /Unknown level/); await db.query('rollback to savepoint e')
  await joined(C1); await none('kid', `select * from guidebooks where slug='elders-guidebook'`); assert.equal((await as('mum', `select id from guidebooks where slug='elders-guidebook'`)).length, 1)
  const r = await val('admin', 'select org_impact()'); assert.equal(r.by_level.find(x => x.name === 'Woodland Elders').count, 1)
  await as('newElder', 'delete from elders where user_id=$1', [U.newElder]); await none('newElder', 'select * from elders')
})
test('page editor: drafts stay private and only page staff can change the site', async () => {
  U.pager = uuid(); U.curric = uuid(); for (const k of ['pager', 'curric']) await sys(`insert into auth.users (id,email,aud,role) values ($1,$2,'authenticated','authenticated')`, [U[k], `${k}@test.invalid`])
  await sys(`insert into role_assignments (user_id,role_key) values ($1,'page_editor'),($2,'curriculum_editor')`, [U.pager, U.curric])
  const page = async p => (await sys('select * from site_pages where path=$1', [p]))[0], body = t => ({ root: { props: { title: t, description: 'd', menu: 'top' } }, content: [] }), about = (await page('/about')).id
  const save = (w, id, v, t) => val(w, 'select save_page_draft($1,$2,$3)', [id, v, body(t)])
  await as('pager', `insert into site_pages (path) values ('/camp')`); const camp = (await page('/camp')).id; assert.equal(await save('pager', camp, 0, 'Secret plan'), 1)
  for (const w of [null, 'mum', 'leader', 'kid', 'curric', 'regional']) {
    await none(w, `select * from site_pages where path in ('/camp','/about')`); await assert.rejects(save(w, camp, 1, 'x'), undefined, w ?? 'visitor')
    if (w) { await none(w, 'select * from site_page_drafts'); await none(w, 'select * from site_page_versions'); await denied(w, `insert into site_pages (path) values ('/mine')`, [], /row-level/); assert.equal(await affected(w, `update site_pages set data='{}'`), 0); await denied(w, 'select publish_page($1,1)', [camp]); await denied(w, `insert into storage.objects (bucket_id,name) values ('site-images','x.jpg')`, [], /row-level/) }
    else await denied(w, 'select * from site_page_drafts', [], /permission denied/)
  }
  // Two people at once: the second save is refused, and an old copy cannot be published.
  assert.equal(await save('admin', camp, 1, 'Summer camp'), 2); await assert.rejects(save('pager', camp, 1, 'Older'), /Someone else/); await denied('pager', 'select publish_page($1,1)', [camp], /Someone else/)
  await as('pager', 'select publish_page($1,2)', [camp]); assert.deepEqual((await as(null, `select title, menu from site_pages where path='/camp'`))[0], { title: 'Summer camp', menu: 'top' })
  await save('pager', camp, 2, 'Not ready'); assert.equal(await val('mum', `select data#>>'{root,props,title}' from site_pages where path='/camp'`), 'Summer camp')
  const v = (await as('pager', 'select id from site_page_versions where page_id=$1', [camp]))[0].id; await as('pager', 'select restore_page_version($1)', [v]); assert.equal((await as('pager', 'select data from site_page_drafts where page_id=$1', [camp]))[0].data.root.props.title, 'Summer camp'); await denied('mum', 'select restore_page_version($1)', [v])
  await denied('pager', `insert into site_pages (path,builtin) values ('/x',true)`, [], /permission denied/); await denied('pager', `insert into site_pages (path) values ('/a/b')`, [], /check/); await denied('pager', `insert into site_pages (path) values ('/about')`, [], /unique/)
  // Pages that came with the site can never be deleted. Added ones need the deleting permission too.
  assert.equal(await affected('pager', 'delete from site_pages where id=$1', [camp]), 0); assert.equal(await affected('admin', 'delete from site_pages where id=$1', [about]), 0); assert.equal(await affected('admin', 'delete from site_pages where id=$1', [camp]), 1)
  weak = true; await none('admin', 'select * from site_page_drafts'); weak = false
})
test('book editor: drafts are private, and a book changes all at once or not at all', async () => {
  const g = (await sys(`insert into guidebooks (slug,kind,audience,title,summary,status) values ('t-edit','guidebook','child','T','s','published') returning id`))[0].id
  const [a, b] = (await sys(`insert into guidebook_sections (guidebook_id,position,kind,title,body) values ($1,1,'story','One','first'),($1,2,'chapter','Two','second') returning id`, [g])).map(r => r.id)
  await joined(C1); const save = (w, v, d) => val(w, 'select save_book_draft($1,$2,$3)', [g, v, JSON.stringify(d)]), now = async w => (await as(w, 'select title from guidebook_sections where guidebook_id=$1 order by position', [g])).map(r => r.title)
  assert.equal(await save('curric', 0, [{ id: b, title: 'Two', body: 'second' }, { id: null, title: 'New', body: 'third' }, { id: a, title: 'Uno', body: 'first' }]), 1); assert.deepEqual(await now('kid'), ['One', 'Two'])
  for (const w of ['mum', 'leader', 'kid', 'pager', 'regional']) { await none(w, 'select * from guidebook_drafts'); await assert.rejects(save(w, 1, []), undefined, w); await denied(w, 'select publish_book($1,1)', [g]); await denied(w, `insert into storage.objects (bucket_id,name) values ('book-images','x.jpg')`, [], /row-level/) }
  await denied(null, 'select * from guidebook_drafts', [], /permission denied/); await assert.rejects(save('admin', 0, []), /Someone else/); await denied('curric', 'select publish_book($1,9)', [g], /Someone else/)
  await as('curric', 'select publish_book($1,1)', [g]); assert.deepEqual(await now('kid'), ['Two', 'New', 'Uno']); assert.deepEqual((await sys('select id, kind from guidebook_sections where guidebook_id=$1 and title=$2', [g, 'Uno']))[0], { id: a, kind: 'story' })
  // Without the deleting permission a chapter cannot be dropped. The refusal leaves the whole book as it was.
  await sys(`delete from role_permissions where role_key='curriculum_editor' and permission_key='records.delete'`)
  const keep = (await sys('select id, title, body from guidebook_sections where guidebook_id=$1 order by position', [g])); await save('curric', 2, [{ ...keep[2], title: 'Changed' }]); await denied('curric', 'select publish_book($1,3)', [g], /permission to delete/); assert.deepEqual(await now('kid'), ['Two', 'New', 'Uno'])
  // A chapter changed somewhere else is never silently overwritten.
  await sys(`update guidebook_sections set body='newer' where id=$1`, [b]); await denied('admin', 'select publish_book($1,3)', [g], /outside this draft/); assert.equal(await affected('admin', 'update guidebook_drafts set waiting=false, updated_by=$2 where guidebook_id=$1', [g, U.admin]), 1)
  await save('admin', 3, [{ ...keep[2], title: 'Only' }]); await as('admin', 'select publish_book($1,4)', [g]); assert.deepEqual(await now('kid'), ['Only'])
  await save('admin', 5, []); await denied('admin', 'select publish_book($1,6)', [g], /at least one/)
})
test('guidebooks and events are for members, and draft badges are for editors', async () => {
  for (const t of ['guidebooks', 'guidebook_sections', 'events', 'products', 'product_variants', 'product_categories']) await denied(null, `select * from ${t}`, [], /permission denied/)
  const e = (await sys(`insert into events (title,kind,starts_at,ends_at,location,is_public) values ('Open day','meeting',now(),now()+interval '1 hour','x',true) returning id`))[0].id
  for (const w of ['mum', 'kid', 'leader', 'stranger']) assert.equal((await as(w, 'select id from events where id=$1', [e])).length, 1, w)
  await joined(C1); for (const w of ['mum', 'kid', 'leader']) assert.ok((await as(w, 'select id from guidebooks')).length > 5, w)
  const b = (await sys(`insert into badges (slug,name,description,category_id,pillar_key,level_ids,min_age,max_age,motif,status) select 't-draft','T draft','d',category_id,pillar_key,level_ids,5,9,'leaf','draft' from badges limit 1 returning id`))[0].id
  await sys(`insert into badge_requirements (badge_id,position,body) values ($1,1,'r')`, [b]); const p = (await sys(`insert into products (slug,name,category_id,description,status,badge_id) select 't-patch','T draft patch',id,'','active',$1 from product_categories limit 1 returning id`, [b]))[0].id
  const sees = async w => [(await as(w, 'select id from badges where id=$1', [b])).length, (await as(w, 'select id from badge_requirements where badge_id=$1', [b])).length, (await as(w, 'select id from products where id=$1', [p])).length]
  await sys(`update site_pages set data='{}' where path in ('/shop','/leader-resources','/faq')`); assert.deepEqual((await as(null, `select path from site_pages where path in ('/shop','/leader-resources','/faq')`)).map(r => r.path), ['/faq']); assert.equal((await as('mum', `select path from site_pages where path in ('/shop','/leader-resources')`)).length, 2)
  for (const q of ['badges', 'badge_requirements']) assert.equal((await as(null, `select id from ${q} where ${q === 'badges' ? 'id' : 'badge_id'}=$1`, [b])).length, 0)
  for (const w of ['mum', 'kid', 'leader']) { assert.deepEqual(await sees(w), [0, 0, 0], w); assert.equal(await affected(w, `update badges set status='published' where id=$1`, [b]), 0) }
  assert.equal(await affected('curric', `update badges set status='published' where id=$1`, [b]), 1); assert.equal((await as(null, 'select id from badges where id=$1', [b])).length, 1); for (const w of ['mum', 'kid', 'leader']) assert.deepEqual(await sees(w), [1, 1, 1], w)
})
