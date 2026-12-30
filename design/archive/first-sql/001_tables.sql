-- Daybook tables. PostgreSQL 17 on AWS Amplify.
-- Rules used everywhere:
--   * the key starts with user_id, so one person's rows sit together and every query uses the key
--   * ids are UUIDs made in the browser, so a new row shows at once and a retry can't create it twice
--   * "day" is the user's own calendar date, never a UTC timestamp
--   * weights are kg, water is ml, distances are km. Units are only for display
--   * links between tables include user_id, so a row can never point at someone else's row

create table public.profiles (
  user_id         text primary key default auth.uid() references auth."user"(id) on delete cascade,
  name            text not null default '' check (length(name) <= 40),
  weight_unit     text not null default 'kg' check (weight_unit in ('kg','lb')),
  look            text not null default 'auto' check (look in ('light','dark','auto')),
  palette         text not null default 'aubergine',
  hidden_sections text[] not null default '{}',
  weekly_checkin  boolean not null default true,
  avatar_id       uuid,
  burn_goal_kcal  int  not null default 300,
  read_goal_pages int  not null default 30,
  books_goal_year int  not null default 24,
  study_goal_min  int  not null default 30,
  water_goal_ml   int  not null default 2000,
  goal_weight_kg  numeric(5,2),
  nutrient_goals  jsonb not null default '{"kcal":2200,"protein_g":140,"carbs_g":240,"fat_g":75}',
  tracked_lifts   text[] not null default '{}',
  created_at      timestamptz not null default now()
);

-- small pictures, kept apart so lists never load them. A changed picture gets a new id, so the browser can keep each one forever
create table public.photos (
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  id      uuid not null default gen_random_uuid(),
  data    text not null check (length(data) <= 400000),
  primary key (user_id, id)
);

create table public.tasks (
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  id         uuid not null default gen_random_uuid(),
  label      text not null check (length(label) between 1 and 300),
  done_at    timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index tasks_open on public.tasks (user_id, created_at) where done_at is null;

create table public.body_entries (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  day       date not null,
  weight_kg numeric(5,2) not null check (weight_kg between 20 and 500),
  height_cm numeric(4,1) check (height_cm between 50 and 272),
  primary key (user_id, day)
);

-- one row a day: water, protein typed in by hand, and the supplements taken
create table public.day_log (
  user_id         text not null default auth.uid() references auth."user"(id) on delete cascade,
  day             date not null,
  water_ml        int  not null default 0 check (water_ml between 0 and 30000),
  extra_protein_g real not null default 0,
  supplements     uuid[] not null default '{}',
  primary key (user_id, day)
);

create table public.supplements (
  user_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  id          uuid not null default gen_random_uuid(),
  name        text not null,
  dose        text not null default '',
  meal        text not null default 'b' check (meal in ('b','l','d','n')),
  weekdays    smallint[] not null default '{0,1,2,3,4,5,6}',   -- 0 is Monday
  since       date not null,
  archived_on date,                                             -- hidden, but history keeps its name
  primary key (user_id, id)
);

-- Gym -----------------------------------------------------------------------------------------
-- the repeating cycle is one document: it is always read and saved whole
create table public.workout_plans (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  id        uuid not null default gen_random_uuid(),
  name      text not null,
  start_day date not null,
  days      int  not null check (days between 1 and 400),
  cycle     jsonb not null check (jsonb_typeof(cycle) = 'array'),
  is_active boolean not null default false,
  primary key (user_id, id)
);
create unique index one_active_plan on public.workout_plans (user_id) where is_active;

-- a day appears here only once the user ticks or changes something. Before that it is worked out from the plan
create table public.workout_days (
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  day     date not null,
  plan_id uuid,
  name    text not null default '',
  custom  boolean not null default false,
  primary key (user_id, day),
  foreign key (user_id, plan_id) references public.workout_plans (user_id, id) on delete set null (plan_id)
);

create table public.workout_exercises (
  user_id   text not null default auth.uid(),
  day       date not null,
  id        uuid not null default gen_random_uuid(),
  position  smallint not null default 0,
  exercise  text not null,
  sets      smallint not null default 3,
  reps      text not null default '10',
  warmups   smallint not null default 0,
  rpe       text not null default '',
  rest      text not null default '',
  note      text not null default '',
  weight_kg numeric(6,2),
  done      boolean not null default false,
  volume_kg numeric generated always as (coalesce(weight_kg,0) * sets * coalesce(substring(reps from '^\s*(\d{1,3})')::int, 0)) stored,
  primary key (user_id, day, id),
  foreign key (user_id, day) references public.workout_days (user_id, day) on delete cascade
);
create index lifts_by_name on public.workout_exercises (user_id, lower(exercise), day desc) include (weight_kg) where done and weight_kg is not null;

create table public.exercise_muscles (
  user_id  text not null default auth.uid() references auth."user"(id) on delete cascade,
  exercise text not null,
  muscles  text[] not null,
  primary key (user_id, exercise)
);

create table public.cardio (
  user_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  day         date not null,
  id          uuid not null default gen_random_uuid(),
  kind        text not null,
  name        text not null default '',
  minutes     smallint not null check (minutes > 0),
  distance_km numeric(6,2),
  effort      text not null default 'Medium' check (effort in ('Easy','Medium','Hard')),
  kcal        int not null default 0,
  done        boolean not null default false,
  series_id   uuid,
  primary key (user_id, day, id)
);
create index cardio_series on public.cardio (user_id, series_id, day) where series_id is not null;

-- Books ---------------------------------------------------------------------------------------
create table public.books (
  user_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  id          uuid not null default gen_random_uuid(),
  title       text not null,
  author      text not null default '',
  pages       int,
  chapters    int,
  start_page  int not null default 0,       -- where they were when the book was added
  status      text not null default 'want' check (status in ('want','reading','done')),
  finished_on date,
  rating      smallint check (rating between 0 and 5),
  notes       text not null default '',
  quotes      text[] not null default '{}',
  is_current  boolean not null default false,
  primary key (user_id, id)
);
create unique index one_current_book on public.books (user_id) where is_current;

create table public.reading_sessions (
  user_id text not null default auth.uid(),
  day     date not null,
  id      uuid not null default gen_random_uuid(),
  book_id uuid not null,
  amount  int  not null check (amount > 0),
  unit    text not null default 'pages' check (unit in ('pages','chapters')),
  pages   int  not null,                    -- chapters turned into pages when saved, so totals are a plain sum
  note    text not null default '',
  primary key (user_id, day, id),
  foreign key (user_id, book_id) references public.books (user_id, id) on delete cascade
);
create index sessions_by_book on public.reading_sessions (user_id, book_id, day desc) include (pages);

-- Learning ------------------------------------------------------------------------------------
create table public.topics (
  user_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  id          uuid not null default gen_random_uuid(),
  title       text not null,
  source      text not null default '',
  code        text not null,
  next_number int  not null default 1,
  status      text not null default 'now' check (status in ('now','later','done')),
  finished_on date,
  links       jsonb not null default '[]',
  primary key (user_id, id),
  unique (user_id, code)
);

create table public.tickets (
  user_id     text not null default auth.uid(),
  id          uuid not null default gen_random_uuid(),
  topic_id    uuid not null,
  number      int  not null,
  title       text not null,
  notes       text not null default '',
  status      text not null default 'todo' check (status in ('todo','doing','done')),
  due_day     date,
  plan_kind   text check (plan_kind in ('time','day','week')),
  plan_day    date,
  plan_minute smallint check (plan_minute between 0 and 1439),
  plan_length smallint,
  created_at  timestamptz not null default now(),
  started_at  timestamptz,
  done_on     date,
  primary key (user_id, id),
  unique (user_id, topic_id, number),
  foreign key (user_id, topic_id) references public.topics (user_id, id) on delete cascade
);
create index tickets_planned on public.tickets (user_id, plan_day) where plan_day is not null;

create table public.study_sessions (
  user_id   text not null default auth.uid(),
  day       date not null,
  id        uuid not null default gen_random_uuid(),
  topic_id  uuid not null,
  ticket_id uuid,
  minutes   int  not null check (minutes between 1 and 1440),
  note      text not null default '',
  primary key (user_id, day, id),
  foreign key (user_id, topic_id)  references public.topics  (user_id, id) on delete cascade,
  foreign key (user_id, ticket_id) references public.tickets (user_id, id) on delete set null (ticket_id)
);
create index study_by_topic  on public.study_sessions (user_id, topic_id, day desc) include (minutes);
create index study_by_ticket on public.study_sessions (user_id, ticket_id) where ticket_id is not null;

-- Goals ---------------------------------------------------------------------------------------
create table public.goals (
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  id         uuid not null default gen_random_uuid(),
  parent_id  uuid,
  name       text not null,
  kind       text not null,                 -- hand, steps, run, books, lift, weight
  shelf      text not null check (shelf in ('short','long','year')),
  year       smallint,
  unit       text not null default '',
  base       numeric not null default 0,
  target     numeric,
  lift       text not null default '',
  start_day  date not null,
  due_day    date,
  photo_id   uuid,
  primary key (user_id, id),
  foreign key (user_id, parent_id) references public.goals  (user_id, id) on delete set null (parent_id),
  foreign key (user_id, photo_id)  references public.photos (user_id, id) on delete set null (photo_id)
);
create index goals_parent on public.goals (user_id, parent_id) where parent_id is not null;

create table public.goal_entries (
  user_id text not null default auth.uid(),
  goal_id uuid not null,
  id      uuid not null default gen_random_uuid(),
  day     date not null,
  amount  numeric not null,
  primary key (user_id, goal_id, id),
  foreign key (user_id, goal_id) references public.goals (user_id, id) on delete cascade
);
create table public.goal_steps (
  user_id  text not null default auth.uid(),
  goal_id  uuid not null,
  id       uuid not null default gen_random_uuid(),
  position smallint not null default 0,
  label    text not null,
  done_on  date,
  primary key (user_id, goal_id, id),
  foreign key (user_id, goal_id) references public.goals (user_id, id) on delete cascade
);
create table public.places (
  user_id  text not null default auth.uid() references auth."user"(id) on delete cascade,
  id       uuid not null default gen_random_uuid(),
  name     text not null,
  when_txt text not null default '',
  been     boolean not null default false,
  photo_id uuid,
  primary key (user_id, id),
  foreign key (user_id, photo_id) references public.photos (user_id, id) on delete set null (photo_id)
);

-- Food ----------------------------------------------------------------------------------------
-- the built-in food list ships inside the app, so searching it costs no requests. Only the user's own foods are here
create table public.custom_foods (
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  id        uuid not null default gen_random_uuid(),
  name      text not null,
  serving   text not null default '',
  nutrients real[] not null check (cardinality(nutrients) = 10),
  primary key (user_id, id)
);
-- the numbers are copied onto each item, so editing a food later never changes the past
create table public.meal_items (
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  day        date not null,
  id         uuid not null default gen_random_uuid(),
  slot       text not null check (slot in ('b','l','d','s')),
  eaten      boolean not null default false,
  quantity   real not null default 1 check (quantity > 0),
  kcal       real not null default 0,
  protein_g  real not null default 0,
  carbs_g    real not null default 0,
  fat_g      real not null default 0,
  minerals   real[] not null default '{0,0,0,0,0,0}',   -- calcium, iron, magnesium, potassium, zinc, vitamin D
  name       text not null,
  serving    text not null default '',
  primary key (user_id, day, id)
);
create table public.saved_meals (
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  id      uuid not null default gen_random_uuid(),
  name    text not null,
  slot    text not null,
  items   jsonb not null,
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
