-- Learning, rebuilt: topics hold sections with lessons, work is done in sprints, and a calendar knows the busy times.
-- Only adds. Everything saved before stays as it is, and tabs that still run the older app keep working.

alter table public.topics
  add column sections jsonb not null default '[]' check (jsonb_typeof(sections) = 'array' and pg_column_size(sections) < 500000); -- [{title, links, topics: the lessons}]

alter table public.tickets
  add column kind      text not null default 'Learn' check (length(kind) <= 20),
  add column lesson_id text not null default '' check (length(lesson_id) <= 60),
  add column question  text not null default '' check (length(question) <= 5000),
  add column ask_who   text not null default '' check (length(ask_who) <= 60),
  add column steps     jsonb not null default '[]' check (jsonb_typeof(steps) = 'array' and pg_column_size(steps) < 100000),
  add column sprint_id text not null default '' check (length(sprint_id) <= 60); -- empty: the backlog, or finished outside a sprint
alter table public.tickets drop constraint tickets_status_check;
alter table public.tickets add constraint tickets_status_check check (status in ('backlog', 'todo', 'doing', 'done'));

create table public.sprints (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  id        text not null check (length(id) <= 60),
  ord       int not null,
  name      text not null check (length(name) <= 100),
  goal      text not null default '' check (length(goal) <= 300),
  from_day  date not null,
  to_day    date not null,
  topic_ids text[] not null default '{}' check (cardinality(topic_ids) <= 1000),
  state     text not null check (state in ('planned', 'active', 'done')),
  primary key (user_id, id)
);

-- exams, certificates, interviews: a date to be ready for
create table public.target_dates (
  user_id  text not null default auth.uid(),
  id       text not null check (length(id) <= 60),
  ord      int not null,
  topic_id text not null,
  name     text not null check (length(name) <= 100),
  day      date not null,
  at       smallint check (at between 0 and 1440),      -- minutes from midnight. Null: no set time
  sections int[] not null default '{}' check (cardinality(sections) <= 1000), -- places in topics.sections
  primary key (user_id, id),
  foreign key (user_id, topic_id) references public.topics (user_id, id) on delete cascade
);
create index target_topic on public.target_dates (user_id, topic_id);

-- the same hours every week, such as work or classes
create table public.busy_times (
  user_id  text not null default auth.uid() references auth."user"(id) on delete cascade,
  id       text not null check (length(id) <= 60),
  ord      int not null,
  name     text not null check (length(name) <= 100),
  kind     text not null default '' check (length(kind) <= 20),
  weekdays int[] not null check (cardinality(weekdays) <= 7),                 -- 0 is Monday
  at       smallint not null check (at between 0 and 1440),
  minutes  smallint not null check (minutes between 1 and 1440),
  primary key (user_id, id)
);

-- Security: each signed-in user can reach only their own rows
alter table public.sprints enable row level security;
create policy own_select on public.sprints for select to authenticated using ((select auth.uid()) = user_id);
create policy own_insert on public.sprints for insert to authenticated with check ((select auth.uid()) = user_id);
create policy own_update on public.sprints for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_delete on public.sprints for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.sprints to authenticated;

alter table public.target_dates enable row level security;
create policy own_select on public.target_dates for select to authenticated using ((select auth.uid()) = user_id);
create policy own_insert on public.target_dates for insert to authenticated with check ((select auth.uid()) = user_id);
create policy own_update on public.target_dates for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_delete on public.target_dates for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.target_dates to authenticated;

alter table public.busy_times enable row level security;
create policy own_select on public.busy_times for select to authenticated using ((select auth.uid()) = user_id);
create policy own_insert on public.busy_times for insert to authenticated with check ((select auth.uid()) = user_id);
create policy own_update on public.busy_times for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_delete on public.busy_times for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.busy_times to authenticated;

-- The two functions again, now with the new tables. Who may run them does not change
create or replace function public.app_load(p_today date, p_from date default null) returns json
language plpgsql stable set search_path = '' as $$
declare
  u text := (select auth.uid());
  f date := coalesce(p_from, '0001-01-01');
begin
  if u is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return json_build_object(
    'user', u,
    'profiles', (select row_to_json(x) from public.profiles x where user_id = u),
    -- tasks finished on an earlier day stay stored but leave the list
    'tasks', (select json_agg(row_to_json(x) order by ord) from public.tasks x where user_id = u and (done_on is null or done_on >= p_today)),
    'body_entries', (select json_agg(row_to_json(x) order by day) from public.body_entries x where user_id = u),
    'supplements', (select json_agg(row_to_json(x) order by ord) from public.supplements x where user_id = u),
    'workout_plans', (select json_agg(row_to_json(x) order by ord) from public.workout_plans x where user_id = u),
    'exercise_muscles', (select json_agg(row_to_json(x)) from public.exercise_muscles x where user_id = u),
    'saved_workouts', (select json_agg(row_to_json(x) order by ord) from public.saved_workouts x where user_id = u),
    'books', (select json_agg(row_to_json(x) order by ord) from public.books x where user_id = u),
    'book_quotes', (select json_agg(row_to_json(x) order by ord) from public.book_quotes x where user_id = u),
    'topics', (select json_agg(row_to_json(x) order by ord) from public.topics x where user_id = u),
    'tickets', (select json_agg(row_to_json(x) order by ord) from public.tickets x where user_id = u),
    'sprints', (select json_agg(row_to_json(x) order by ord) from public.sprints x where user_id = u),
    'target_dates', (select json_agg(row_to_json(x) order by ord) from public.target_dates x where user_id = u),
    'busy_times', (select json_agg(row_to_json(x) order by ord) from public.busy_times x where user_id = u),
    'goals', (select json_agg(row_to_json(x) order by ord) from public.goals x where user_id = u),
    'goal_entries', (select json_agg(row_to_json(x) order by ord) from public.goal_entries x where user_id = u),
    'goal_steps', (select json_agg(row_to_json(x) order by ord) from public.goal_steps x where user_id = u),
    'places', (select json_agg(row_to_json(x) order by ord) from public.places x where user_id = u),
    'custom_foods', (select json_agg(row_to_json(x) order by ord) from public.custom_foods x where user_id = u),
    'saved_meals', (select json_agg(row_to_json(x) order by ord) from public.saved_meals x where user_id = u),
    'day_log', (select json_agg(json_build_array(day, water_ml, extra_protein_g, supplements) order by day) from public.day_log where user_id = u and day >= f),
    'workout_days', (select json_agg(json_build_array(plan_id, day, kind, day_id, name) order by day) from public.workout_days where user_id = u and day >= f),
    'exercises', (
      with e as materialized (select x.*, dense_rank() over (order by id, name, sets, reps, planned_kg, warmup, rpe, rest, note) - 1 as k from public.workout_exercises x where user_id = u and day >= f)
      select json_build_object(
        'kinds', (select json_agg(json_build_array(id, name, sets, reps, planned_kg, warmup, rpe, rest, note) order by k) from (select distinct on (k) * from e order by k) d),
        'rows', (select json_agg(json_build_array(plan_id, day, k, ord, weight_kg, done) order by day, ord) from e))),
    'cardio', (select json_agg(json_build_array(id, day, ord, kind, name, minutes, distance_km, effort, kcal, done, series_id) order by day, ord) from public.cardio where user_id = u and day >= f),
    'reading_sessions', (select json_agg(json_build_array(id, ord, book_id, day, unit, amount, note) order by ord) from public.reading_sessions where user_id = u and day >= f),
    'study_sessions', (select json_agg(json_build_array(id, ord, topic_id, ticket_id, day, minutes, note) order by ord) from public.study_sessions where user_id = u and day >= f),
    'meals', (
      with m as materialized (select x.*, dense_rank() over (order by name, serving, nutrients) - 1 as k from public.meal_items x where user_id = u and day >= f)
      select json_build_object(
        'kinds', (select json_agg(json_build_array(name, serving, nutrients) order by k) from (select distinct on (k) * from m order by k) d),
        'rows', (select json_agg(json_build_array(day, id, slot, ord, k, quantity, eaten) order by day, ord) from m)))
  );
end $$;

create or replace function public.save_changes(p jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare
  u text := (select auth.uid());
  -- parents first. Only these names are ever placed in a statement
  names constant text[] := array['profiles', 'photos', 'tasks', 'body_entries', 'day_log', 'supplements', 'workout_plans', 'workout_days', 'workout_exercises',
    'exercise_muscles', 'cardio', 'saved_workouts', 'books', 'reading_sessions', 'book_quotes', 'topics', 'sprints', 'tickets', 'target_dates', 'busy_times', 'study_sessions', 'goals', 'goal_entries',
    'goal_steps', 'places', 'custom_foods', 'meal_items', 'saved_meals'];
  t text; rows jsonb; sent text[]; cols text; sets text; keys text; matches text; rev bigint;
begin
  if u is null or u is distinct from p ->> 'user' then raise exception 'not signed in' using errcode = '42501'; end if;

  for i in reverse array_length(names, 1)..1 loop
    t := names[i]; rows := p -> 'del' -> t;
    continue when rows is null or t = 'profiles';
    if jsonb_array_length(rows) > 5000 then raise exception 'too many rows' using errcode = '54000'; end if;
    select string_agg(format('x.%1$I = k.%1$I', a.attname), ' and ') into matches
      from pg_catalog.pg_index n join pg_catalog.pg_attribute a on a.attrelid = n.indrelid and a.attnum = any (n.indkey)
      where n.indrelid = format('public.%I', t)::regclass and n.indisprimary and a.attname <> 'user_id';
    execute format('delete from public.%1$I x using jsonb_populate_recordset(null::public.%1$I, $1) k where x.user_id = $2 and %2$s', t, matches) using rows, u;
  end loop;

  foreach t in array names loop
    rows := p -> 'put' -> t;
    continue when rows is null;
    if jsonb_array_length(rows) > 5000 then raise exception 'too many rows' using errcode = '54000'; end if;
    -- only the columns that were sent: an older open tab does not know the newest ones, and must not empty them
    select array_agg(distinct k) || 'user_id'::text into sent from jsonb_array_elements(rows) r, jsonb_object_keys(r) k;
    select string_agg(quote_ident(a.attname), ', ' order by a.attnum),
           string_agg(format('%1$I = excluded.%1$I', a.attname), ', ') filter (where not a.attnum = any (n.indkey) and not (t = 'day_log' and a.attname = 'supplements')),
           string_agg(quote_ident(a.attname), ', ') filter (where a.attnum = any (n.indkey))
      into cols, sets, keys
      from pg_catalog.pg_attribute a join pg_catalog.pg_index n on n.indrelid = a.attrelid and n.indisprimary
      where a.attrelid = format('public.%I', t)::regclass and a.attnum > 0 and not a.attisdropped and a.attname not in ('created_at', 'history_rev') and a.attname = any (sent);
    execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_recordset(null::public.%1$I, (select jsonb_agg(r || jsonb_build_object(''user_id'', $2)) from jsonb_array_elements($1) r)) on conflict (%3$s) do update set %4$s', t, cols, keys, sets) using rows, u;
  end loop;

  update public.day_log d set supplements = coalesce((select array_agg(s order by n) from (
      select s, min(n) as n from unnest(d.supplements || x.add) with ordinality q(s, n) where not s = any (x.del) group by s) z), '{}')
    from jsonb_to_recordset(p -> 'ticks') as x(day date, add text[], del text[])
    where d.user_id = u and d.day = x.day;

  if (p ->> 'old')::boolean then update public.profiles set history_rev = history_rev + 1 where user_id = u; end if;
  select history_rev into rev from public.profiles where user_id = u;
  return rev;
end $$;
