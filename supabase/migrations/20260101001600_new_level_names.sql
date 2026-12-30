-- New level names and a mascot for each level. Grades 9 to 12 become one level, Forest Guardians, and pictures can be uploaded for levels and book covers.
-- Safe to run on a new database, where the starting content already has all of this. Words that somebody edited are never replaced, except for the names.
alter table public.levels add column mascot text not null default '', add column artwork_path text check (artwork_path ~ '^[0-9a-f-]{36}\.jpg$');
alter table public.guidebooks add column cover_path text check (cover_path ~ '^[0-9a-f-]{36}\.jpg$');
alter table public.badges add constraint badges_artwork_file check (artwork_path ~ '^[0-9a-f-]{36}\.jpg$');

-- Everyone in Forest Stewards moves to Forest Guardians. Nothing that belongs to a child is lost.
create function pg_temp.joined(l smallint[]) returns smallint[] language sql as $$ select case when 6 = any(l) then (select array_agg(distinct x order by x) from (select case n when 6 then 7 else n end::smallint x from unnest(l) n) y) else l end $$;
update public.children set level_id = 7 where level_id = 6;
update public.level_history set level_id = 7 where level_id = 6;
update public.groups set level_ids = pg_temp.joined(level_ids) where 6 = any(level_ids);
update public.group_applications set level_ids = pg_temp.joined(level_ids) where 6 = any(level_ids);
update public.events set level_ids = pg_temp.joined(level_ids) where 6 = any(level_ids);

update public.levels set name = 'Little Wildlings', slug = 'little-wildlings', motif = 'fox+rabbit+fawn', updated_at = '2026-12-30T14:30:11.790737+00:00', description = 'Little Wildlings come with a grown-up they trust. Two-year-olds splash, carry and point. Three-year-olds sort, sing and copy. Fours begin to plan, pretend and help. Nothing is hurried; the forest floor is the classroom and play is the lesson.', advancement_expectations = array['Joins group activities with growing comfort','Follows a simple outdoor boundary with an adult','Has taken part in activities from several pillars','Family and leader agree the child is ready for Meadow Seedlings'] where id = 1 and slug = 'littles' and name = 'Littles Wildlings';
update public.levels set name = 'Meadow Seedlings', motif = 'hedgehog', grades = 'Kindergarten and Grade 1', updated_at = '2026-12-30T14:30:11.790737+00:00', description = 'Meadow Seedlings are ready to belong to a circle. They ask why, invent games and want real jobs. We give them simple tools, short adventures and plenty of time to repeat what they love.' where id = 2 and slug = 'seedlings' and name = 'Seedlings';
update public.levels set name = 'Wildwood Explorers', motif = 'raccoon', grades = 'Grades 2 and 3', updated_at = '2026-12-30T14:30:11.790737+00:00', description = 'Wildwood Explorers have strong legs and stronger opinions. They can read a simple map, keep a journal and stay with a project across several meetings. Adventures lengthen, and so does trust.', leadership_opportunities = array['Lead a nature game','Buddy with a Meadow Seedling at a joint event'] where id = 3 and slug = 'explorers' and name = 'Forest Explorers';
update public.levels set name = 'Oakwood Pathfinders', motif = 'owl', grades = 'Grades 4 and 5', updated_at = '2026-12-30T14:30:11.790737+00:00', description = 'Oakwood Pathfinders like real tools, real responsibility and a fair amount of mud. They plan with adults, learn from mistakes and start teaching what they know.' where id = 4 and slug = 'pathfinders' and name = 'Pathfinders';
update public.levels set name = 'Wilderness Rangers', motif = 'wolf', grades = 'Grades 6–8', updated_at = '2026-12-30T14:30:11.790737+00:00', description = 'Wilderness Rangers are changing quickly, and the woods are a good place to do it. They choose projects that matter to them, test their endurance and discover that being trusted feels better than being managed.' where id = 5 and slug = 'rangers' and name = 'Woodland Rangers';
update public.levels set motif = 'bear', grades = 'Grades 9–12', min_age = 14, tagline = 'What you love, you look after.', updated_at = '2026-12-30T14:30:11.790737+00:00', description = 'Forest Guardians take on work with lasting consequences: a restored bank, a mentoring role, a season of growing for others. In grades 9 and 10 they choose a place and a craft to look after. In grades 11 and 12 they design their own challenges, guide others and may pursue the Forest Master Award, our highest youth achievement. Adults step back to the edge of the clearing, close enough to help.', practical_skills = array['Earn and maintain first aid certification','Manage a project budget','Manage household basics: food, money, repairs','Interview, write and present professionally','Pass on a craft'], outdoor_challenges = array['Plan and complete a multi-day trip with qualified adults','Navigate unfamiliar ground','Lead a safety briefing and low-impact travel','Prepare a full risk assessment for adult approval'], learning_objectives = array['Lead projects that answer real needs','Apply scientific and practical skills together','Work with community partners and speak to the public','Direct independent learning','Lead people of different ages and backgrounds','Reflect on values, vocation and community'], seasonal_activities = array['Spring: lead a planting day or present a capstone','Summer: assist at a younger group’s camp or guide an expedition team with qualified adults','Autumn: coordinate a food donation and host the Harvest Gathering','Winter: study, write, plan and mentor'], service_opportunities = array['Complete twenty hours of service in a year, and thirty in grades 11 and 12','Lead part of the Great Forest Project','Partner with a local organization','Create a project others can continue'], advancement_expectations = array['Has completed at least one Master-stage badge','Has led a service project and reported its results','Has mentored younger Wildlings with positive feedback','Completes a closing reflection and final presentation','Passes a lasting contribution to the group','Those seeking the Forest Master Award complete its full pathway'], leadership_opportunities = array['Assist leaders as a junior guide','Represent youth voices in group planning','Chair a planning team','Guide ceremonies and traditions'] where id = 7 and slug = 'guardians' and name = 'Forest Guardians' and grades = 'Grades 11 – 12';
update public.levels set motif = 'stag+crow', grades = 'Adults', updated_at = '2026-12-30T14:30:12.009746+00:00' where id = 8 and motif = 'lantern';
update public.levels l set mascot = v.m from (values (1, 'Fox, Rabbit and Deer'), (2, 'Hedgehog'), (3, 'Raccoon'), (4, 'Owl'), (5, 'Wolf'), (7, 'Bear'), (8, 'Stag and Crow')) v(id, m) where l.id = v.id;
update public.guidebooks set slug = replace(replace(slug, 'activity-littles', 'activity-little-wildlings'), 'littles-', 'little-wildlings-') where slug ~ '^littles-|^activity-littles$';

-- Badges and lesson plans.
update public.badges set level_ids = '{4,5,7}' where slug = 'animal-husbandry' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{4,5,7}' where slug = 'astronomy' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'backpacking-basics' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'basket-weaving' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'beekeeping-awareness' and level_ids = '{3,4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{2,3,4,5,7}' where slug = 'bird-watcher' and level_ids = '{2,3,4,5,6}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'campcraft' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'campfire-safety' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'candle-making' and level_ids = '{3,4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'chicken-keeper' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'communication' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{4,5,7}' where slug = 'community-builder' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'community-garden' and level_ids = '{2,3,4,5,6,7}';
update public.badges set level_ids = '{7}' where slug = 'community-project-leader' and level_ids = '{6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'conservation-champion' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'cpr-and-first-aid' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'ecology-explorer' and level_ids = '{5,6,7}';
update public.badges set max_age = 19, level_ids = '{4,5,7}' where slug = 'ecosystem-explorer' and level_ids = '{4,5,6}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'emergency-preparedness' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{7}' where slug = 'environmental-research' and level_ids = '{6,7}';
update public.badges set max_age = 19, level_ids = '{2,3,4,5,7}' where slug = 'fiber-arts' and level_ids = '{2,3,4,5,6}';
update public.badges set level_ids = '{5,7}' where slug = 'food-forest' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{4,5,7}' where slug = 'food-preservation' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'forest-ambassador' and level_ids = '{5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'forest-steward' and level_ids = '{3,4,5,6}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'fungi-awareness' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'giving-garden' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{4,5,7}' where slug = 'habitat-restoration' and level_ids = '{4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{2,3,4,5,7}' where slug = 'hand-sewing' and level_ids = '{2,3,4,5,6}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'hand-tools-and-workshop-safety' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'healthy-cooking' and level_ids = '{2,3,4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'herbal-garden' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'heritage-crafts' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'hiking-adventurer' and level_ids = '{2,3,4,5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'homesteading' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{4,5,7}' where slug = 'independent-explorer' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'knot-tying' and level_ids = '{2,3,4,5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'leadership' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'leather-craft' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'leave-no-trace' and level_ids = '{2,3,4,5,6,7}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'map-and-compass' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{7}' where slug = 'mentorship' and level_ids = '{6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'native-plants' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{4,5,7}' where slug = 'natural-building' and level_ids = '{4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'natural-dyes' and level_ids = '{3,4,5,6}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'natural-materials' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{4,5,7}' where slug = 'nature-chemistry' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'nature-journaling' and level_ids = '{2,3,4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'neighborhood-steward' and level_ids = '{3,4,5,6}';
update public.badges set max_age = 19, level_ids = '{2,3,4,5,7}' where slug = 'night-sky-explorer' and level_ids = '{2,3,4,5,6}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'outdoor-cooking' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{4,5,7}' where slug = 'outdoor-first-aid' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'outdoor-navigation' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{4,5,7}' where slug = 'personal-wellness' and level_ids = '{4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{2,3,4,5,7}' where slug = 'pollinator-garden' and level_ids = '{2,3,4,5,6}';
update public.badges set level_ids = '{4,5,7}' where slug = 'pollinator-researcher' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'pottery' and level_ids = '{2,3,4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'problem-solving' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{4,5,7}' where slug = 'project-planner' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{4,5,7}' where slug = 'responsible-decision-maker' and level_ids = '{4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'seed-saver' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{7}' where slug = 'service-leadership' and level_ids = '{6,7}';
update public.badges set max_age = 19, level_ids = '{2,3,4,5,7}' where slug = 'shelter-builder' and level_ids = '{2,3,4,5,6}';
update public.badges set level_ids = '{4,5,7}' where slug = 'soap-making' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'soil-science' and level_ids = '{5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'soil-scientist' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{4,5,7}' where slug = 'sustainable-living' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'traditional-cooking' and level_ids = '{2,3,4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'trail-cleanup' and level_ids = '{2,3,4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{4,5,7}' where slug = 'trailblazer' and level_ids = '{4,5,6}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'tree-planter' and level_ids = '{2,3,4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'vegetable-grower' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{4,5,7}' where slug = 'volunteer-champion' and level_ids = '{4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'water-protector' and level_ids = '{2,3,4,5,6,7}';
update public.badges set level_ids = '{2,3,4,5,7}' where slug = 'water-safety' and level_ids = '{2,3,4,5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'water-science' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{5,7}' where slug = 'weather-science' and level_ids = '{5,6,7}';
update public.badges set max_age = 19, level_ids = '{2,3,4,5,7}' where slug = 'weaving' and level_ids = '{2,3,4,5,6}';
update public.badges set level_ids = '{5,7}' where slug = 'wilderness-preparedness' and level_ids = '{5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'wildlife-conservation' and level_ids = '{5,6,7}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'wildlife-observation' and level_ids = '{3,4,5,6}';
update public.badges set max_age = 19, level_ids = '{3,4,5,7}' where slug = 'wildlife-protector' and level_ids = '{3,4,5,6}';
update public.badges set level_ids = '{3,4,5,7}' where slug = 'woodworking' and level_ids = '{3,4,5,6,7}';
update public.badges set level_ids = '{5,7}' where slug = 'young-mentor' and level_ids = '{5,6,7}';
update public.badges set level_ids = pg_temp.joined(level_ids) where 6 = any(level_ids);

update public.curriculum_activities set level_id = 7 where level_id = 6;
update public.traditions set description = 'Little Wildlings cross a log bridge while Forest Guardians plan an expedition. Each Wildling chooses a stretch goal with a leader, prepares for it, attempts it and reflects on it. Trying honestly counts as completion.' where slug = 'wildling-challenge' and description = 'Littles cross a log bridge while Guardians plan an expedition. Each Wildling chooses a stretch goal with a leader, prepares for it, attempts it and reflects on it. Trying honestly counts as completion.';
update public.research_sources set areas_informed = 'Farm and animal badges, Little Wildlings activities' where title = 'Ways to Stay Healthy Around Animals';

-- Books. The four Forest Stewards books are archived, not deleted: their chapters now open the Forest Guardians books.
update public.guidebooks set title = 'Wildwood Explorers Activity Booklet' where slug = 'activity-explorers' and title = 'Forest Explorers Activity Booklet' and summary = 'Field sheets, codes, tests and story starters for grades 2 and 3.';
update public.guidebooks set title = 'Forest Guardians Project and Capstone Booklet', summary = 'Study design, land care, budgets, capstone, expedition and handover pages for grades 9 to 12.' where slug = 'activity-guardians' and title = 'Forest Guardians Capstone Booklet' and summary = 'Capstone, expedition, portfolio and handover pages for grades 11 and 12.';
update public.guidebooks set title = 'Little Wildlings Activity Booklet' where slug = 'activity-little-wildlings' and title = 'Littles Activity Booklet' and summary = 'Big, simple pages for ages 2, 3 and 4 to color, count, match and scribble on.';
update public.guidebooks set title = 'Oakwood Pathfinders Activity Booklet' where slug = 'activity-pathfinders' and title = 'Pathfinders Activity Booklet' and summary = 'Navigation, science, planning and building sheets for grades 4 and 5.';
update public.guidebooks set title = 'Wilderness Rangers Field Booklet' where slug = 'activity-rangers' and title = 'Woodland Rangers Field Booklet' and summary = 'Data sheets, planning forms and reflection pages for grades 6 to 8.';
update public.guidebooks set title = 'Meadow Seedlings Activity Booklet' where slug = 'activity-seedlings' and title = 'Seedlings Activity Booklet' and summary = 'Hunts, drawing pages, first charts and puzzles for kindergarten and grade 1.';
update public.guidebooks set title = 'Wildwood Explorers Badge Workbook' where slug = 'explorers-badge-workbook' and title = 'Forest Explorers Badge Workbook' and summary = 'Every badge open to this level, with its requirements, a step-by-step lesson and space for evidence.';
update public.guidebooks set title = 'The Wildwood Explorers Guidebook', summary = 'Stories, lessons, projects and journal pages for grades 2 and 3.' where slug = 'explorers-guidebook' and title = 'The Forest Explorers Guidebook' and summary = 'Stories, lessons, projects and journal pages for grades 2 – 3.';
update public.guidebooks set title = 'Wildwood Explorers Leader Manual' where slug = 'explorers-leader-guide' and title = 'Forest Explorers Leader Manual' and summary = 'Twelve meeting plans, six full lessons, supplies, safety and badge assessment.';
update public.guidebooks set summary = 'Stories, lessons, projects and journal pages for grades 9–12.' where slug = 'guardians-guidebook' and title = 'The Forest Guardians Guidebook' and summary = 'Stories, lessons, projects and journal pages for grades 11 – 12.';
update public.guidebooks set summary = 'Twenty-four meeting plans, twelve full lessons, supplies, safety and badge assessment.' where slug = 'guardians-leader-guide' and title = 'Forest Guardians Leader Manual' and summary = 'Twelve meeting plans, six full lessons, supplies, safety and badge assessment.';
update public.guidebooks set summary = 'Observation sheets for Wildwood Explorers and Oakwood Pathfinders, with prompts for every season.' where slug = 'journal-field' and title = 'Wildling Field Journal' and summary = 'Observation sheets for Explorers and Pathfinders, with prompts for every season.';
update public.guidebooks set summary = 'Draw-first pages for Little Wildlings and Meadow Seedlings, with space for a grown-up to write.' where slug = 'journal-first' and title = 'My First Nature Journal' and summary = 'Draw-first pages for Littles and Seedlings, with space for a grown-up to write.';
update public.guidebooks set summary = 'Record sheets for Wilderness Rangers and Forest Guardians who keep long observations.' where slug = 'journal-naturalist' and title = 'Naturalist''s Notebook' and summary = 'Record sheets for Rangers, Stewards and Guardians who keep long observations.';
update public.guidebooks set title = 'Little Wildlings Badge Workbook' where slug = 'little-wildlings-badge-workbook' and title = 'Littles Wildlings Badge Workbook' and summary = 'Every badge open to this level, with its requirements, a step-by-step lesson and space for evidence.';
update public.guidebooks set title = 'The Little Wildlings Guidebook' where slug = 'little-wildlings-guidebook' and title = 'The Littles Wildlings Guidebook' and summary = 'Stories, lessons, projects and journal pages for ages 2, 3 and 4.';
update public.guidebooks set title = 'Little Wildlings Leader Manual' where slug = 'little-wildlings-leader-guide' and title = 'Littles Wildlings Leader Manual' and summary = 'Twelve meeting plans, six full lessons, supplies, safety and badge assessment.';
update public.guidebooks set title = 'Oakwood Pathfinders Badge Workbook' where slug = 'pathfinders-badge-workbook' and title = 'Pathfinders Badge Workbook' and summary = 'Every badge open to this level, with its requirements, a step-by-step lesson and space for evidence.';
update public.guidebooks set title = 'The Oakwood Pathfinders Guidebook', summary = 'Stories, lessons, projects and journal pages for grades 4 and 5.' where slug = 'pathfinders-guidebook' and title = 'The Pathfinders Guidebook' and summary = 'Stories, lessons, projects and journal pages for grades 4 – 5.';
update public.guidebooks set title = 'Oakwood Pathfinders Leader Manual' where slug = 'pathfinders-leader-guide' and title = 'Pathfinders Leader Manual' and summary = 'Twelve meeting plans, six full lessons, supplies, safety and badge assessment.';
update public.guidebooks set title = 'Wilderness Rangers Badge Workbook' where slug = 'rangers-badge-workbook' and title = 'Woodland Rangers Badge Workbook' and summary = 'Every badge open to this level, with its requirements, a step-by-step lesson and space for evidence.';
update public.guidebooks set title = 'The Wilderness Rangers Guidebook', summary = 'Stories, lessons, projects and journal pages for grades 6–8.' where slug = 'rangers-guidebook' and title = 'The Woodland Rangers Guidebook' and summary = 'Stories, lessons, projects and journal pages for grades 6 – 8.';
update public.guidebooks set title = 'Wilderness Rangers Leader Manual' where slug = 'rangers-leader-guide' and title = 'Woodland Rangers Leader Manual' and summary = 'Twelve meeting plans, six full lessons, supplies, safety and badge assessment.';
update public.guidebooks set title = 'Meadow Seedlings Badge Workbook' where slug = 'seedlings-badge-workbook' and title = 'Seedlings Badge Workbook' and summary = 'Every badge open to this level, with its requirements, a step-by-step lesson and space for evidence.';
update public.guidebooks set title = 'The Meadow Seedlings Guidebook', summary = 'Stories, lessons, projects and journal pages for kindergarten and grade 1.' where slug = 'seedlings-guidebook' and title = 'The Seedlings Guidebook' and summary = 'Stories, lessons, projects and journal pages for Kindergarten – Grade 1.';
update public.guidebooks set title = 'Meadow Seedlings Leader Manual' where slug = 'seedlings-leader-guide' and title = 'Seedlings Leader Manual' and summary = 'Twelve meeting plans, six full lessons, supplies, safety and badge assessment.';
update public.guidebooks set status = 'retired', level_id = 7 where level_id = 6;
update public.guidebook_sections s set title = v.title, body = v.body from (values
('activity-guardians',1,'0c97bc714c9fb8321d22f8c05327247e','Study design','Question: ______________________________
What I expect, and why:
~lines 2
What would prove me wrong:
~lines 2
~table What I measure|How|How often|What could mislead me x5'),
('activity-guardians',2,'fa1439425ff75d05e384247a651d7c2f','Field data','~table Date|Time|Site|Conditions|Reading|Notes x14'),
('activity-guardians',3,'dcb62b14afbc28331cc1a69851761268','Site baseline','Place: ______________________ Permission from: ______________________
~box Site map with photo points marked 260
~table Feature|Measurement now|Goal|Method x6'),
('activity-guardians',4,'8c6acbbbc0b815616cbbb9b004b0f66f','Risk and benefit','~table Hazard|Likelihood|Severity|Control|Benefit|Signed x7'),
('activity-guardians',5,'3afad854649d0f09d7495d6d410ef8a0','Two sides','Issue: ______________________________
Strongest case for one side, in words its supporters would accept:
~lines 5
Strongest case for the other:
~lines 5
What would change my mind:
~lines 2'),
('activity-guardians',6,'001d37960f81377e87ce643c3d4f3fe3','Budget','~table Item|Planned|Actual|Receipt x9
Checked by: ______________________'),
('activity-guardians',7,'917e5be60e319646b5676001c0ac2cc5','Meeting record','Purpose: ______________________________
~table Decision|Who|By when x5
Who had not spoken, and what did I do about it?
~lines 2'),
('activity-guardians',8,'c6477dbabcb9b74e2b405d4501fd844e','Craft portfolio page','Object: ______________________ Material: ______________________
~box Sketch or photograph 220
What failed first, and what I changed:
~lines 3'),
('activity-guardians',9,'40b0cb8b4dd6edafb0ba42aff41a3ab5','Partner feedback','Ask someone you served. Write their words, not yours.
What was useful?
~lines 2
What was not?
~lines 2
What should happen next?
~lines 2'),
('activity-guardians',10,'5268748529115add105b56386165676e','Interviews','Hold these with an adult''s knowledge and in open settings.
~table Person and role|What they said they need|What they warned me about x5'),
('ceremony-book',4,'60ee1d4d19960eb59e985d14a8f080c9','Words for each crossing','**To Meadow Seedlings:** "You learned to go out. Now you will learn to grow."
**To Wildwood Explorers:** "You asked what it was. Now you will ask how it works."
**To Oakwood Pathfinders:** "You followed the trail. Now you will help to find it."
**To Wilderness Rangers:** "You found the way. Now you will find out who you are along it."
**To Forest Guardians:** "You grew strong. Now something needs your strength. Look after a place, and then look after the people who will do it next."
**Completing the path:** "The path does not end here. It goes on without a sign. Take the lantern."'),
('explorers-guidebook',2,'1c4573fa23b1b08f2a895aa31bc0b56f','Welcome, Wildwood Explorers','Follow the question off the porch.

Wildwood Explorers have strong legs and stronger opinions. They can read a simple map, keep a journal and stay with a project across several meetings. Adventures lengthen, and so does trust.

### The Explorer''s kit
You are old enough to look after real tools: a hand lens, a notebook, a ruler and a compass. Write your name on them. Clean them. An Explorer who loses a lens learns to retrace steps, which is a useful skill too.
### How Explorers find out
1. Notice something.
2. Ask a question you could answer by looking.
3. Guess, and say why.
4. Look carefully, more than once.
5. Write what happened, even when your guess was wrong.'),
('explorers-guidebook',16,'d43c9d8ac20f95e6244004febf657592','Looking back','Which question are you still carrying? What would you show a new Explorer first?

### Looking back
- What question are you still carrying?
- Which badge surprised you?
- When were you a good teammate, and when was it hard?
~lines 6
### Ready for Oakwood Pathfinders?
[ ] I keep notes that someone else could understand.
[ ] I can turn a map to match the land.
[ ] I use hand tools safely and put them away clean.
[ ] I have earned badges from at least four pillars.
[ ] I finished a project that took more than a month.
[ ] I have helped a younger Wildling.'),
('explorers-leader-guide',2,'6cd89083a56eed09744e318788302dde','How to teach this level','Wildwood Explorers have strong legs and stronger opinions. They can read a simple map, keep a journal and stay with a project across several meetings. Adventures lengthen, and so does trust.

Begin with free exploration, offer one clear invitation, then step back. Notice what holds attention and build the next meeting from it.

### Managing the group
Aim for about one adult to six children, plus one free adult. Teach tool rules before tools appear, and count sharp things out and in. Let children repair their own mistakes when it is safe.
! These ratios are our planning advice. Follow the law, your insurer or your site where they ask for more adults.'),
('guardians-guidebook',1,'f842c6377f622e9d8ee0baa63483c0b4','Two stories to begin','Beyond the last fence lies the Ancient Forest. No map holds all of it, because it grows a little whenever someone learns to look. The Wildling Path runs through it, and the Woodland Keepers tend the way: Bramble the badger, who mends things; Wren Tamsin, who remembers every song; Old Alder, a tree who speaks so slowly that most people only hear the wind; Fennimore the fox, who asks better questions than he answers; and Marl the toad, who knows what is happening underground. In a hollow at the center rests the Forest Journal. Its pages are blank until someone has something true to add.

Old Alder lost a great limb in the ice storm. Linden came each week with a saw, a book and too many worries. “Will you be all right?” Linden asked. It took Alder until spring to answer. By then there were woodpeckers in the hollow, mushrooms on the fallen limb and forty seedlings in the new light. “I am not one thing,” said Alder. “Look after all of it.”

### What Alder Kept

After the ice storm, the valley had opinions about Old Alder.

The council of farmers said a tree with a limb that size on the ground was a danger to anybody underneath, and they were not wrong. The beekeeper said the hollow in the trunk held the last wild colony on the river, and she was not wrong either. Someone had already painted an orange X on the bark.

Linden, who had been coming every week for two years with a notebook and too many worries, was asked to speak for the tree. It seemed a ridiculous thing to be asked. "I''m sixteen," Linden said. "I''ll just say I love it, and they''ll be kind to me, and then they''ll cut it down."

"Then do not say you love it," said Fennimore. "They will see that. Tell them what you know."

So Linden went back through the notebook. There were forty-one kinds of moss, beetle and bird. There was the lean of the trunk, measured with a string and a stone every new moon, and it had not changed by the width of a finger. There was also, on a page Linden had wanted to skip, a drawing of a crack in the second limb over the footpath, longer in March than it had been in January.

At the meeting Linden read out all of it, including the crack.

There was a silence. "You didn''t have to tell us that," said the oldest farmer.

"You would have been standing under it," said Linden.

They argued until the lamps burned low. In the end they moved the footpath by twenty steps, took down the cracked limb with ropes and care, and left the great trunk standing with its bees. Nobody got all they came for. The beekeeper thought the path was still too near. The farmer thought it was a great fuss over a tree.

In April there were woodpeckers in the scar and oyster mushrooms along the fallen limb. Linden sat against the bark, tired in a way that felt earned.

"Will you be all right?" Linden asked.

The answer took until June. It was not in words. It was a green shoot, straight as a pencil, coming up from the root.

> What did honesty cost Linden? What did it buy?

The lantern was lighter than Ash had expected. For years it had gone ahead, carried by someone taller. Now a small hand tugged at Ash’s sleeve. “Do you know the way?” Ash thought of wrong turns, wet matches, the goat on the bridge. “I know how to find it,” said Ash. “Do you want to help?” The Forest Journal lay open to a clean page. Behind them, the path filled with little lights.

### The One Who Carried the Lantern

On the last night, Ash was given the lantern, and it was the wrong one.

It should have been the brass one, dented at the base, that had gone ahead of the line for as long as anyone could remember. Ash had followed it at four, holding a grandmother''s finger. Ash had followed it at nine, bored and pretending not to be, and at fourteen, on a cold night after the fog, unable to say what it meant to see it bobbing there. This was a plain tin lantern with a new wick.

"Where''s the old one?" Ash asked.

"Gone to the coast with Rowan," said Bramble. "She''s started a group there."

"But I wanted—" Ash stopped, because it was a childish thing to say, and then said it anyway. "I wanted to carry that one."

"I know," said Bramble, who was grey now around the ears. "So did Rowan. She got a clay one with a crack in it."

There were thirty-one children in the line. The smallest had been put directly behind Ash, a serious person of four in someone else''s boots.

They walked. Ash had rehearsed some things to say, about courage and the seasons, and found that they had blown away. What came instead was small and useful. Mind the root here. Hold the rail, it''s lower on the left. Listen, that''s only the owl. At the bridge Ash stopped without deciding to and counted, touching each shoulder as it passed. Thirty-one.

Halfway across the dark meadow the new lantern guttered in the wind and went out.

No one screamed. The line stood still. Ash felt thirty-one people wait to find out how frightened they should be, and understood, all at once, that this was what the grown-ups had been carrying all that time. It had never been the light.

"Well," said Ash. "Now we can see the stars."

And they could. They stood with their heads back until their necks ached. Then a hand found Ash''s sleeve.

"Do you know the way?" said the small serious voice.

Ash thought of wrong turns and wet matches, of the goat on the bridge, of a cairn eleven steps away in the fog. "I know how to find it," Ash said. "Do you want to help?"

The child considered this. Then the child took hold of the dead lantern by the other side of its handle, and they went on together, carrying it between them.

> Write the next page. Who is holding the lantern now?'),
('guardians-guidebook',2,'abe1ca4603695582a6e5c09e8a1ec594','Welcome, Forest Guardians','What you love, you look after.

Forest Guardians take on work with lasting consequences: a restored bank, a mentoring role, a season of growing for others. In grades 9 and 10 they choose a place and a craft to look after. In grades 11 and 12 they design their own challenges, guide others and may pursue the Forest Master Award, our highest youth achievement. Adults step back to the edge of the clearing, close enough to help.

### Your first two years
A Guardian looks after something that belongs to more people than themselves, including people not born yet. You will choose one place, one craft and one group of people to look after for two years. Choose slowly.
### Working agreement
Write an agreement with your leader: what you will take on, how often, what support you need, and how either of you can say it is not working.
~lines 3
### Your last two years
You know the way by now. Grades 11 and 12 are for depth: one capstone, one craft, one community, and the slow business of handing things over. Not everyone goes for the Forest Master Award, and it is not the measure of your time here. It is one door among several.
### An outline for the last two years
- **First autumn:** listen, visit and choose. Begin your portfolio.
- **First winter:** research and a written proposal.
- **Spring and summer:** pilot, fix and build.
- **Second autumn:** finish and measure.
- **Second winter:** hand over, write up and present.
- **Last spring:** teach the next person, and say thank you.'),
('guardians-guidebook',3,'5b2f6d1925ee6d6e2b92dfaa9d704e54','Our way of walking','Stewardship means caring for something you do not own and may not see finished. It asks for skill, humility and the habit of coming back.

By now the philosophy is yours to test. Keep what has proved true. Question what has not. Then say it in words a Meadow Seedling could understand.'),
('guardians-guidebook',4,'98536deec0bee93ec04b932c829df510','Promises we try to keep','I listen to land and community before I act. I share credit. I use my influence carefully.

I serve before I lead. I tell the truth kindly. I make room for the next person on the path.'),
('guardians-guidebook',5,'759fb3ae852e9b4aabbe2844054bfcc8','Nature study','Design a field study with a clear question, repeatable method and honest limits. Ask someone with experience to review it before you begin.

Become the local expert on one small thing. Find older records if you can, add your own and leave the set in good order for someone else.

> For grades 9 and 10
### Lesson 1: A question worth a season
A field study needs a question you can answer with what you have. "Is the river healthy?" is too big. "Do more insect families live in the shaded reach than the open one?" will do.
Write: the question, what you expect and why, what you will measure, where, how often and what could mislead you. Show it to somebody who will argue with it.
### Lesson 2: Variables and honesty
Say you find more bees on a sunny day. Is it the sun, the warmth or the hour? Record all three. Decide beforehand what result would prove you wrong. Report every session, including the ones that spoil the pattern.
~table Date|Time|Temperature|Cloud|Count x8
### Lesson 3: How land remembers
Old walls in the woods, a line of apple trees, a dip where a cellar was: land keeps records. Compare an old map or aerial photograph with today. Find out who lived there before the map was drawn, and learn about them from sources written by their own descendants wherever you can. Many Indigenous nations are still caring for these lands today.
### Lesson 4: Competing goods
A beaver dam makes wetland and floods a road. A prescribed fire helps oaks and fills a valley with smoke. Take one local conflict. Write the best case for two sides, so fairly that each would nod. Only then write your own view.
> For grades 11 and 12
### Lesson 5: Long data
Find a dataset about your region that spans at least twenty years, such as bird counts, stream flow or first frost. Plot it. Mark what you would have concluded from any five years alone. Then explain in plain words what the whole record supports, and what it cannot tell you.
### Lesson 6: Read a study
Choose one published study on a local issue. Answer: Who paid for it? What did they measure? How many, and for how long? What did they not claim? How does a news story about it differ?
~lines 6
### Lesson 7: Systems
Draw a system you care about with its flows and feedbacks. A **reinforcing** loop runs away with itself, like erosion that leaves less root to hold more soil. A **balancing** loop settles, like predators and prey. Mark the place where a small push might matter. Mark where a push could backfire.
### Lesson 8: Teach the hollow log
Take a group of younger Wildlings to one log. Ask only questions for twenty minutes. Afterward write what they saw that you had stopped seeing.'),
('guardians-guidebook',6,'a3c96d8e445effee4d194eac483c8a9d','Through the seasons','Coordinate one seasonal event for your group. Leave notes so next year’s team starts ahead.

Mark each solstice and equinox with quiet time outdoors in an agreed safe area. Write one page. Read all four at the end of the year.

> For grades 9 and 10
### Spring: plant for the year you turn thirty
Choose a native tree suited to the site. Dig wide, not deep. Find the flare where the trunk meets the roots and keep it at ground level. Water weekly through two summers. Mulch in a ring with a gap around the trunk.
### Summer: a management walk
Walk your place with its owner or manager. Ask what they are aiming for, what they have tried and what they would stop doing. Write a one-page plan with three priorities and the reason for each.
### Autumn: a harvest supper
Cook for people who grew, taught or helped. Print where every ingredient came from. Leave one empty chair at the table for whoever turns up.
### Winter: learn from a master
Spend five sessions with somebody who has practiced a craft for decades. Sweep the floor. Ask what they wish beginners knew. Write down their exact words and ask before you share them.
> For grades 11 and 12
### Spring: the Letter to the Path
Write to a Wildling who will begin the year you leave. Tell them one thing that was hard, one that was funny and one that you hope is still there. Seal it. Your leader will keep it.
### Summer: an expedition
Plan three days or more with qualified leaders. You write the route, menu, budget, risk assessment and communication plan. They check it, change it and hold the final say. Lead one day. Follow well on the others.
### Autumn: hand something over
Choose a role you hold. Write down how it works, including the parts you do without thinking. Do it together twice. Watch twice. Then be somewhere else.
### Winter: the quiet audit
Read your old journals in one sitting. Mark what you kept returning to. That is probably worth more attention than your list of achievements.'),
('guardians-guidebook',7,'c4019efabdfab860419d5648e8d97d0c','Outdoor exploration','Learn from qualified adults how to judge weather, water and terrain. Practice leading from the back, where you can see everyone.

Design a journey with purpose. Write the risk assessment, have it approved by a qualified adult and hold a review afterward that includes what nearly went wrong.

> For grades 9 and 10
### Lead from the back
The best view of a group is from behind it. Put a steady walker in front, set the pace to the slowest, and count heads at every stop. When someone struggles, change the plan before you change the person.
### Risk and benefit
For each activity write: what could cause harm, how likely, how bad, what we do about it, and **why it is worth doing**. If you cannot fill in the last column, do not do it. If you cannot control the first, do not do it either. A qualified leader signs before you go.
~table Hazard|Likely?|Serious?|What we do|Why it is worth it x5
### Emergencies: the first five minutes
1. Stop. Is the scene safe for you?
2. Check the person. Call to them.
3. Send for help: who, what, where and how many.
4. Give the care you are trained to give, and no more.
5. Keep them warm, keep talking and write down times.
Take a certified first aid course. This page is not one.
> For grades 11 and 12
### Judgment
Skills can be taught in a weekend. Judgment comes from decisions you look back on. After every trip, write one close call, one good call and one thing that was only luck. Share it with the group. Luck that goes unnoticed turns into habit.
### Expedition checklist
[ ] Route, bail-out points and a turnaround for each day
[ ] Permits, land rules and fire restrictions
[ ] Weather plan and a decision-maker for weather
[ ] Medical forms with the qualified leader, and trained first aiders
[ ] Water sources and treatment
[ ] Communication plan and a contact at home
[ ] Menu, allergies and spare food
[ ] Group gear checked by hand
### If a leader is hurt
Agree beforehand who takes charge, where the plan is kept and who calls. Practice it once. A plan nobody has tried is a wish.'),
('guardians-guidebook',8,'60393c2f45dea525293ec1e78057a21c','Useful every day','Run a project budget. Cook for a group. Teach someone a skill without taking it out of their hands.

Practice the ordinary arts of independence: a week of meals, a simple budget, a difficult phone call, a mended coat and rest.

> For grades 9 and 10
### Run a useful meeting
Send the purpose ahead. Begin on time. Hear from everyone once before anyone twice. Write each decision with a name and a date. End early if you can.
### A budget somebody can check
List income and costs, with receipts. Separate what is promised from what has arrived. Let another person check the sums. Adults hold the money and sign for it.
### Look after your energy
Say no to something each term so your yes means more. Notice the signs that you are overdoing it: short temper, poor sleep, dread. Tell your leader before you drop something, not after.
> For grades 11 and 12
### A place of your own
Before you leave home, be able to: read a lease and ask about what you do not understand; cook ten meals; compare the full cost of a loan, not the monthly payment; book your own appointments; keep important papers safe; and patch, unclog and tighten.
[ ] I have practiced each of these with an adult who has done it.
### Say what you did
Turn your Wildling years into plain statements: what was needed, what you did and what changed. "Led a crew of eight that planted sixty trees; fifty-one were alive after a year." Numbers help. So does saying "we."
### Ask for help early
Keep a list of five people you could call about work, health, money, friendship or a dark night. Tell them they are on it.'),
('guardians-guidebook',9,'606719020be82aa690c1b794819d247f','Things made by hand','Find a person who practices an old skill. Learn, credit them and record what they tell you, with permission.

Make something worthy of being handed down. Include a note about how it was made and how to repair it.

> For grades 9 and 10
### Mortise and tenon
Mark both pieces from the same face. Cut the mortise first, then fit the tenon to it, because it is easier to shave a tongue than to shrink a hole. Test it dry. It should slide home with hand pressure and lift the other piece with it. Add a wooden peg for a joint that needs no glue.
### Weave with intent
Design a cloth or basket for one named use. Choose the fiber for that use, sample it, wash the sample, and change the design. Keep the failed samples with a note. They are the lesson.
### Document a tradition
Record a craft from your community: materials, tools, steps, words, songs, and the names of those who taught it. Ask who may see the record. Some knowledge is not yours to publish.
> For grades 11 and 12
### Heirloom
Make one thing meant to outlast you. Choose sound material and joints that can be repaired. Sign and date it somewhere hidden. Write a care card that says what it is made of and how to mend it. Give it to someone, or put it to use.
### Teach the hand
Teach your craft to a beginner in four sessions: watch me, do it with me, do it while I watch, do it alone. Notice which step you rush. Rewrite your instructions with what they taught you.'),
('guardians-guidebook',10,'ef9430f78a35f49fbb5ca6c8a5877ebf','Garden and farm','Grow for others. Ask a food pantry what is useful before you plant it.

Design a growing space that will feed people after you leave. Choose at least one plant that takes years to bear.

> For grades 9 and 10
### Close a loop
Draw everything that comes into a garden or farm and everything that leaves. Seed, water, feed, fuel and packaging come in. Food, waste and runoff go out. Find one thing leaving that could be used again, and set up the exchange.
### Save true seed
Beans, peas, lettuce and tomatoes mostly pollinate themselves and usually come true. Squash and corn cross easily with neighbors, so they need distance or hand pollination. Save from at least six plants, not only the best one, to keep variety in the line.
### The economics of an egg
Work out what one dozen eggs costs you: birds, feed, bedding, housing spread over its life, and your hours at a fair wage. Compare it with the shop. Discuss what the shop price leaves out.
> For grades 11 and 12
### Design for decades
Draw a site as it stands: sun, shade, slope, water, wind, soil, paths and habits. Watch it for as many months as you can. Then design in layers, from canopy trees through shrubs and herbs to roots and vines. Draw it at one, five and twenty years. Name who will prune it.
### A livelihood on paper
Interview two people who grow food or keep animals for a living. Build a one-year budget for a small enterprise with real local prices. Include your own pay. Change the harvest by a third in either direction and see if it stands.'),
('guardians-guidebook',11,'2d5bb999146fba29399e5724db60ef72','Caring for wild places','Work with a land manager on a real need. Measure before and after. Report honestly, including what did not grow.

Lead or complete stewardship that includes a plan for the next three years and people ready to carry it.

> For grades 9 and 10
### Two-year care plan
Place: ____________________  Owner or manager: ____________________
What it is like now, with measurements:
~lines 3
What it should be like in two years:
~lines 2
What we will do each season, and who:
~table Season|Work|Who|How we will know x4
> For grades 11 and 12
### Leave it cared for
Your place needs a next steward. Give them a map, a calendar, your measurements, the keys, the contacts and your list of mistakes. Introduce them to the owner in person. Go back once in a year, and not to check up.'),
('guardians-guidebook',12,'d02954c83bd23349a32116b0e3f56dd0','Helping our community','Aim for twenty hours. Lead part of a project with a partner organization and thank your team by name.

Aim for thirty hours. Build something that no longer needs you.

> For grades 9 and 10
### Build with, not for
Before you begin, write down who asked for this. If the answer is nobody, go back and listen. Put someone from the community in charge of something real. Plan how the work will continue when you are gone, or plan for it to end well.
> For grades 11 and 12
### From volunteer to neighbor
You may move away soon. Wherever you land, learn five names, find out what is already being done, and carry chairs for a while before suggesting anything.'),
('guardians-guidebook',13,'2dbfee81a76fadee32259b6c91b8b20c','Badges on this path','Take one badge to Master stage. Master means you can apply it independently, complete a project or teach it.

Review your badges as a whole. What story do they tell? The Forest Master pathway asks for breadth, depth and three Master-stage badges.'),
('guardians-guidebook',14,'ac2e45b6de74b84f28bde21f9f4b7690','Challenges and projects','Solve one practical problem at your meeting place with a budget, a team and a deadline.

Begin your capstone with a question: what would be missed if it were gone? Build, protect or teach that.

> For grades 9 and 10
### The Halfway Challenge
- Carry out a season-long field study and present it to people who can use it.
- Restore one degraded place under guidance and monitor it.
- Lead a younger level''s program for a season with leaders present.
- Produce a body of work in one craft and show it.
~lines 6
> For grades 11 and 12
### Capstone workbook
**The need.** Who told you about it, and what did they say?
~lines 3
**The aim.** One sentence that could turn out to be false.
~lines 2
**Partners.** Who must agree, who will help and who might object?
~lines 3
**Plan.**
~table Step|Who|By when|Cost x7
**Safety and permission.** What needs a qualified adult''s signature?
~lines 3
**Measure.** How will you know, and when will you look?
~lines 2
**Handover.** Who keeps it going, and what do they need from you?
~lines 3
### The Guardian Challenge
If the capstone is not your road, choose one: an expedition you help to lead, a year of steady service in one place, a finished masterwork or a season running a younger level''s program with its leaders.'),
('guardians-guidebook',15,'240b185af0e39c7145658c291d3cad35','Journal prompts','What are you caring for that will outlast this year? What has cared for you?

Write to the youngest Wildling in your group, to be opened when they are your age.

> For grades 9 and 10
1. What does this place need from you that you do not want to give?
2. Record a conversation with someone you disagree with. Begin with what they got right.
3. What evidence would change your mind about something you care about?
4. Trace one thing you own back to the ground it came from.
5. Describe a failure to someone you respect.
6. What did you leave better this month? How do you know?
7. Who taught you to care? Write to them.
8. Draw the same square foot of ground every week for two months.
~lines 11
> For grades 11 and 12
1. What do you want to be trusted with?
2. Describe a day in your life ten years from now, hour by hour. Which parts are borrowed from someone else''s dream?
3. What did you quit that you were right to quit?
4. What do you owe, and to whom?
5. Write the instructions you wish someone had given you at twelve.
6. What have you loved long enough to be bored by, and still love?
7. Which of your opinions have you never tested?
8. Go to your first sit spot. Write for an hour.
~lines 12'),
('guardians-guidebook',16,'5cd9737b20df3a595526dd6ec72631af','Looking back','Where did you use your influence well? Where will you listen more?

What are you taking with you, and what are you leaving on the path for others?

> For grades 9 and 10
### Halfway: looking back
- What did your place teach you?
- When did you lead by getting out of the way?
- What would you do differently with the first year?
~lines 8
### Ready for the last two years?
[ ] I have cared for one place for at least a year and can show the change.
[ ] I have completed a study or craft portfolio.
[ ] I hold badges from all six pillars, with at least two at Master.
[ ] I have mentored younger Wildlings in open, supervised settings.
[ ] I have a first idea for a capstone that somebody else needs.
> For grades 11 and 12
### Closing the book
- What did you carry that you can now put down?
- What will you carry on?
- Who holds the lantern next?
~lines 9
### Completing the path
[ ] I have finished a capstone or the Guardian Challenge and measured what it did.
[ ] I have handed over at least one responsibility properly.
[ ] I have mentored younger Wildlings through a full season with leaders present.
[ ] My portfolio tells the truth, including what did not work.
[ ] I have thanked the people who walked with me.
[ ] I have written my Letter to the Path.'),
('guardians-leader-guide',1,'a5e946171a3ace27a59cf015feac77c6','What we hope children learn','- Lead projects that answer real needs
- Apply scientific and practical skills together
- Work with community partners and speak to the public
- Direct independent learning
- Lead people of different ages and backgrounds
- Reflect on values, vocation and community

These aims are broad on purpose. Choose one or two for a meeting and notice them well.'),
('guardians-leader-guide',2,'6a119e7864b6ae78889d385ca07932d0','How to teach this level','Forest Guardians take on work with lasting consequences: a restored bank, a mentoring role, a season of growing for others. In grades 9 and 10 they choose a place and a craft to look after. In grades 11 and 12 they design their own challenges, guide others and may pursue the Forest Master Award, our highest youth achievement. Adults step back to the edge of the clearing, close enough to help.

Begin with free exploration, offer one clear invitation, then step back. Notice what holds attention and build the next meeting from it.

### Managing the group
**Grades 9 and 10.** Young people may lead activities, but screened adults keep responsibility and stay present. Agree sign-off points for tools, travel, money and contact with the public.

**Grades 11 and 12.** Protect time and wellbeing. Check workload against school and jobs. A Forest Guardian over eighteen is an adult for safeguarding and needs screening before helping with children.
! These ratios are our planning advice. Follow the law, your insurer or your site where they ask for more adults.'),
('guardians-leader-guide',3,'7fdce81f25aa2f5802d8caf6fe2267eb','Shape of a meeting','A meeting at this level lasts about 180 minutes.
1. **Arrive and explore, 15 minutes.** Free play inside the boundary while adults greet families and check medical notes.
2. **Opening circle, 25 minutes.** A greeting, the plan, and the safety signal.
3. **Main work, 95 minutes.** One activity, with a quieter choice beside it.
4. **Closing circle, 30 minutes.** Snack, one question, one thank-you.
5. **Leave no trace, 15 minutes.** Count tools, sweep the site and hand over to families.

Twenty-four meetings follow, six to a season, so members can go two years without a repeat. The first three in each season suit grades 9 and 10, and the last three suit grades 11 and 12, but mix them as your group needs. Meeting more often? Repeat each one with its harder or easier version and use the lesson plans in between. Children enjoy the second time more.'),
('guardians-leader-guide',5,'bf66fffb6cb08dd6e3a7b516684876c5','Supplies for the year','[ ] Activity box
[ ] Adults
[ ] Agenda template
[ ] Badges
[ ] Bills
[ ] Blank tables
[ ] Blankets
[ ] Budget
[ ] Calendar
[ ] Camera
[ ] Capstone outline
[ ] Case brief from two sources
[ ] Consent notes
[ ] Contact list
[ ] Craft materials
[ ] Crates
[ ] Critique cards
[ ] Display board
[ ] Displays
[ ] Drawing tools
[ ] Envelopes
[ ] Feedback cards
[ ] Fibers
[ ] Field kit
[ ] First aid
[ ] First aid kit
[ ] Food-safety notes
[ ] Forms
[ ] Garden space
[ ] Guards
[ ] Guest
[ ] Head-count plan
[ ] Interview guide
[ ] Journal
[ ] Keys and contacts list
[ ] Land contacts
[ ] Lantern
[ ] Leaders present
[ ] Listeners
[ ] Loan comparison
[ ] Long paper
[ ] Looms
[ ] Map
[ ] Maps
[ ] Materials
[ ] Materials for chosen craft
[ ] Method template
[ ] Mulch
[ ] Native trees
[ ] Notebook
[ ] Objects
[ ] Old journals
[ ] Old maps or photos
[ ] One news story
[ ] One published paper
[ ] Paper
[ ] Planned outing
[ ] Plant references
[ ] Portfolios
[ ] Project folders
[ ] Project records
[ ] Proposal sheet
[ ] Qualified leader
[ ] Question notebook
[ ] Quiet outdoor place
[ ] Radio or whistle
[ ] Recent maps
[ ] Recorder with permission
[ ] Recording permission form
[ ] Reference guides
[ ] Report template
[ ] Role notes
[ ] Route
[ ] Route plan
[ ] Sample cards
[ ] Sample lease
[ ] Scale
[ ] Scales
[ ] Seed
[ ] Site map
[ ] Site survey
[ ] Sources
[ ] Spades
[ ] Sticky notes
[ ] Sun chart
[ ] Survey sheets
[ ] Timer
[ ] Tracing paper
[ ] Training scenes
[ ] Transport boxes
[ ] Visitors
[ ] Watering plan'),
('guardians-leader-guide',6,'85310c7cf5ba5fe183548f985347c3fa','Autumn meeting plans','### Choose Your Place
**Aim:** Commit to a stewardship site.
**Materials:** Maps, land contacts, camera.
**Supports badge:** Forest Steward.
1. **Opening circle, 25 minutes.** Tell the story of a place that raised you.
2. **Main work, 95 minutes.** Visit two candidate places.
3. Interview the manager about priorities.
4. Photograph from fixed points and measure.
5. Write the working agreement.
6. **Closing circle, 30 minutes.** Ask: What does this place already do well?
**Easier:** Join an existing project. **Harder:** Write a baseline report.

### Fair to Both Sides
**Aim:** Hold a hard conversation.
**Materials:** Case brief from two sources.
**Supports badge:** Conservation Champion.
1. **Opening circle, 25 minutes.** Argue for something silly you do not believe.
2. **Main work, 95 minutes.** Read a local land-use conflict.
3. Draw each side''s strongest case.
4. Check with someone who holds that view.
5. Only then state your own.
6. **Closing circle, 30 minutes.** Ask: What did they get right?
**Easier:** Use a summary. **Harder:** Invite two guests.

### A Row for Others
**Aim:** Harvest and share.
**Materials:** Crates, scales, food-safety notes.
**Supports badge:** Giving Garden.
1. **Opening circle, 25 minutes.** Taste a crop at three stages after an allergy check.
2. **Main work, 95 minutes.** Confirm what the pantry can take.
3. Harvest, cool and pack cleanly.
4. Weigh and record.
5. Deliver and listen.
6. **Closing circle, 30 minutes.** Ask: What did the pantry need that we did not grow?
**Easier:** Weigh and label. **Harder:** Plan next year''s crop.

### Long View
**Aim:** Look back to choose ahead.
**Materials:** Old journals, long paper.
**Supports badge:** Independent Explorer.
1. **Opening circle, 25 minutes.** Bring one object from an earlier level.
2. **Main work, 95 minutes.** Draw your path with turning points.
3. Circle what keeps returning.
4. Name what you want to be trusted with.
5. Share it with one person.
6. **Closing circle, 30 minutes.** Ask: What are you ready to stop doing?
**Easier:** Talk it through. **Harder:** Interview someone who knew you then.

### Ask Before You Build
**Aim:** Find a real need.
**Materials:** Interview guide, consent notes, adults.
**Supports badge:** Community Project Leader.
1. **Opening circle, 25 minutes.** Read a story of a project that failed kindly.
2. **Main work, 95 minutes.** List who is affected.
3. Hold three supervised interviews.
4. Write their words before your ideas.
5. Decide whether you are the right person to help.
6. **Closing circle, 30 minutes.** Ask: What did they ask you not to do?
**Easier:** Interview one person. **Harder:** Map the stakeholders.

### Capstone Proposal
**Aim:** Write a plan others can judge.
**Materials:** Proposal sheet, calendar, budget.
**Supports badge:** Project Planner.
1. **Opening circle, 25 minutes.** Pitch in one breath.
2. **Main work, 95 minutes.** Write aim, partners, steps, cost and measure.
3. Mark what needs a qualified adult.
4. Present to two critics.
5. Revise and gain approval.
6. **Closing circle, 30 minutes.** Ask: Which assumption worries you most?
**Easier:** Use the workbook prompts. **Harder:** Add a pilot stage.'),
('guardians-leader-guide',7,'9ff6ac917c81758743d2ccb26aa6ecf9','Winter meeting plans','### Craft Lineage
**Aim:** Learn from a practitioner.
**Materials:** Guest, recording permission form, materials.
**Supports badge:** Heritage Crafts.
1. **Opening circle, 25 minutes.** Trace who taught you something and who taught them.
2. **Main work, 95 minutes.** Welcome the guest and ask before recording.
3. Watch for twenty minutes without speaking.
4. Try a first step.
5. Write the lineage and thank them.
6. **Closing circle, 30 minutes.** Ask: What is not ours to publish?
**Easier:** Prepare questions together. **Harder:** Produce a short record.

### Risk and Benefit
**Aim:** Write a real assessment.
**Materials:** Blank tables, planned outing.
**Supports badge:** Outdoor Safety.
1. **Opening circle, 25 minutes.** List risks you are glad you took.
2. **Main work, 95 minutes.** Name hazards for a real activity.
3. Rate likelihood and severity.
4. Write controls and benefits.
5. Trade papers and find gaps, then a leader reviews.
6. **Closing circle, 30 minutes.** Ask: What would make you call it off?
**Easier:** Complete a half-filled form. **Harder:** Add dynamic changes.

### Meetings Worth Attending
**Aim:** Facilitate well.
**Materials:** Agenda template, timer.
**Supports badge:** Leadership.
1. **Opening circle, 25 minutes.** Hold the worst meeting ever for three minutes.
2. **Main work, 95 minutes.** List what made it bad.
3. Write a purpose and three decisions needed.
4. Run a twenty-minute meeting with rotating roles.
5. Send notes with names and dates.
6. **Closing circle, 30 minutes.** Ask: Who did not speak, and why?
**Easier:** Keep time. **Harder:** Facilitate a disagreement.

### Read a Study
**Aim:** Judge evidence.
**Materials:** One published paper, one news story.
**Supports badge:** Environmental Research.
1. **Opening circle, 25 minutes.** Compare two headlines for one event.
2. **Main work, 95 minutes.** Find the question, method, sample and limits.
3. List what the authors did not claim.
4. Compare the news story.
5. Write a fair paragraph.
6. **Closing circle, 30 minutes.** Ask: What would you want to see next?
**Easier:** Read the summary only. **Harder:** Compare two studies.

### Capstone Clinic
**Aim:** Solve problems together.
**Materials:** Project folders, timer.
**Supports badge:** Problem Solving.
1. **Opening circle, 25 minutes.** Say one true thing about your project.
2. **Main work, 95 minutes.** Each candidate gets twenty minutes.
3. Others ask questions before advice.
4. Record two next steps.
5. Check welfare and workload.
6. **Closing circle, 30 minutes.** Ask: What are you avoiding?
**Easier:** Bring one question. **Harder:** Chair the clinic.

### Life Admin
**Aim:** Practice adult tasks.
**Materials:** Sample lease, bills, loan comparison, calendar.
**Supports badge:** Responsible Decision Maker.
1. **Opening circle, 25 minutes.** Open a pretend post bag and sort it by urgency.
2. **Main work, 95 minutes.** Read a lease aloud and mark questions.
3. Compare the full cost of two loans.
4. Book a practice appointment.
5. Set up a paper file.
6. **Closing circle, 30 minutes.** Ask: Who will you ask when you are stuck?
**Easier:** One document. **Harder:** Plan a month''s budget.'),
('guardians-leader-guide',8,'0f0e6cb9607828b3bf1f6b958cfaf25b','Spring meeting plans','### Field Study Studio
**Aim:** Design a season-long study.
**Materials:** Method template, critique cards.
**Supports badge:** Environmental Research.
1. **Opening circle, 25 minutes.** Ask a question that cannot be answered, then shrink it.
2. **Main work, 95 minutes.** Draft question, method and what would prove it wrong.
3. Trade with a critic.
4. Pilot for thirty minutes outdoors.
5. Revise.
6. **Closing circle, 30 minutes.** Ask: What nearly fooled you?
**Easier:** Join a citizen project. **Harder:** Write a statistical plan.

### Planting for Decades
**Aim:** Plant and plan aftercare.
**Materials:** Native trees, spades, mulch, guards, watering plan.
**Supports badge:** Tree Planter.
1. **Opening circle, 25 minutes.** Hold a seed and guess the tree''s height.
2. **Main work, 95 minutes.** Check for buried services and permission.
3. Dig wide and find the root flare.
4. Plant, water and mulch in a ring.
5. Tag it and schedule two summers of water.
6. **Closing circle, 30 minutes.** Ask: Who will water it in August?
**Easier:** Mulch and water. **Harder:** Map and database the trees.

### Cloth With a Purpose
**Aim:** Design before making.
**Materials:** Looms, fibers, sample cards.
**Supports badge:** Weaving.
1. **Opening circle, 25 minutes.** Match ten cloths to ten jobs.
2. **Main work, 95 minutes.** Name one use and user.
3. Sample three structures.
4. Wash, stretch and compare.
5. Commit to a design.
6. **Closing circle, 30 minutes.** Ask: What did the sample refuse to do?
**Easier:** Use a card loom. **Harder:** Draft an original pattern.

### Design for Decades
**Aim:** Plan a living place.
**Materials:** Site map, tracing paper, sun chart.
**Supports badge:** Food Forest.
1. **Opening circle, 25 minutes.** Imagine the site in fifty years, eyes closed.
2. **Main work, 95 minutes.** Record sun, water, soil and habits.
3. Draw layers at one, five and twenty years.
4. Name who will maintain each part.
5. Review with the landowner.
6. **Closing circle, 30 minutes.** Ask: What should you leave alone?
**Easier:** Plan one bed. **Harder:** Cost the first three years.

### Hand It Over
**Aim:** Transfer a role.
**Materials:** Role notes, keys and contacts list.
**Supports badge:** Mentorship.
1. **Opening circle, 25 minutes.** Teach someone to tie a knot using words only.
2. **Main work, 95 minutes.** Write how the role really works.
3. Do it together.
4. Watch and stay quiet.
5. Set a date to step back.
6. **Closing circle, 30 minutes.** Ask: What did you leave out of the notes?
**Easier:** Shadow swap. **Harder:** Hand over a whole project.

### Portfolio Night
**Aim:** Tell the truth well.
**Materials:** Portfolios, listeners, sticky notes.
**Supports badge:** Communication.
1. **Opening circle, 25 minutes.** Describe a photograph without showing it.
2. **Main work, 95 minutes.** Choose five pieces of evidence, including a failure.
3. Rewrite each as need, action and result.
4. Present for ten minutes.
5. Gather questions from listeners.
6. **Closing circle, 30 minutes.** Ask: Where did you say I and mean we?
**Easier:** Present to one person. **Harder:** Present to strangers.'),
('guardians-leader-guide',9,'d41b1ef027c36a85fb3568530ea0202d','Summer meeting plans','### Lead from the Back
**Aim:** Lead a group on foot.
**Materials:** Map, head-count plan, first aid.
**Supports badge:** Leadership.
1. **Opening circle, 25 minutes.** Walk in a line with eyes closed, holding a rope.
2. **Main work, 95 minutes.** Assign lead and sweep.
3. Brief the group in two minutes.
4. Walk with planned stops and head counts.
5. Debrief the pace and the quietest walker.
6. **Closing circle, 30 minutes.** Ask: When did you change the plan?
**Easier:** Sweep with a leader. **Harder:** Handle a surprise scenario.

### First Five Minutes
**Aim:** Respond to an emergency.
**Materials:** Training scenes, blankets, notebook.
**Supports badge:** Outdoor First Aid.
1. **Opening circle, 25 minutes.** Give your location without naming the site.
2. **Main work, 95 minutes.** Rehearse stop, check, send, care, record.
3. Run two staged scenes with leaders in charge.
4. Practice the call on a disconnected phone.
5. Book certified training.
6. **Closing circle, 30 minutes.** Ask: What would you do sooner?
**Easier:** Be the caller. **Harder:** Coordinate the scene.

### Public Table
**Aim:** Present evidence.
**Materials:** Displays, sources, visitors.
**Supports badge:** Forest Ambassador.
1. **Opening circle, 25 minutes.** Explain your project to a six-year-old in thirty seconds.
2. **Main work, 95 minutes.** Set up displays with method and limits.
3. Host visitors and take questions.
4. Collect one correction or idea each.
5. Thank partners.
6. **Closing circle, 30 minutes.** Ask: Which question could you not answer?
**Easier:** Present in pairs. **Harder:** Invite a critic.

### Expedition Review
**Aim:** Check a serious plan.
**Materials:** Route, forms, qualified leader.
**Supports badge:** Backpacking Basics.
1. **Opening circle, 25 minutes.** Each person names what they are least sure of.
2. **Main work, 95 minutes.** Read the plan aloud from start to finish.
3. Test it against weather, injury and separation.
4. Qualified leader makes final changes.
5. Pack and inspect gear by hand.
6. **Closing circle, 30 minutes.** Ask: Who can say stop?
**Easier:** Review one day. **Harder:** Run a tabletop emergency.

### Lead the Little Wildlings
**Aim:** Serve younger children.
**Materials:** Activity box, leaders present.
**Supports badge:** Young Mentor.
1. **Opening circle, 25 minutes.** Get down to a two-year-old''s height and look around.
2. **Main work, 95 minutes.** Agree roles and the open-setting rule.
3. Run one of the Little Wildlings meetings.
4. Follow the children when they leave the plan.
5. Debrief with leaders.
6. **Closing circle, 30 minutes.** Ask: What did they teach you?
**Easier:** Assist at one station. **Harder:** Plan the whole meeting.

### Letter to the Path
**Aim:** Close well.
**Materials:** Paper, envelopes, lantern, badges.
**Supports badge:** Leadership.
1. **Opening circle, 25 minutes.** Walk to your first sit spot.
2. **Main work, 95 minutes.** Write to a future Wildling.
3. Thank one person in words.
4. Pass a lantern to a younger child and say what you hope for them.
5. Share a meal.
6. **Closing circle, 30 minutes.** Ask: What will you carry on?
**Easier:** Record it aloud. **Harder:** Lead the ceremony.'),
('guardians-leader-guide',10,'7112136557c1726c1c7f77b9dd0fc2e5','Twelve complete lesson plans','### Field Study Studio
**Time:** 180 minutes. **Season:** spring.
Design research that someone else could repeat.
**Objectives:** Write a method; Review a peer’s plan.
**Materials:** reference guides, field kit, report template.
**Preparation:** Arrange a mentor with field experience.
1. Refine a question
2. Draft and peer-review a method
3. Collect pilot data
4. Revise and set a schedule
**Vary it:** Provide a menu of tested methods.
**Go further:** Submit data to a recognized project
**It is complete when:** Method can be followed by another team.
! Keep children within sight and sound of the responsible adults. Check weather, plants, insects and ground beforehand, set a clear boundary, use buddies, and carry water, first aid and allergy information.

### A Row for Others
**Time:** 120 minutes. **Season:** summer.
Grow food with a partner in mind.
**Objectives:** Plan for quantity and timing; Handle food safely.
**Materials:** garden space, seed, scale, transport boxes.
**Preparation:** Agree crops, dates and handling with the partner.
1. Plan backward from delivery
2. Share care duties
3. Harvest, weigh and pack
4. Record what was used and what was not
**Vary it:** Share the work by interest and energy.
**Go further:** Write next year’s plan
**It is complete when:** A donation is delivered and reviewed with the partner.
! Wear gloves and closed shoes, carry tools point down, avoid pesticides, protect from sun and check allergies. Wash hands and produce afterward.

### Craft Lineage
**Time:** 120 minutes. **Season:** winter.
Learn a skill together with its history.
**Objectives:** Practice deliberately; Credit sources.
**Materials:** craft materials, notebook, recorder with permission.
**Preparation:** Invite a practitioner and agree how knowledge may be shared.
1. Listen to the story of the craft
2. Practice one element repeatedly
3. Complete a small piece
4. Document steps and credit your teacher
**Vary it:** Break the practice into shorter sessions.
**Go further:** Teach a level below
**It is complete when:** Finished piece and respectful written credit.
! Supervise needles, scissors, awls and small parts. Use good light, take breaks and return every sharp item to its place.

### Management Plan
**Time:** 180 minutes. **Season:** autumn.
Look after a place on purpose.
**Objectives:** Assess a site; Set measurable goals.
**Materials:** site map, survey sheets, camera.
**Preparation:** Meet the landowner and confirm permissions.
1. Survey what is present
2. Agree goals with the manager
3. List actions, timing and people
4. Set how success will be measured
**Vary it:** Offer mapping, writing and survey roles.
**Go further:** Present it to a local board
**It is complete when:** Plan includes baseline, actions and review date.
! Keep children within sight and sound of the responsible adults. Check weather, plants, insects and ground beforehand, set a clear boundary, use buddies, and carry water, first aid and allergy information.

### Lead from the Back
**Time:** 120 minutes. **Season:** any.
Experience quieter forms of leadership.
**Objectives:** Observe group needs; Intervene lightly.
**Materials:** route plan, radio or whistle, first aid kit.
**Preparation:** Qualified adults approve and accompany the route.
1. Assign front, middle and back roles
2. Rotate leaders at each stop
3. Note who needs what
4. Review choices kindly
**Vary it:** Provide a role that does not require speaking to the whole group.
**Go further:** Write a leader’s field card
**It is complete when:** Each participant leads a stage and reflects.
! Qualified, experienced adults must lead. Leave a written trip plan, carry navigation, layers, light, food, water, first aid and shelter, and set a turnaround time. Children never practice survival skills alone.

### Public Table
**Time:** 150 minutes. **Season:** spring.
Share knowledge with people who did not come looking for it.
**Objectives:** Design clear displays; Answer honestly.
**Materials:** display board, objects, question notebook.
**Preparation:** Book a public place and assign adults to every shift.
1. Choose one message
2. Make something people can touch
3. Practice greeting and answering
4. Record questions you could not answer
**Vary it:** Offer design and set-up roles.
**Go further:** Publish answers to the unanswered questions
**It is complete when:** Team hosts the table and reports what it learned.
! Keep children within sight and sound of the responsible adults. Meet in open, supervised settings and get permission before involving other people or places.

### Long View
**Time:** 150 minutes. **Season:** any.
Place your observations in a longer story.
**Objectives:** Compare past and present; Evaluate sources.
**Materials:** old maps or photos, recent maps, notebook.
**Preparation:** Contact a library or historical society.
1. Find an old image of a place you know
2. Stand in the same spot
3. Record what changed and why
4. Write a page about its next fifty years
**Vary it:** Offer an oral or video format.
**Go further:** Donate a copy to the library
**It is complete when:** Finished comparison with cited sources.
! Keep children within sight and sound of the responsible adults. Check weather, plants, insects and ground beforehand, set a clear boundary, use buddies, and carry water, first aid and allergy information.

### Design for Decades
**Time:** 180 minutes. **Season:** winter.
Plan a planting that improves with age.
**Objectives:** Match species to site; Plan succession.
**Materials:** site survey, plant references, drawing tools.
**Preparation:** Arrange access to a site and an experienced adviser.
1. Survey sun, water and soil
2. Draw years one, five and twenty
3. Budget and phase the work
4. Write the care plan
**Vary it:** Use a small courtyard or container site.
**Go further:** Plant the first phase
**It is complete when:** Complete plan reviewed by an adviser.
! Wear gloves and closed shoes, carry tools point down, avoid pesticides, protect from sun and check allergies. Wash hands and produce afterward.

### Heirloom
**Time:** 240 minutes. **Season:** any.
Create a lasting piece with full care.
**Objectives:** Manage quality; Document a process.
**Materials:** materials for chosen craft, journal.
**Preparation:** Agree tools and supervision for the chosen craft.
1. Study examples and sketch
2. Make a trial piece
3. Complete the final work
4. Write its repair notes
**Vary it:** Set stages across several months.
**Go further:** Exhibit at the Gathering
**It is complete when:** Finished work with documentation.
! One adult closely supervises each small group. Use eye protection, clamps, sharp well-kept hand tools and clear space around each worker. Power tools are not part of this badge.

### Hand It Over
**Time:** 180 minutes. **Season:** autumn.
Make sure good work survives its founder.
**Objectives:** Document responsibilities; Train successors.
**Materials:** project records, contact list, calendar.
**Preparation:** Select an existing stewardship project.
1. List every task you do without thinking
2. Write a one-page guide
3. Train two successors
4. Step back and answer only when asked
**Vary it:** Share the project between two Guardians.
**Go further:** Return after a season to listen
**It is complete when:** Successors complete a full cycle independently.
! Keep children within sight and sound of the responsible adults. Meet in open, supervised settings and get permission before involving other people or places.

### Letter to the Path
**Time:** 90 minutes. **Season:** spring.
Draw meaning from years of experience.
**Objectives:** Reflect honestly; Express values.
**Materials:** paper, old journals, quiet outdoor place.
**Preparation:** Gather journals and photographs beforehand.
1. Read old entries
2. Mark three turning points
3. Write a letter to a younger Wildling
4. Read it aloud if you wish
**Vary it:** Offer audio, art or conversation as alternatives.
**Go further:** Seal it for five years
**It is complete when:** Completed private or shared letter.
! Keep children within sight and sound of the responsible adults. Check weather, plants, insects and ground beforehand, set a clear boundary, use buddies, and carry water, first aid and allergy information.

### Capstone Clinic
**Time:** 120 minutes. **Season:** winter.
Strengthen an idea before building it.
**Objectives:** Define need and outcome; Welcome critique.
**Materials:** capstone outline, feedback cards.
**Preparation:** Invite two community members to listen.
1. Present the need in two minutes
2. Answer hard questions
3. Name the riskiest assumption
4. Rewrite the plan and first next step
**Vary it:** Allow presentation to one listener.
**Go further:** Hold a second clinic after the pilot
**It is complete when:** Revised plan with need, partners, budget and handover.
! Keep children within sight and sound of the responsible adults. Meet in open, supervised settings and get permission before involving other people or places.'),
('guardians-leader-guide',13,'26316ae02ce06169b218c9c6a9e7c1e8','Assessing badges fairly','**Grades 9 and 10.** Hold a portfolio talk of about twenty minutes. Ask for one weakness in the evidence. Check outside feedback where someone was served.

**Grades 11 and 12.** Requirements are judged against evidence that another reviewer could follow. A leader who is a relative never verifies. For the Forest Master Award, use the panel guidance in the ceremony book.

Open the child''s badge in the portal and read the requirements together. Record each one when you have seen it or reviewed evidence. If something is missing, say what remains and make time for another try. Adapt how a child shows a skill, but do not lower or add to an official requirement. The portal allows approval only when every requirement is recorded.'),
('guardians-leader-guide',14,'6f782b5fadcf664f7a9b3c1a5c835334','Questions worth asking','- Who asked for this work?
- What would change your mind?
- What did you leave undone, and who knows?
- How will this continue?
- What power did you hold today?
- What does the place need next?
- What is this really about for you?
- What did your partners say, in their words?
- What will you hand over, and when?
- Which decision would you defend, and which would you change?
- What did it cost, and who paid?
- What will you need when you leave us?

Ask one, then wait longer than feels comfortable. Follow the answer rather than your list.'),
('guardians-leader-guide',15,'886e4bf42149d768a59fac2984d2eb0b','Working with families','**Grades 9 and 10.** Families are partners, not managers. Agree what will be shared, such as schedules and safety, and what stays with the young person unless there is a concern.

**Grades 11 and 12.** Ask families to step back one pace and stay reachable. Share award timelines, travel plans and safeguarding rules. Celebrate the ending with them.'),
('guardians-leader-guide',16,'7609f0d771c187bb67c1a150ab0556f1','Seasonal projects and service','### Through the year
- Spring: lead a planting day or present a capstone
- Summer: assist at a younger group’s camp or guide an expedition team with qualified adults
- Autumn: coordinate a food donation and host the Harvest Gathering
- Winter: study, write, plan and mentor
### Ways to serve
- Complete twenty hours of service in a year, and thirty in grades 11 and 12
- Lead part of the Great Forest Project
- Partner with a local organization
- Create a project others can continue
### Outdoor challenges
- Plan and complete a multi-day trip with qualified adults
- Navigate unfamiliar ground
- Lead a safety briefing and low-impact travel
- Prepare a full risk assessment for adult approval'),
('guardians-leader-guide',17,'b2c7a96dd8addc13789cd9265c660746','Ready for the next level','- Has completed at least one Master-stage badge
- Has led a service project and reported its results
- Has mentored younger Wildlings with positive feedback
- Completes a closing reflection and final presentation
- Passes a lasting contribution to the group
- Those seeking the Forest Master Award complete its full pathway

Grade and birthday suggest a level, but they do not decide it. Talk with the child and family, then record the achievements behind the decision. The Advancement and Ceremony Book has words for the crossing.'),
('little-wildlings-guidebook',2,'76542e831c3b0bc8508e57bbc4d81915','Welcome, Little Wildlings','Everything is new, and all of it is wonderful.

Little Wildlings come with a grown-up they trust. Two-year-olds splash, carry and point. Three-year-olds sort, sing and copy. Fours begin to plan, pretend and help. Nothing is hurried; the forest floor is the classroom and play is the lesson.

### For the grown-up holding this book
This book is read aloud, on a lap or a log. Each page has a small thing to do, not a lesson to finish. Two-year-olds may only want the splashing. Threes like to do the same page ten times. Fours will start changing the rules, and you should let them. Stop while it is still fun.
### Your day outside
- Go out before anyone is tired or hungry.
- Pack a snack, water, a spare pair of everything and no plan you cannot drop.
- Let your child set the pace. Ten yards is a real walk.
- Name what you see in plain words. "Rough bark. Your hand is on the rough bark."'),
('little-wildlings-guidebook',8,'eaf5dbb014a6bd5b809a3224f0a536f5','Useful every day','I can pour. I can wipe. I can put my boots by the door. I did it myself!

### I can put on my own coat
Lay the coat on the floor, inside up, with the hood by your toes. Put your arms in the sleeves. Flip it over your head. There! Every Little Wildling gets there, some on the fourth try and some on the fortieth.
### I can pour
Use a small jug with a little water. Two hands. Slow. If it spills, a cloth fixes it. Wiping up is part of pouring.
### I can say what I need
Practice in a quiet moment so the words are ready in a loud one: "Help, please." "Stop, I don''t like that." "I need a hug." "I need to pee."'),
('little-wildlings-guidebook',16,'a65d327a4629221d53a4314f0a63e59b','Looking back','What made you laugh? Shall we do it again?

### Look how far I came
Ask these at bedtime at the end of each season, and write down exactly what your child says.
- What was the best mud?
- What can you do now that you could not do before?
- Who did you help?
~lines 5
### Ready for Meadow Seedlings?
[ ] I go outside happily in most weather, with help.
[ ] I stop when a grown-up calls.
[ ] I have helped plant, make, mend and carry.
[ ] I can sit in a circle for a short story.
[ ] My grown-up and my leader think it is time, and so do I.'),
('little-wildlings-leader-guide',2,'896230d150d8f1f41964c5cabc885b93','How to teach this level','Little Wildlings come with a grown-up they trust. Two-year-olds splash, carry and point. Three-year-olds sort, sing and copy. Fours begin to plan, pretend and help. Nothing is hurried; the forest floor is the classroom and play is the lesson.

Begin with free exploration, offer one clear invitation, then step back. Notice what holds attention and build the next meeting from it.

### Managing the group
Plan for one adult to each one or two children under three and one to three or four after that, with more near water. Keep a changing spot, a quiet blanket and a spare set of clothes. Expect half the plan to happen.
! These ratios are our planning advice. Follow the law, your insurer or your site where they ask for more adults.'),
('little-wildlings-leader-guide',15,'0bac27ff2807fca8419c3a6c8361a1e8','Working with families','A known grown-up stays with every Little Wildling for the whole meeting. Ask them to play alongside, narrate less than usual and let a child finish a thing slowly. Send home one song and one job, such as carrying the snack.'),
('little-wildlings-leader-guide',17,'50ed17abc136f80c9d3187c08671c7d0','Ready for the next level','- Joins group activities with growing comfort
- Follows a simple outdoor boundary with an adult
- Has taken part in activities from several pillars
- Family and leader agree the child is ready for Meadow Seedlings

Grade and birthday suggest a level, but they do not decide it. Talk with the child and family, then record the achievements behind the decision. The Advancement and Ceremony Book has words for the crossing.'),
('parent-guide',5,'fc3886fc22176030cc46ae23e7cf40a5','With Little Wildlings, ages 2, 3 and 4','**At home:** let them pour, carry and wash. Allow twice as long as you think. **Outside:** go to the same spot each week. **At meetings:** stay, play and put the phone away. **Say:** "I saw you try that again." **Skip:** flash cards, tidy crafts and rushing.'),
('parent-guide',6,'6eaac472733966f5f4df8bb91593ffd6','With Meadow Seedlings, kindergarten and grade 1','**At home:** let them pack the bag and discover that they forgot the snack. **Outside:** ask what they notice before you name it. **At meetings:** take one helper job each season. **Say:** "How could we find out?" **Skip:** correcting drawings.'),
('parent-guide',7,'cadbc9dc926a85b406517edcdd72094c','With Wildwood Explorers, grades 2 and 3','**At home:** give them a drawer for treasures and a small real tool. **Outside:** visit their sit spot when invited. **At meetings:** share a story or a skill. **Say:** "What makes you think so?" **Skip:** answering too soon.'),
('parent-guide',8,'c8b9c056d3c826ccc8481f0bfb4821f7','With Oakwood Pathfinders, grades 4 and 5','**At home:** hand over one meal a week and one job that matters. **Outside:** let them hold the map, even when they are wrong and it is safe. **At meetings:** drive, mentor, or stand at the back. **Say:** "What is your plan?" **Skip:** rescuing a project the night before.'),
('parent-guide',9,'00c5c481362b454dbbb49caa87daf786','With Wilderness Rangers, grades 6 to 8','**At home:** respect the closed journal. **Outside:** agree check-in times, then keep to them yourself. **At meetings:** offer a trade or a lift. **Say:** "Do you want help, or company?" **Skip:** comparing them to siblings.'),
('parent-guide',10,'889ab83398450a9886d190f9dc1335b9','With Forest Guardians, grades 9 to 12','### Grades 9 and 10
**At home:** talk about time, sleep and money as equals. **Outside:** visit the place they look after and let them guide you. **At meetings:** be a contact, not a manager. **Say:** "What did you learn about yourself?" **Skip:** turning everything into an application.
### Grades 11 and 12
**At home:** practice the adult jobs together: forms, bills, bookings. **Outside:** trust the plan that qualified leaders have checked. **At meetings:** come to the presentation. **Say:** "I am proud of how you handled that." **Skip:** steering the capstone.'),
('parent-guide',11,'f97d925e5ae911c97265da69d80aadbb','Twenty things to do in ten minutes','1. Eat a meal on the ground. 2. Find the moon. 3. Open a seed. 4. Smell the rain. 5. Draw a shadow. 6. Mend a sock. 7. Feed the compost. 8. Listen for a bird you cannot see. 9. Walk around the block backward. 10. Water something. 11. Learn one knot. 12. Read under a tree. 13. Stack stones and take them down. 14. Warm your hands on a mug. 15. Write to an elder. 16. Turn over a log and turn it back. 17. Watch ants. 18. Name three smells. 19. Pick up five pieces of litter. 20. Do nothing at all.'),
('parent-guide',12,'e0891261e256c384d3c843238c4cdd19','Family record','What we notice our child doing differently:
~lines 4
What we would like a leader to know:
~lines 4
Our family''s own outdoor tradition:
~lines 4'),
('pathfinders-guidebook',2,'c7588a3c7d87dba84cee230dd9d3e866','Welcome, Oakwood Pathfinders','Find the way, then find a better one.

Oakwood Pathfinders like real tools, real responsibility and a fair amount of mud. They plan with adults, learn from mistakes and start teaching what they know.

### What changes now
You will plan more and be told less. A leader may ask "What do you think?" and then wait. Use the wait. Pathfinders also begin to work in crews of three to five, and a crew is only as good as the way it treats its quietest member.
### Crew jobs
Trade these at every meeting: **navigator**, who holds the map; **timekeeper**, who watches the turnaround; **quartermaster**, who counts gear out and in; **medic**, who carries the kit and fetches an adult; and **scribe**, who writes the log.'),
('pathfinders-guidebook',3,'0f1c05a92a0b29e9cddae750730f61f8','Our way of walking','Oakwood Pathfinders learn by doing real things that might not work. When a plan fails, we say: good, now we know something. Then we change one thing and try again.'),
('pathfinders-guidebook',16,'e453ceb94a5e802a893076a39557a73d','Looking back','Think of a plan that changed. What did you learn that success would have hidden?

### Looking back
- What did you plan that went differently?
- How do you act when you are tired and it is raining? How would you like to act?
- What do you know well enough to teach?
~lines 6
### Ready for Wilderness Rangers?
[ ] I can plan a day outside and explain my turnaround time.
[ ] I can take a bearing and follow it.
[ ] I have earned badges from at least five pillars, with several at Develop.
[ ] I have planned one service day from start to finish.
[ ] I can disagree without being unkind.
[ ] I have taught something to a younger Wildling.'),
('pathfinders-leader-guide',2,'0cc109f196269c479b58d734b10e6629','How to teach this level','Oakwood Pathfinders like real tools, real responsibility and a fair amount of mud. They plan with adults, learn from mistakes and start teaching what they know.

Begin with free exploration, offer one clear invitation, then step back. Notice what holds attention and build the next meeting from it.

### Managing the group
Aim for about one adult to eight, with two screened adults always present. Ask before telling. Step in for safety or unkindness and otherwise count to twenty first.
! These ratios are our planning advice. Follow the law, your insurer or your site where they ask for more adults.'),
('rangers-guidebook',2,'942c3e50634dd07dbeb43460469b2d03','Welcome, Wilderness Rangers','Stronger together, steadier alone.

Wilderness Rangers are changing quickly, and the woods are a good place to do it. They choose projects that matter to them, test their endurance and discover that being trusted feels better than being managed.

### An honest word
These are the years when the world starts asking who you are. The woods do not ask. Come as you are, including on bad days. You will be trusted with sharper tools, longer trails and younger children, and the trust grows when you tell the truth about mistakes.
### Your three commitments
Each season, write down one thing you will **practice**, one thing you will **make**, and one thing you will **give**. Show them to a leader. Change them if you need to, but say so out loud.
~lines 4'),
('rangers-guidebook',16,'6169dda23f3682cfbae7836b33dbdbe0','Looking back','How are you different from the person who began this book? Ask someone you trust the same question about you.

### Looking back
- What are you proud of that has no badge?
- Where did you find your limit, and how did you treat it?
- Who looks up to you? What are they seeing?
~lines 7
### Ready for Forest Guardians?
[ ] I can plan a safe overnight and explain every item in my bag.
[ ] I have finished one study or project that lasted a season or more.
[ ] I hold badges from all six pillars, including at least one at Master.
[ ] I have led a crew and asked how I could do better.
[ ] I have served regularly, not just once.'),
('rangers-leader-guide',2,'37db028e8fe3de3ea0c2d39bf4ea4f9b','How to teach this level','Wilderness Rangers are changing quickly, and the woods are a good place to do it. They choose projects that matter to them, test their endurance and discover that being trusted feels better than being managed.

Begin with free exploration, offer one clear invitation, then step back. Notice what holds attention and build the next meeting from it.

### Managing the group
Aim for about one adult to eight, and higher ratios for water, blades or overnight trips. Offer private dignity in public view: conversations happen aside but always in sight.
! These ratios are our planning advice. Follow the law, your insurer or your site where they ask for more adults.'),
('seasonal-spring',2,'320259919c1496342e2052c1d8a37873','Puddle rings','**All ages. 10 minutes at a time, all day.** You need chalk and a puddle.
1. Draw around the edge of the puddle.
2. Return every hour and draw again.
3. Count the rings at the end and measure the widest gap.
Little Wildlings splash first. Older children predict the time it will vanish.'),
('seasonal-summer',4,'236429e5fb84e00a9320618404c346d3','Backyard camp','**All ages. One night.** Pitch a tent at home or lie under a tarp. Children list what they missed and what they did not need. For Little Wildlings, camp until bedtime and count it.'),
('seedlings-guidebook',2,'601d621756bc4df872fdd7e10aa8298d','Welcome, Meadow Seedlings','Small roots, big questions.

Meadow Seedlings are ready to belong to a circle. They ask why, invent games and want real jobs. We give them simple tools, short adventures and plenty of time to repeat what they love.

### How to use your book
You can read this with a helper or by yourself. Pages with steps are things to do. Pages with lines are for writing or drawing. Dirt on the pages means you are doing it right.
### What a Seedling carries
- A small bag you can lift
- Water and a snack
- A pencil, because pens stop working in the cold
- One pocket kept empty for treasures'),
('seedlings-guidebook',16,'a9b56707624247ae689a0944da28b9f8','Looking back','What can you do now that you could not do in autumn? Who helped you?

### Looking back
- What did you do that was hard?
- Who helped you? Who did you help?
- What do you want to know about next?
~lines 5
### Ready for Wildwood Explorers?
[ ] I look after my own water, layers and bag.
[ ] I know what to do if I am lost.
[ ] I can tell what I see from what I think.
[ ] I have earned badges from at least three pillars.
[ ] I helped my group without being asked.'),
('seedlings-leader-guide',2,'9fb2f69eeb91a17843a1fc7cf9e47006','How to teach this level','Meadow Seedlings are ready to belong to a circle. They ask why, invent games and want real jobs. We give them simple tools, short adventures and plenty of time to repeat what they love.

Begin with free exploration, offer one clear invitation, then step back. Notice what holds attention and build the next meeting from it.

### Managing the group
Aim for about one adult to five children, plus one free adult. Give instructions in threes at most. Rotate quiet and active jobs, and keep hands busy while you explain.
! These ratios are our planning advice. Follow the law, your insurer or your site where they ask for more adults.')
) v(slug, position, was, title, body), public.guidebooks g where g.slug = v.slug and s.guidebook_id = g.id and s.position = v.position and md5(s.title || E'\n' || s.body) = v.was;
insert into public.guidebook_sections (guidebook_id, position, kind, title, body) select g.id, v.position, v.kind, v.title, v.body from (values
('activity-guardians',11,'text','Proposal','Aim: ______________________________
Why it matters, and to whom:
~lines 3
~table Step|Who|Cost|Finish by|Needs an adult''s sign-off? x9
How I will measure it, and when:
~lines 2
Approved by: ______________________ Date: __________'),
('activity-guardians',12,'text','Pilot review','What I tried small:
~lines 2
~table What worked|What did not|What I will change x4'),
('activity-guardians',13,'text','Progress log','~table Date|Hours|What happened|Next step x15'),
('activity-guardians',14,'text','Expedition day plan','~table Day|Route and distance|Bail-out point|Camp|Turnaround x5
Weather decision-maker: ______________________
Contact at home and check-in times: ______________________'),
('activity-guardians',15,'text','After-action review','One close call:
~lines 2
One good call:
~lines 2
One thing that was luck:
~lines 2'),
('activity-guardians',16,'text','Evidence for the Forest Master Award','~table Requirement|Evidence|Verified by, not a relative|Date x7'),
('activity-guardians',17,'text','Portfolio statements','Write each as need, action and result.
1. ______________________________________________
~lines 2
2. ______________________________________________
~lines 2
3. ______________________________________________
~lines 2'),
('activity-guardians',18,'text','Handover','Role or project: ______________________ Next person: ______________________
~table Task|How often|What is easy to forget x8
Keys, contacts and passwords handed to an adult leader on: __________'),
('activity-guardians',19,'text','Letter to the Path','Write to a Wildling who will begin the year you leave. Seal it and give it to your leader to keep.
~lines 20')
) v(slug, position, kind, title, body) join public.guidebooks g on g.slug = v.slug where not exists (select 1 from public.guidebook_sections x where x.guidebook_id = g.id and x.position = v.position);
-- Two chapters of the family guide became one, so its last page moved up a place and the old copy goes.
delete from public.guidebook_sections s using public.guidebooks g where g.id = s.guidebook_id and g.slug = 'parent-guide' and s.position = 13 and md5(s.title || E'\n' || s.body) = '253086d74c2e33ea0ee5d19dfb926b23';
delete from public.levels where id = 6;

-- The names, in anything somebody wrote or edited.
create function pg_temp.new_names(x text) returns text language sql as $$ select regexp_replace(regexp_replace(replace(replace(replace(replace(x, 'Littles Wildlings', 'Little Wildlings'), 'Forest Explorers', 'Wildwood Explorers'), 'Woodland Rangers', 'Wilderness Rangers'), 'Forest Stewards', 'Forest Guardians'), '\mLittles\M', 'Little Wildlings', 'g'), '(?<!Oakwood )\mPathfinders\M', 'Oakwood Pathfinders', 'g') $$;
update public.certificates set title = case title when 'Seedlings' then 'Meadow Seedlings' else pg_temp.new_names(title) end where kind = 'level';
update public.site_pages set data = pg_temp.new_names(data::text)::jsonb where pg_temp.new_names(data::text) <> data::text;
update public.site_page_drafts set data = pg_temp.new_names(data::text)::jsonb where pg_temp.new_names(data::text) <> data::text;
update public.guidebook_drafts set data = pg_temp.new_names(data::text)::jsonb where pg_temp.new_names(data::text) <> data::text;
update public.guidebook_sections s set title = pg_temp.new_names(s.title), body = pg_temp.new_names(s.body) from public.guidebooks g where g.id = s.guidebook_id and g.status <> 'retired' and s.title || s.body ~ 'Littles|Forest Explorers|Woodland Rangers|Forest Stewards';
update public.guidebooks set title = pg_temp.new_names(title), summary = pg_temp.new_names(summary) where status <> 'retired' and title || summary ~ 'Littles|Forest Explorers|Woodland Rangers|Forest Stewards';
