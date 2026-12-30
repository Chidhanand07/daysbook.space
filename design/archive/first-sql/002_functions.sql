-- One function per page. Each returns everything the page needs as one JSON object, so a page is one request.
-- They run as the signed-in user, so row-level security still applies.
-- p_today comes from the browser, because only the browser knows the user's calendar day.

-- one row per day with every number the graphs use. At most 366 days, so never near the 1,000 row limit
create function public.analytics_daily(p_from date, p_to date)
returns table (day date, kcal_burned int, volume_kg numeric, workout_done boolean, cardio_min int, pages int, study_min int,
               kcal_eaten real, protein_g real, carbs_g real, fat_g real, water_ml int, supplements int)
language sql stable set search_path = '' as $$
with days as (select g::date as day from generate_series(greatest(p_from, p_to - 366), p_to, interval '1 day') g),
lift as (select w.day, sum(w.sets) filter (where w.done) as sets, sum(w.volume_kg) filter (where w.done) as volume, bool_and(w.done) as full_day
         from public.workout_exercises w where w.user_id = (select auth.uid()) and w.day between p_from and p_to group by w.day),
run  as (select c.day, sum(c.minutes) as minutes, sum(c.kcal) as kcal from public.cardio c
         where c.user_id = (select auth.uid()) and c.done and c.day between p_from and p_to group by c.day),
rd   as (select r.day, sum(r.pages) as pages from public.reading_sessions r where r.user_id = (select auth.uid()) and r.day between p_from and p_to group by r.day),
st   as (select s.day, sum(s.minutes) as minutes from public.study_sessions s where s.user_id = (select auth.uid()) and s.day between p_from and p_to group by s.day),
eat  as (select m.day, sum(m.kcal * m.quantity) as kcal, sum(m.protein_g * m.quantity) as protein, sum(m.carbs_g * m.quantity) as carbs, sum(m.fat_g * m.quantity) as fat
         from public.meal_items m where m.user_id = (select auth.uid()) and m.eaten and m.day between p_from and p_to group by m.day)
select d.day,
  (coalesce(run.kcal, 0) + coalesce(lift.sets, 0) * 0.25 * coalesce(b.weight_kg, 70))::int,   -- a set is about 3 minutes at 5 METs
  coalesce(lift.volume, 0), coalesce(lift.full_day, false), coalesce(run.minutes, 0)::int, coalesce(rd.pages, 0)::int, coalesce(st.minutes, 0)::int,
  coalesce(eat.kcal, 0)::real, (coalesce(eat.protein, 0) + coalesce(l.extra_protein_g, 0))::real, coalesce(eat.carbs, 0)::real, coalesce(eat.fat, 0)::real,
  coalesce(l.water_ml, 0), coalesce(cardinality(l.supplements), 0)
from days d
left join lift on lift.day = d.day left join run on run.day = d.day left join rd on rd.day = d.day left join st on st.day = d.day left join eat on eat.day = d.day
left join public.day_log l on l.user_id = (select auth.uid()) and l.day = d.day
left join lateral (select weight_kg from public.body_entries x where x.user_id = (select auth.uid()) and x.day <= d.day and lift.sets > 0 order by x.day desc limit 1) b on true
order by d.day $$;

create function public.page_overview(p_today date) returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'profile', (select to_jsonb(p) - 'user_id' from public.profiles p where user_id = (select auth.uid())),
  'tasks',   (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'label', label, 'done', done_at is not null) order by created_at), '[]')
              from public.tasks where user_id = (select auth.uid()) and (done_at is null or done_at > now() - interval '1 day')),
  'plan',    (select to_jsonb(w) - 'user_id' from public.workout_plans w where user_id = (select auth.uid()) and is_active),
  'workout', (select coalesce(jsonb_agg(to_jsonb(e) - 'user_id' order by position), '[]') from public.workout_exercises e
              where user_id = (select auth.uid()) and day = p_today),
  'cardio',  (select coalesce(jsonb_agg(to_jsonb(c) - 'user_id'), '[]') from public.cardio c where user_id = (select auth.uid()) and day = p_today),
  'meals',   (select coalesce(jsonb_agg(to_jsonb(m) - 'user_id'), '[]') from public.meal_items m where user_id = (select auth.uid()) and day = p_today),
  'log',     (select to_jsonb(l) - 'user_id' from public.day_log l where user_id = (select auth.uid()) and day = p_today),
  'supplements', (select coalesce(jsonb_agg(to_jsonb(s) - 'user_id'), '[]') from public.supplements s where user_id = (select auth.uid()) and archived_on is null),
  'weight',  (select to_jsonb(b) - 'user_id' from public.body_entries b where user_id = (select auth.uid()) and day <= p_today order by day desc limit 1),
  'book',    (select jsonb_build_object('id', b.id, 'title', b.title, 'author', b.author, 'pages', b.pages,
                'read', b.start_page + (select coalesce(sum(r.pages), 0) from public.reading_sessions r where r.user_id = b.user_id and r.book_id = b.id))
              from public.books b where user_id = (select auth.uid()) and is_current),
  'tickets', (select coalesce(jsonb_agg(to_jsonb(k) - 'user_id'), '[]') from public.tickets k
              where user_id = (select auth.uid()) and plan_day between p_today and p_today + 6 and status <> 'done'),
  'week',    (select coalesce(jsonb_agg(to_jsonb(d)), '[]') from public.analytics_daily(p_today - 6, p_today) d)
) $$;

-- the lists beside the graphs, all five tabs in one request
create function public.analytics_breakdown(p_from date, p_to date) returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'lifts',  (select coalesce(jsonb_agg(jsonb_build_object('exercise', n.exercise, 'times', n.times, 'best', n.best, 'up', n.best - coalesce(o.before, n.first)) order by n.times desc, n.best desc), '[]')
              from (select lower(exercise) as k, min(exercise) as exercise, count(*) as times, max(weight_kg) as best, (array_agg(weight_kg order by day))[1] as first
                    from public.workout_exercises where user_id = (select auth.uid()) and day between p_from and p_to and done and weight_kg is not null
                    group by 1 order by 3 desc, 4 desc limit 5) n
              left join lateral (select max(weight_kg) as before from public.workout_exercises
                    where user_id = (select auth.uid()) and lower(exercise) = n.k and day < p_from and done and weight_kg is not null) o on true),
  'books',  (select coalesce(jsonb_agg(x), '[]') from (select b.title, sum(r.pages) as pages from public.reading_sessions r join public.books b on b.user_id = r.user_id and b.id = r.book_id
              where r.user_id = (select auth.uid()) and r.day between p_from and p_to group by b.id, b.title order by 2 desc limit 5) x),
  'topics', (select coalesce(jsonb_agg(x), '[]') from (select t.title, sum(s.minutes) as minutes, count(*) as sessions from public.study_sessions s join public.topics t on t.user_id = s.user_id and t.id = s.topic_id
              where s.user_id = (select auth.uid()) and s.day between p_from and p_to group by t.id, t.title order by 2 desc limit 5) x),
  'tickets_done', (select count(*) from public.tickets where user_id = (select auth.uid()) and done_on between p_from and p_to),
  'meals',  (select coalesce(jsonb_object_agg(slot, kcal), '{}') from (select slot, sum(kcal * quantity) as kcal from public.meal_items
              where user_id = (select auth.uid()) and eaten and day between p_from and p_to group by slot) x),
  'supplements', (select coalesce(jsonb_object_agg(id, n), '{}') from (select u as id, count(*) as n from public.day_log l, unnest(l.supplements) u
              where l.user_id = (select auth.uid()) and l.day between p_from and p_to group by u) x),
  'weights', (select coalesce(jsonb_agg(jsonb_build_array(day, weight_kg) order by day), '[]') from public.body_entries where user_id = (select auth.uid()) and day between p_from and p_to)
) $$;

create function public.page_gym(p_from date, p_to date) returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'plans',  (select coalesce(jsonb_agg(to_jsonb(w) - 'user_id' order by start_day), '[]') from public.workout_plans w where user_id = (select auth.uid())),
  'days',   (select coalesce(jsonb_agg(to_jsonb(d) - 'user_id'), '[]') from public.workout_days d where user_id = (select auth.uid()) and day between p_from and p_to),
  'exercises', (select coalesce(jsonb_agg(to_jsonb(e) - 'user_id' order by day, position), '[]') from public.workout_exercises e where user_id = (select auth.uid()) and day between p_from and p_to),
  'cardio', (select coalesce(jsonb_agg(to_jsonb(c) - 'user_id'), '[]') from public.cardio c where user_id = (select auth.uid()) and day between p_from and p_to),
  'muscles', (select coalesce(jsonb_object_agg(exercise, muscles), '{}') from public.exercise_muscles where user_id = (select auth.uid())),
  -- the last weight for each exercise before this window, in one pass instead of one query per exercise
  'last',   (select coalesce(jsonb_object_agg(k, jsonb_build_array(day, weight_kg)), '{}') from (
              select distinct on (lower(exercise)) lower(exercise) as k, day, weight_kg from public.workout_exercises
              where user_id = (select auth.uid()) and done and weight_kg is not null and day < p_from order by lower(exercise), day desc) x)
) $$;

create function public.page_books() returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'books', (select coalesce(jsonb_agg(to_jsonb(b) - 'user_id' || jsonb_build_object('read', b.start_page + coalesce(r.pages, 0), 'last_day', r.last_day)), '[]')
            from public.books b left join (select book_id, sum(pages) as pages, max(day) as last_day from public.reading_sessions where user_id = (select auth.uid()) group by book_id) r on r.book_id = b.id
            where b.user_id = (select auth.uid())),
  'recent', (select coalesce(jsonb_agg(to_jsonb(s) - 'user_id'), '[]') from (select * from public.reading_sessions where user_id = (select auth.uid()) order by day desc, id limit 60) s)
) $$;

create function public.page_learning() returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'topics',  (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' || jsonb_build_object('minutes', coalesce(s.minutes, 0))), '[]')
              from public.topics t left join (select topic_id, sum(minutes) as minutes from public.study_sessions where user_id = (select auth.uid()) group by topic_id) s on s.topic_id = t.id
              where t.user_id = (select auth.uid())),
  'tickets', (select coalesce(jsonb_agg(to_jsonb(k) - 'user_id' order by number), '[]') from public.tickets k where user_id = (select auth.uid()) and (status <> 'done' or done_on > current_date - 90)),
  'recent',  (select coalesce(jsonb_agg(to_jsonb(s) - 'user_id'), '[]') from (select * from public.study_sessions where user_id = (select auth.uid()) order by day desc, id limit 60) s)
) $$;

create function public.page_goals() returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'goals', (select coalesce(jsonb_agg(to_jsonb(g) - 'user_id' || jsonb_build_object('entries', coalesce(e.list, '[]'), 'steps', coalesce(s.list, '[]'))), '[]') from public.goals g
            left join (select goal_id, jsonb_agg(jsonb_build_object('id', id, 'day', day, 'amount', amount) order by day) as list from public.goal_entries where user_id = (select auth.uid()) group by goal_id) e on e.goal_id = g.id
            left join (select goal_id, jsonb_agg(jsonb_build_object('id', id, 'label', label, 'done_on', done_on) order by position) as list from public.goal_steps where user_id = (select auth.uid()) group by goal_id) s on s.goal_id = g.id
            where g.user_id = (select auth.uid())),
  'places', (select coalesce(jsonb_agg(to_jsonb(p) - 'user_id'), '[]') from public.places p where user_id = (select auth.uid()))
) $$;

create function public.page_food(p_from date, p_to date) returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'items',  (select coalesce(jsonb_agg(to_jsonb(m) - 'user_id'), '[]') from public.meal_items m where user_id = (select auth.uid()) and day between p_from and p_to),
  'custom', (select coalesce(jsonb_agg(to_jsonb(c) - 'user_id'), '[]') from public.custom_foods c where user_id = (select auth.uid())),
  'saved',  (select coalesce(jsonb_agg(to_jsonb(s) - 'user_id'), '[]') from public.saved_meals s where user_id = (select auth.uid()))
) $$;

create function public.page_health(p_from date, p_to date) returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'log',    (select coalesce(jsonb_agg(to_jsonb(l) - 'user_id' order by day), '[]') from public.day_log l where user_id = (select auth.uid()) and day between p_from and p_to),
  'supplements', (select coalesce(jsonb_agg(to_jsonb(s) - 'user_id'), '[]') from public.supplements s where user_id = (select auth.uid())),
  'weights', (select coalesce(jsonb_agg(to_jsonb(b) - 'user_id' order by day), '[]') from (select * from public.body_entries where user_id = (select auth.uid()) order by day desc limit 104) b)
) $$;

-- streaks and all-time totals: every day with anything logged, found from the keys alone
create function public.profile_totals(p_today date) returns jsonb
language sql stable set search_path = '' as $$
with active as (
  select day from public.workout_exercises where user_id = (select auth.uid()) and done and day <= p_today
  union select day from public.cardio where user_id = (select auth.uid()) and done and day <= p_today
  union select day from public.reading_sessions where user_id = (select auth.uid()) and day <= p_today
  union select day from public.study_sessions where user_id = (select auth.uid()) and day <= p_today
  union select day from public.meal_items where user_id = (select auth.uid()) and eaten and day <= p_today
  union select day from public.day_log where user_id = (select auth.uid()) and day <= p_today and (water_ml > 0 or supplements <> '{}')
  union select day from public.body_entries where user_id = (select auth.uid()) and day <= p_today),
runs as (select min(day) as a, max(day) as b, count(*) as n from (select day, day - (row_number() over (order by day))::int as g from active) q group by g)
select jsonb_build_object(
  'first_day', (select min(day) from active), 'active_days', (select count(*) from active),
  'best_streak', (select coalesce(max(n), 0) from runs), 'streak', (select coalesce(max(n), 0) from runs where b >= p_today - 1),
  'pages', (select coalesce(sum(pages), 0) from public.reading_sessions where user_id = (select auth.uid())),
  'study_min', (select coalesce(sum(minutes), 0) from public.study_sessions where user_id = (select auth.uid())),
  'volume_kg', (select coalesce(sum(volume_kg), 0) from public.workout_exercises where user_id = (select auth.uid()) and done),
  'books_done', (select count(*) from public.books where user_id = (select auth.uid()) and status = 'done')
) $$;

-- Writes that touch several rows, each all-or-nothing in one request ---------------------------

-- the first tick or change on a day: saves the day and its exercises together. Sending it twice is harmless
create function public.save_workout_day(p_day date, p_plan uuid, p_name text, p_custom boolean, p_exercises jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  if jsonb_array_length(p_exercises) > 60 then raise exception 'too many exercises'; end if;
  insert into public.workout_days (day, plan_id, name, custom) values (p_day, p_plan, p_name, p_custom)
    on conflict (user_id, day) do update set plan_id = excluded.plan_id, name = excluded.name, custom = excluded.custom;
  delete from public.workout_exercises where user_id = (select auth.uid()) and day = p_day
    and id not in (select (x->>'id')::uuid from jsonb_array_elements(p_exercises) x);
  insert into public.workout_exercises (day, id, position, exercise, sets, reps, warmups, rpe, rest, note, weight_kg, done)
    select p_day, x.id, x.position, x.exercise, x.sets, x.reps, coalesce(x.warmups, 0), coalesce(x.rpe, ''), coalesce(x.rest, ''), coalesce(x.note, ''), x.weight_kg, coalesce(x.done, false)
    from jsonb_to_recordset(p_exercises) as x(id uuid, position smallint, exercise text, sets smallint, reps text, warmups smallint, rpe text, rest text, note text, weight_kg numeric, done boolean)
    on conflict (user_id, day, id) do update set position = excluded.position, exercise = excluded.exercise, sets = excluded.sets, reps = excluded.reps,
      warmups = excluded.warmups, rpe = excluded.rpe, rest = excluded.rest, note = excluded.note, weight_kg = excluded.weight_kg, done = excluded.done;
end $$;

-- switching the active plan must turn the old one off in the same step
create function public.set_active_plan(p_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  update public.workout_plans set is_active = false where user_id = (select auth.uid()) and is_active and id <> p_id;
  update public.workout_plans set is_active = true  where user_id = (select auth.uid()) and id = p_id;
end $$;

-- a tick is one atomic change, so two devices can't undo each other
create function public.set_supplement(p_day date, p_id uuid, p_on boolean) returns void
language sql set search_path = '' as $$
  insert into public.day_log (day, supplements) values (p_day, case when p_on then array[p_id] else '{}'::uuid[] end)
  on conflict (user_id, day) do update set supplements = case when p_on then array_append(array_remove(public.day_log.supplements, p_id), p_id) else array_remove(public.day_log.supplements, p_id) end
$$;

-- the ticket number is handed out by the topic row, so numbers never repeat
create function public.add_ticket(p_topic uuid, p_id uuid, p_title text) returns int
language plpgsql set search_path = '' as $$
declare n int;
begin
  select number into n from public.tickets where user_id = (select auth.uid()) and id = p_id;
  if found then return n; end if;
  update public.topics set next_number = next_number + 1 where user_id = (select auth.uid()) and id = p_topic returning next_number - 1 into n;
  if n is null then raise exception 'topic not found'; end if;
  insert into public.tickets (id, topic_id, number, title) values (p_id, p_topic, n, p_title);
  return n;
end $$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace loop
    execute format('revoke execute on function %s from public', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
