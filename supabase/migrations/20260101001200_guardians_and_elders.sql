-- "Senior Wildlings" becomes "Forest Guardians" everywhere, and adults get a level of their own: Woodland Elders.
-- Safe to run on a new database, where the starting content already has the new names.
create function pg_temp.renamed(x text) returns text language sql as $$ select replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(x, 'Senior Wildlings', 'Forest Guardians'), 'Senior Wildling', 'Forest Guardian'), 'The Senior Challenge', 'The Guardian Challenge'), 'capstone or senior challenge', 'capstone or the Guardian Challenge'), 'the senior years', 'the Forest Guardians years'), 'a senior reflection and final', 'a closing reflection and final'), 'A senior over eighteen', 'A Forest Guardian over eighteen'), 'between two seniors', 'between two Guardians'), 'Stewards and Seniors', 'Stewards and Guardians'), 'while Seniors plan', 'while Guardians plan') $$;
update public.levels set slug = 'guardians', name = pg_temp.renamed(name), description = pg_temp.renamed(description) where slug = 'senior';
update public.levels set advancement_expectations = (select array_agg(pg_temp.renamed(e) order by n) from unnest(advancement_expectations) with ordinality u(e, n)) where pg_temp.renamed(advancement_expectations::text) <> advancement_expectations::text;
update public.guidebooks set slug = case when slug = 'activity-senior' then 'activity-guardians' else regexp_replace(slug, '^senior-', 'guardians-') end, title = pg_temp.renamed(title), summary = pg_temp.renamed(summary)
  where slug ~ '^senior-|^activity-senior$' or pg_temp.renamed(title || summary) <> title || summary;
update public.guidebook_sections set title = pg_temp.renamed(title), body = pg_temp.renamed(body) where pg_temp.renamed(title) <> title or pg_temp.renamed(body) <> body;
update public.curriculum_activities set differentiation = pg_temp.renamed(differentiation) where pg_temp.renamed(differentiation) <> differentiation;
update public.traditions set description = pg_temp.renamed(description) where pg_temp.renamed(description) <> description;
update public.certificates set title = pg_temp.renamed(title) where pg_temp.renamed(title) <> title;
create or replace function public.start_award(p_child uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare a uuid;
begin
  if not (private.is_child(p_child) or private.guards_child(p_child)) then raise exception 'Not allowed'; end if;
  if (select level_id from public.children where id = p_child) is distinct from 7 then raise exception 'The Forest Master Award is for Forest Guardians'; end if;
  insert into public.award_applications (child_id) values (p_child) returning id into a;
  insert into public.award_evidence (application_id, requirement_id) select a, id from public.award_requirements;
  return a;
end $$;

-- Littles Wildlings are ages 2, 3 and 4.
update public.levels set grades = 'Ages 2, 3 and 4', max_age = 4 where slug = 'littles';
update public.badges set max_age = 4 where level_ids = '{1}' and max_age = 5;
update public.guidebooks set summary = replace(replace(summary, 'ages 2, 3 and Pre-K 4', 'ages 2, 3 and 4'), 'for ages 2 to 5 to color', 'for ages 2, 3 and 4 to color') where summary ~ 'Pre-K 4|for ages 2 to 5 to color';
update public.guidebook_sections set title = 'With Littles, ages 2, 3 and 4' where title = 'With Littles, ages 2 to 5';

-- The adult level. Children can never be placed in it, and groups, events and badges for children can never list it.
alter table public.levels add column audience text not null default 'youth' check (audience in ('youth', 'adult'));
insert into public.levels (id,slug,name,grades,min_age,max_age,color,motif,tagline,description,learning_objectives,seasonal_activities,outdoor_challenges,practical_skills,service_opportunities,advancement_expectations,leadership_opportunities) values
(8,'elders','Woodland Elders','Adults, 18 and over',18,120,'#7C6A55','lantern','Hang the lantern where others can reach it.','Woodland Elders are adults with a path of their own. Parents, grandparents, neighbors, leaders and grown Wildlings keep learning outdoors, care for a place and pass on what they know. You do not have to be old, only grown, curious and willing.',array['Know one place well through every season','Practice a new skill as a beginner','Teach in a way that leaves the work in other hands','Care for land and neighbors with patience'],array['Spring: plant something that will outlast the year','Summer: walk at dawn and cook outdoors','Autumn: save seed and share the surplus','Winter: mend, stargaze and trade stories'],array['Return to one place in all four seasons','Learn ten birds, trees or stars you did not know','Spend a day outdoors with no destination'],array['Sharpen, oil and repair hand tools','Mend what you would once have replaced','Grow and store some of your own food','Tell a story worth keeping'],array['Look after one patch of ground all year','Share a weekly walk or meal with a neighbor','Support open family gatherings'],array['Know one place: visit it in all four seasons','Learn as a beginner: stay with a new skill for a season','Pass something on: teach another adult a skill or a story','Mend the place: give steady care to one patch of ground','Keep company: share time with someone who might be alone','Write it down: leave one useful page for whoever comes next'],array['Teach by asking and by waiting','Offer steady help to other adults','Apply and be screened before helping with children']) on conflict do nothing;
insert into public.guidebooks (slug,level_id,kind,audience,title,summary,status) values ('elders-guidebook',8,'guidebook','family','The Woodland Elders Guidebook','Stories, practices and journal pages for adults who want a path of their own.','published') on conflict do nothing;
insert into public.guidebook_sections (guidebook_id, position, kind, title, body) select g.id, v.position, 'text', v.title, v.body from (values
(1,'A story to begin','### The Lantern on the Low Branch
The lantern at Lanternroot Hollow had always hung from the high branch, where everybody could see it. Then one autumn Bramble the badger could no longer reach.
She told no one. She stood on a stump. The next week she stood on a stump on a crate. Fennimore the fox watched her wobble and said, for once, nothing clever.
"I have lit that lantern for thirty winters," said Bramble. "If I stop, who am I?"
"Cold," said Fennimore, "like the rest of us, waiting for somebody to light it."
So Bramble went to see Old Alder and asked how to grow taller.
The tree thought about it until the frost came down. "I have not grown taller in a hundred years," said Alder. "I have been busy growing shade."
The next evening Bramble moved the hook to a low branch. It took her four tries and a bent nail. Then she sat down beside it with the matches in her lap and waited.
Pip came by first. "Why is it down here?"
"So you can reach," said Bramble. "Mind the wick. It likes to be asked slowly."
Pip burned a thumb, a little. The flame went out twice. On the third try the light ran up the glass and across the snow, and it reached exactly as far as it always had.
"You did not help me," said Pip, pleased.
"I was very busy not helping," said Bramble. "It is harder than it looks."
> An elder is not the one who holds the lantern. An elder is the reason somebody else can reach it.'),
(2,'Welcome, Woodland Elders','You do not have to be old to be an Elder here, or wise, or good at knots. You have to be grown, willing to keep learning, and ready to use what you know for someone besides yourself.
Many adults come to Forest Wildlings because of a child. This path is for you. You may be a parent, a grandparent, a neighbor, a leader, or someone whose own children left the trail years ago. There are no badges to collect and nobody will grade you. There is a year, a place outdoors, and six promises to work through at your own speed.
### What this path is
- A practice of your own: outdoors, by hand and in company.
- A record that only you can see, kept in your account.
- A way to stay on the trail after the Forest Guardians years, or to join it for the first time.
### What it is not
! Becoming an Elder does not make anyone a leader. It gives no access to children, groups or records. Adults who help with children must apply through a group and be screened first, however well we know them.'),
(3,'Six promises','These are the promises on your path page. Mark each one when you feel you have kept it. There is no deadline and no order.
1. **Know one place.** Visit the same place outdoors in all four seasons.
2. **Learn as a beginner.** Take up one skill you are bad at and stay with it for a season.
3. **Pass something on.** Teach another adult a skill or a story, all the way through.
4. **Mend the place.** Give steady care to one patch of land, water or community ground.
5. **Keep company.** Share a meal, a walk or a task with someone who might otherwise be alone.
6. **Write it down.** Leave one page that will be useful to whoever comes next.
### My first thoughts
Which promise makes me smile?
~lines 3
Which one would I rather avoid, and why?
~lines 3'),
(4,'A place of your own','Choose somewhere you can reach on a tired day. A bench, a creek bend, a back step or a street tree is enough. Go once a week if you can, and at least once each season.
### The first visit
1. Sit for ten minutes and do nothing useful.
2. Notice what moves, what you hear, and what you smell.
3. Find the oldest living thing you can see.
4. Write one line. Leave.
### Four seasons, one page
~table Season|First thing I noticed|What had changed|A question I still have x4
### If getting outside is hard
A window counts. So does a garden chair, a potted plant or a friend who describes what they see over the telephone. The practice is attention, not distance.
! Tell someone where you are going, dress for the weather and turn back early. Ask your own doctor about any activity you are unsure of.'),
(5,'Learning like a beginner','Most adults spend their days doing things they already know how to do. Children do not have that comfort. Remembering how it feels to be new is one of the kindest things an adult can do for them.
### Choose something you are bad at
Whittling, bread, birdsong, bicycle repair, drawing, a language, darning, growing leeks. Pick for curiosity, not for usefulness.
### A season of practice
1. Find a person, a class or a good library book.
2. Practice for twenty minutes, twice a week.
3. Keep your first attempt. Do not hide it.
4. At the end of the season, set the last attempt beside the first.
~box My first attempt, drawn honestly 130
What helped me most when I was struggling?
~lines 3
What did somebody do that made it worse?
~lines 3
Take both answers with you the next time you teach anyone anything.'),
(6,'The year outdoors','### Spring
Plant something that will take longer than a year to matter: a fruit tree, asparagus, a hedge. Learn three birds by ear.
### Summer
Walk at dawn once. Swim, paddle or put your feet in cold water with a friend. Cook a whole meal outside.
### Autumn
Save seed and label it. Visit someone with a basket of whatever you have too much of. Oil the handles of your tools.
### Winter
Learn the stars above your own roof. Mend one thing you would once have replaced. Invite somebody to sit by a fire or a candle and ask them for a story.
~table Month|What I did outdoors|Who came with me x12'),
(7,'Hands and tools','Good tools outlast their owners if somebody cares for them.
### Tool day
1. Brush off soil and old grease.
2. Check handles for cracks, and joints for wobble.
3. Sharpen away from yourself, with eye protection and a steady clamp.
4. Wipe metal lightly with oil and wood with linseed.
5. Hang everything where it can be seen.
! Rags wet with linseed oil can heat up and catch fire by themselves. Lay them flat outdoors to dry, away from anything that burns.
### The mending basket
Keep one basket for things that need a small repair. On the first evening of each month, mend one. If you do not know how, ask somebody who does. That is a promise kept twice.'),
(8,'Passing it on','Teaching is slower than doing. That is the point.
### Four sittings
1. **I do it and you watch.** Say out loud the parts you no longer think about.
2. **We do it together.**
3. **You do it and I watch.** Keep your hands in your pockets.
4. **You do it alone** and tell me how it went.
### Stories are skills too
Write down one story your family or neighborhood would lose if you forgot it. Include the names, the weather and what everyone was eating.
~lines 10
### Before you tell another people''s story
Some knowledge belongs to a community and is not ours to teach. Ask who it belongs to. Say where you learned it. If you are not sure you may share it, point people to those who can.'),
(9,'Caring for a place','Pick ground that needs a friend: a verge, a churchyard, a stream bank, a school garden, a trail.
1. **Ask first.** Find out who owns or looks after it, and what they need.
2. **Watch for a while.** Learn what already lives there.
3. **Begin small.** One job, done every month, is worth more than a grand weekend.
4. **Measure something.** Bags of litter, trees alive after a year, birds counted.
5. **Name who is next.** Plan for the day you stop.
~table Date|What I did|What I noticed|Next time x8'),
(10,'Good company','Many people are lonelier than they look. You do not need a program to help. You need a day of the week.
- Walk with the same neighbor every Tuesday.
- Cook double and carry half next door.
- Ask an older person to teach you something, and mean it.
- Offer a lift to a meeting, a market or a garden.
### Listening walk
Walk with a friend for twenty minutes. One talks and the other only listens. Turn around, and swap on the way back.
! If someone tells you they are in danger or thinking of harming themselves, stay with them and call your local emergency number or a crisis line. You do not have to handle it alone.'),
(11,'Beside the children','Elders are welcome at gatherings that are open to families. A few habits keep everyone safe and let children do their own growing.
- Stay where other adults can see you. Never be alone with a child who is not your own.
- Do not message, photograph or arrange to meet a child from a group.
- Answer a question with a question when you can.
- Let a child struggle safely for a moment longer than is comfortable.
- If anything worries you, tell a leader or headquarters the same day.
### If you want to do more
Groups often need steady adults. Ask through "Find a group to help" in your account. The group and headquarters will talk with you, and screening comes before any work with children.'),
(12,'Journal pages','1. Who first took you outdoors? What do you remember of their hands?
2. What did you know at ten that you have forgotten?
3. What are you still angry about, and is it still useful?
4. Which of your skills would be hardest to replace?
5. Where have you been a good neighbor, and where have you not?
6. What would you like to be bad at next year?
7. What do you want to put down?
8. What do you hope they will say you made easier?
~lines 14'),
(13,'A page for whoever comes next','Fill this in, copy it out and give it to somebody.
**The place I looked after, and what it needs:**
~lines 4
**A skill worth keeping, in five steps:**
~lines 6
**A mistake you need not repeat:**
~lines 3
**What I hope you will find here:**
~lines 4
~art lantern
> Hang it on a low branch.')
) v(position, title, body) join public.guidebooks g on g.slug = 'elders-guidebook' on conflict do nothing;
update public.levels set audience = 'adult' where slug = 'elders';
create or replace function private.known_levels() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.level_ids) x where not exists (select 1 from public.levels where id = x and audience = 'youth')) then raise foreign_key_violation using message = 'Unknown level'; end if;
  return new;
end $$;
create function private.youth_level_only() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.levels where id = new.level_id and audience = 'adult') then raise exception 'That level is for adults'; end if;
  return new;
end $$;
create trigger youth_level_only before insert or update of level_id on public.children for each row execute function private.youth_level_only();
create trigger youth_level_only before insert or update of level_id on public.level_history for each row execute function private.youth_level_only();

/* An adult's own path. Private to them, and it gives no access to anything else. */
create table public.elders (
  user_id uuid primary key references public.profiles on delete cascade,
  steps text[] not null default '{}' check (cardinality(steps) <= 30),
  joined_at timestamptz not null default now()
);
alter table public.elders enable row level security;
revoke all on public.elders from anon, authenticated;
grant select, delete on public.elders to authenticated;
grant insert (user_id), update (steps) on public.elders to authenticated;
grant all on public.elders to service_role;
create policy own on public.elders for all to authenticated using (user_id = (select auth.uid()) and private.is_adult()) with check (user_id = (select auth.uid()) and private.is_adult());

-- Headquarters’ count by level includes the adults who joined.
create or replace function public.org_impact() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.has_perm('groups.manage') or private.has_perm('content.manage')) then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'groups', (select count(*) from public.groups where status = 'active'),
    'families', (select count(*) from public.families), 'children', (select count(*) from public.children),
    'active_members', (select count(*) from public.group_memberships where status = 'active'),
    'badges_awarded', (select count(*) from public.earned_badges),
    'pending_applications', (select count(*) from public.group_applications where status = 'pending'),
    'open_reports', (select count(*) from public.moderation_reports where status = 'open'),
    'service_hours', (select coalesce(sum(hours), 0) from public.service_submissions where status = 'approved'),
    'service_hours_year', (select coalesce(sum(hours), 0) from public.service_submissions where status = 'approved' and served_on >= date_trunc('year', now())),
    'forest_masters', (select count(*) from public.award_applications where status = 'awarded'),
    'by_level', (select coalesce(jsonb_agg(jsonb_build_object('name', l.name, 'count', case when l.audience = 'adult' then (select count(*) from public.elders) else (select count(*) from public.children c where c.level_id = l.id) end) order by l.id), '[]') from public.levels l),
    'by_category', (select coalesce(jsonb_agg(x), '[]') from (select category as name, sum(hours) as count from public.service_submissions where status = 'approved' group by 1 order by 2 desc) x));
end $$;
