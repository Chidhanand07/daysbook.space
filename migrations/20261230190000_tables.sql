-- Daybook tables. PostgreSQL 17 on AWS Amplify.
-- Rules used everywhere:
--   * every key starts with user_id, so one person's rows sit together and no query reads anyone else's
--   * ids are short random texts made in the browser, so a new row shows at once and a retry can't create it twice
--   * "day" is the user's own calendar date, never a UTC timestamp
--   * weights are kg, water is ml, distances are km. Units are only for display
--   * "ord" keeps the order the user sees

create table public.profiles (
  user_id         text primary key default auth.uid() references auth."user"(id) on delete cascade,
  name            text not null default '' check (length(name) <= 80),
  photo_id        text,
  look            text not null default 'light' check (look in ('light', 'dark', 'auto')),
  palette         text not null default 'aubergine' check (length(palette) <= 30),
  weight_unit     text not null default 'kg' check (weight_unit in ('kg', 'lb')),
  weekly_checkin  boolean not null default true,
  hidden_sections text[] not null default '{}',
  goals           jsonb not null default '{}',   -- the daily goals set in Profile
  active_plan     text not null default '',
  current_book    text not null default '',
  tracked_lifts   text[] not null default '{}',
  manual_lifts    jsonb not null default '{}',   -- best lifts typed in by hand: {exercise: {day: kg}}
  skipped_week    date,                          -- "Not now" on the weekly weight question
  timer           jsonb,                         -- the running study timer
  planner         jsonb not null default '{}',   -- how the calendar was last shown
  history_rev     bigint not null default extract(epoch from now())::bigint,        -- goes up when an old day changes, so other devices reload their history
  created_at      timestamptz not null default now()
);

-- small pictures. A changed picture gets a new id, so a browser can keep each one forever
create table public.photos (
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  id      text not null check (length(id) <= 60),
  data    text not null check (length(data) <= 700000 and data like 'data:image/%'),
  primary key (user_id, id)
);

create table public.tasks (
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  id      text not null check (length(id) <= 60),
  ord     int not null,
  label   text not null check (length(label) <= 500),
  done_on date,
  primary key (user_id, id)
);
create index tasks_done on public.tasks (user_id, done_on);

create table public.body_entries (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  day       date not null,
  weight_kg numeric(8,4) not null check (weight_kg > 0),
  height_cm numeric(5,1) not null check (height_cm > 0),
  primary key (user_id, day)
);

create table public.day_log (
  user_id         text not null default auth.uid() references auth."user"(id) on delete cascade,
  day             date not null,
  water_ml        int not null default 0 check (water_ml between 0 and 100000),
  extra_protein_g real not null default 0,
  supplements     text[] not null default '{}',  -- names, so history survives when a supplement is removed
  primary key (user_id, day)
);

create table public.supplements (
  user_id  text not null default auth.uid() references auth."user"(id) on delete cascade,
  id       text not null check (length(id) <= 60),
  ord      int not null,
  name     text not null check (length(name) <= 200),
  dose     text not null default '' check (length(dose) <= 200),
  meal     text not null check (meal in ('b', 'l', 'd', 'n')),
  weekdays smallint[] not null,                  -- 0 is Monday
  since    date not null,
  primary key (user_id, id)
);

-- Gym -----------------------------------------------------------------------------------------
-- the repeating days are one document: they are always read and saved together.
-- future workouts are worked out from it, so a year-long plan is one row
create table public.workout_plans (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  id        text not null check (length(id) <= 60),
  ord       int not null,
  name      text not null check (length(name) <= 200),
  start_day date not null,
  days      int not null check (days between 1 and 400),
  cycle     jsonb not null check (jsonb_typeof(cycle) = 'array' and pg_column_size(cycle) < 200000),
  primary key (user_id, id)
);

-- a day is stored only once the user ticks or changes something
create table public.workout_days (
  user_id text not null default auth.uid(),
  plan_id text not null,
  day     date not null,
  kind    text not null check (kind in ('plan', 'snap', 'custom')),
  day_id  text not null default '',
  name    text not null default '' check (length(name) <= 200),
  primary key (user_id, day, plan_id),
  foreign key (user_id, plan_id) references public.workout_plans (user_id, id) on delete cascade
);
create index workout_days_plan on public.workout_days (user_id, plan_id);

create table public.workout_exercises (
  user_id    text not null default auth.uid(),
  plan_id    text not null,
  day        date not null,
  id         text not null check (length(id) <= 60),
  ord        int not null,
  name       text not null check (length(name) <= 200),
  sets       text not null default '' check (length(sets) <= 40),
  reps       text not null default '' check (length(reps) <= 40),
  planned_kg numeric(8,4),
  weight_kg  numeric(8,4),
  done       boolean,
  warmup     text not null default '' check (length(warmup) <= 40),
  rpe        text not null default '' check (length(rpe) <= 40),
  rest       text not null default '' check (length(rest) <= 40),
  note       text not null default '' check (length(note) <= 2000),
  primary key (user_id, day, plan_id, id),
  foreign key (user_id, day, plan_id) references public.workout_days (user_id, day, plan_id) on delete cascade
);

create table public.exercise_muscles (
  user_id  text not null default auth.uid() references auth."user"(id) on delete cascade,
  exercise text not null check (length(exercise) <= 200),
  muscles  text[] not null,
  primary key (user_id, exercise)
);

create table public.cardio (
  user_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  id          text not null check (length(id) <= 60),
  day         date not null,
  ord         int not null,
  kind        text not null check (length(kind) <= 40),
  name        text not null default '' check (length(name) <= 200),
  minutes     numeric(7,2),
  distance_km numeric(8,3),
  effort      text not null check (effort in ('Easy', 'Medium', 'Hard')),
  kcal        numeric(8,1),
  done        boolean not null default false,
  series_id   text not null default '',
  primary key (user_id, id)
);
create index cardio_day on public.cardio (user_id, day);

create table public.saved_workouts (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  id        text not null check (length(id) <= 60),
  ord       int not null,
  name      text not null check (length(name) <= 200),
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array' and pg_column_size(exercises) < 50000),
  saved_on  date not null,
  primary key (user_id, id)
);

-- Books ---------------------------------------------------------------------------------------
create table public.books (
  user_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  id          text not null check (length(id) <= 60),
  ord         int not null,
  title       text not null check (length(title) <= 500),
  author      text not null default '' check (length(author) <= 500),
  pages       numeric(8,1),
  chapters    numeric(8,1),
  base        numeric(8,1) not null default 0,   -- where they were when the book was added
  base_unit   text not null check (base_unit in ('pages', 'chapters')),
  status      text not null check (status in ('want', 'reading', 'done')),
  finished_on date,
  forced      boolean not null default false,    -- marked finished without logging every page
  rating      smallint not null default 0 check (rating between 0 and 5),
  notes       text not null default '' check (length(notes) <= 50000),
  cover       smallint not null default 0,
  photo_id    text,
  primary key (user_id, id)
);

create table public.reading_sessions (
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  id      text not null check (length(id) <= 60),
  ord     int not null,
  book_id text,
  day     date not null,
  unit    text not null check (unit in ('pages', 'chapters')),
  amount  numeric(8,1) not null,
  note    text not null default '' check (length(note) <= 5000),
  primary key (user_id, id),
  foreign key (user_id, book_id) references public.books (user_id, id) on delete set null (book_id)
);
create index reading_day on public.reading_sessions (user_id, day);
create index reading_book on public.reading_sessions (user_id, book_id);

create table public.book_quotes (
  user_id  text not null default auth.uid(),
  book_id  text not null,
  id       text not null check (length(id) <= 60),
  ord      int not null,
  line     text not null check (length(line) <= 5000),
  page     int,
  thought  text not null default '' check (length(thought) <= 5000),
  saved_on date not null,
  primary key (user_id, book_id, id),
  foreign key (user_id, book_id) references public.books (user_id, id) on delete cascade
);

-- Learning ------------------------------------------------------------------------------------
create table public.topics (
  user_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  id          text not null check (length(id) <= 60),
  ord         int not null,
  title       text not null check (length(title) <= 300),
  source      text not null default '' check (length(source) <= 300),
  why         text not null default '' check (length(why) <= 5000),
  week_goal   text not null default '' check (length(week_goal) <= 20),
  code        text not null check (length(code) <= 40),
  last_number int not null default 0,
  status      text not null check (status in ('now', 'later', 'done')),
  finished_on date,
  notes       text not null default '' check (length(notes) <= 50000),
  links       jsonb not null default '[]' check (pg_column_size(links) < 100000),
  primary key (user_id, id)
);

create table public.tickets (
  user_id  text not null default auth.uid(),
  id       text not null check (length(id) <= 60),
  ord      int not null,
  topic_id text not null,
  number   int not null,
  title    text not null check (length(title) <= 500),
  note     text not null default '' check (length(note) <= 50000),
  due_day  date,
  plan     jsonb,                                -- its place on the calendar
  status   text not null check (status in ('todo', 'doing', 'done')),
  log      jsonb not null default '[]' check (pg_column_size(log) < 100000), -- each move between columns
  primary key (user_id, id),
  foreign key (user_id, topic_id) references public.topics (user_id, id) on delete cascade
);
create index tickets_topic on public.tickets (user_id, topic_id, number);

create table public.study_sessions (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  id        text not null check (length(id) <= 60),
  ord       int not null,
  topic_id  text,
  ticket_id text not null default '',
  day       date not null,
  minutes   numeric(7,1) not null,
  note      text not null default '' check (length(note) <= 5000),
  primary key (user_id, id),
  foreign key (user_id, topic_id) references public.topics (user_id, id) on delete set null (topic_id)
);
create index study_day on public.study_sessions (user_id, day);
create index study_topic on public.study_sessions (user_id, topic_id);

-- Goals ---------------------------------------------------------------------------------------
create table public.goals (
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  id         text not null check (length(id) <= 60),
  ord        int not null,
  name       text not null check (length(name) <= 300),
  kind       text not null check (length(kind) <= 20),
  shelf      text not null check (shelf in ('short', 'year', 'long')),
  year       smallint,
  target     numeric,
  unit       text not null default '' check (length(unit) <= 40),
  base       numeric,
  from_value numeric not null default 0,
  lift       text not null default '' check (length(lift) <= 200),
  start_day  date not null,
  due_day    date,
  photo_id   text,
  parent_id  text not null default '',
  primary key (user_id, id)
);

create table public.goal_entries (
  user_id text not null default auth.uid(),
  goal_id text not null,
  id      text not null check (length(id) <= 60),
  ord     int not null,
  day     date not null,
  amount  numeric not null,
  primary key (user_id, goal_id, id),
  foreign key (user_id, goal_id) references public.goals (user_id, id) on delete cascade
);

create table public.goal_steps (
  user_id text not null default auth.uid(),
  goal_id text not null,
  id      text not null check (length(id) <= 60),
  ord     int not null,
  label   text not null check (length(label) <= 500),
  done_on date,
  primary key (user_id, goal_id, id),
  foreign key (user_id, goal_id) references public.goals (user_id, id) on delete cascade
);

create table public.places (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  id        text not null check (length(id) <= 60),
  ord       int not null,
  name      text not null check (length(name) <= 300),
  when_text text not null default '' check (length(when_text) <= 200),
  been      boolean not null default false,
  photo_id  text,
  primary key (user_id, id)
);

-- Food ----------------------------------------------------------------------------------------
-- the built-in food list ships inside the app, so searching it sends no requests
create table public.custom_foods (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  id        text not null check (length(id) <= 60),
  ord       int not null,
  name      text not null check (length(name) <= 200),
  serving   text not null default '' check (length(serving) <= 200),
  nutrients float8[] not null check (cardinality(nutrients) = 10),
  primary key (user_id, id)
);

-- the numbers are copied onto each item, so editing a food later never changes the past.
-- nutrients: kcal, protein, carbs, fat, calcium, iron, magnesium, potassium, zinc, vitamin D
create table public.meal_items (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  day       date not null,
  id        text not null check (length(id) <= 60),
  slot      text not null check (slot in ('b', 'l', 'd', 's')),
  ord       int not null,
  name      text not null check (length(name) <= 200),
  serving   text not null default '' check (length(serving) <= 200),
  nutrients float8[] not null check (cardinality(nutrients) = 10),
  quantity  float8 not null default 1,
  eaten     boolean not null default false,
  primary key (user_id, day, id)
);

create table public.saved_meals (
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  id      text not null check (length(id) <= 60),
  ord     int not null,
  name    text not null check (length(name) <= 200),
  slot    text not null check (slot in ('b', 'l', 'd', 's')),
  items   jsonb not null check (jsonb_typeof(items) = 'array' and pg_column_size(items) < 50000),
  primary key (user_id, id)
);

-- Security: each signed-in user can reach only their own rows ---------------------------------
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy own_select on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy own_insert on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy own_update on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy own_delete on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
