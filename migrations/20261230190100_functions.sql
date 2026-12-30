-- The app loads with one request and saves with one request.
-- Both functions run as the signed-in user, so row-level security still applies.

-- Everything the app shows, as one answer. The app keeps it, so moving between pages sends nothing.
--   p_from null: the full history, for a new device
--   p_from set:  only days from p_from on. The device already holds the older ones
-- Long lists come as plain arrays instead of named fields, and repeated foods and exercises are sent once.
create function public.app_load(p_today date, p_from date default null) returns json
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

-- Saves a set of changes in one transaction: all of it or none of it. Sending the same set twice changes nothing.
--   p.user  whose changes these are. Refused if someone else has signed in since
--   p.put   {table: [rows]}   add or update
--   p.del   {table: [keys]}   remove
--   p.ticks [{day, add, del}] supplement ticks, merged so two devices can't undo each other
--   p.old   true when a day outside the recent window changed
create function public.save_changes(p jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare
  u text := (select auth.uid());
  -- parents first. Only these names are ever placed in a statement
  names constant text[] := array['profiles', 'photos', 'tasks', 'body_entries', 'day_log', 'supplements', 'workout_plans', 'workout_days', 'workout_exercises',
    'exercise_muscles', 'cardio', 'saved_workouts', 'books', 'reading_sessions', 'book_quotes', 'topics', 'tickets', 'study_sessions', 'goals', 'goal_entries',
    'goal_steps', 'places', 'custom_foods', 'meal_items', 'saved_meals'];
  t text; rows jsonb; cols text; sets text; keys text; matches text; rev bigint;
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
    select string_agg(quote_ident(a.attname), ', ' order by a.attnum),
           string_agg(format('%1$I = excluded.%1$I', a.attname), ', ') filter (where not a.attnum = any (n.indkey) and not (t = 'day_log' and a.attname = 'supplements')),
           string_agg(quote_ident(a.attname), ', ') filter (where a.attnum = any (n.indkey))
      into cols, sets, keys
      from pg_catalog.pg_attribute a join pg_catalog.pg_index n on n.indrelid = a.attrelid and n.indisprimary
      where a.attrelid = format('public.%I', t)::regclass and a.attnum > 0 and not a.attisdropped and a.attname not in ('created_at', 'history_rev');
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

-- two devices can both create ticket number 7. The second one gets the next free number instead
create function public.ticket_number() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.tickets where user_id = new.user_id and topic_id = new.topic_id and number = new.number and id <> new.id)
     and not exists (select 1 from public.tickets where user_id = new.user_id and id = new.id) then
    select max(number) + 1 into new.number from public.tickets where user_id = new.user_id and topic_id = new.topic_id;
    update public.topics set last_number = greatest(last_number, new.number) where user_id = new.user_id and id = new.topic_id;
  end if;
  return new;
end $$;
create trigger ticket_number before insert on public.tickets for each row execute function public.ticket_number();

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace loop
    execute format('revoke execute on function %s from public', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Deleting an account. A user can remove everything they stored, at once and for good.
-- The sign-in itself belongs to Amplify and can only be removed with the owner's AWS access, so it is noted here
-- for scripts/remove-deleted-accounts.sh
create table public.deletion_requests (
  user_id  text primary key references auth."user"(id) on delete cascade,
  asked_at timestamptz not null default now()
);
alter table public.deletion_requests enable row level security; -- no policies: nobody can reach it through the app

create function public.delete_my_data() returns void
language plpgsql security definer set search_path = '' as $$
declare u text := (select auth.uid()); t text;
begin
  if u is null then raise exception 'not signed in' using errcode = '42501'; end if;
  for t in select tablename from pg_catalog.pg_tables where schemaname = 'public' and tablename <> 'deletion_requests' loop
    execute format('delete from public.%I where user_id = $1', t) using u;
  end loop;
  insert into public.deletion_requests (user_id) values (u) on conflict (user_id) do update set asked_at = now();
end $$;
revoke execute on function public.delete_my_data() from public;
grant execute on function public.delete_my_data() to authenticated;
