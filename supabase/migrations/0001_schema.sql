-- ============================================================
-- WildWatch schema
--
-- Run this once against a fresh Supabase project (SQL Editor,
-- or `supabase db push` if you use the CLI). It creates every
-- table, the row-level-security policies that let students and
-- lecturers see only what they should, and two helper RPCs that
-- the client relies on. See README.md for the full setup flow.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- profiles: one row per auth.users row. role decides whether the
-- account can own/edit activity content (lecturer) or only join
-- and submit (student). Students normally use anonymous auth and
-- never see this distinction; lecturers sign up with a real email.
-- ------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('lecturer', 'student')),
  display_name text,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "profiles: read own" on profiles
  for select using (auth.uid() = id);

create policy "profiles: update own" on profiles
  for update using (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user is created
-- (both anonymous student sign-ins and real lecturer sign-ups).
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', 'New user'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- A signed-in (non-anonymous) user calls this once to become a
-- lecturer able to create and own activity sets. This is a simple
-- self-service upgrade suitable for a small course deployment —
-- for a larger rollout, gate it with an email-domain check or an
-- invite code instead of leaving it open to any authenticated user.
create or replace function become_lecturer()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update profiles set role = 'lecturer' where id = auth.uid();
end;
$$;

-- ------------------------------------------------------------
-- activity_sets: one deployable field activity (a course's map +
-- stations). A lecturer can own several (different units, terms).
-- ------------------------------------------------------------
create table if not exists activity_sets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  join_code text not null unique,
  centre_lat double precision not null,
  centre_lng double precision not null,
  default_zoom int not null default 18,
  proximity_metres int not null default 40,
  is_active boolean not null default true,
  lecturer_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table activity_sets enable row level security;

create policy "activity_sets: lecturer manages own" on activity_sets
  for all using (auth.uid() = lecturer_id) with check (auth.uid() = lecturer_id);

-- Students never query this table directly by id scan — they look
-- an activity set up by join code through the RPC below, which is
-- SECURITY DEFINER and bypasses RLS deliberately for that one path.
create or replace function get_activity_set_by_join_code(code text)
returns activity_sets
language sql
security definer
set search_path = public
stable
as $$
  select * from activity_sets where join_code = upper(code) and is_active = true limit 1;
$$;

-- ------------------------------------------------------------
-- sites: mapped boundary areas within an activity set.
-- ------------------------------------------------------------
create table if not exists sites (
  id uuid primary key default gen_random_uuid(),
  activity_set_id uuid not null references activity_sets(id) on delete cascade,
  name text not null,
  sw_lat double precision not null,
  sw_lng double precision not null,
  ne_lat double precision not null,
  ne_lng double precision not null,
  color text not null default '#22c55e'
);

alter table sites enable row level security;

create policy "sites: readable by anyone" on sites for select using (true);

create policy "sites: lecturer manages own" on sites
  for all using (
    exists (select 1 from activity_sets a where a.id = sites.activity_set_id and a.lecturer_id = auth.uid())
  ) with check (
    exists (select 1 from activity_sets a where a.id = sites.activity_set_id and a.lecturer_id = auth.uid())
  );

-- ------------------------------------------------------------
-- stations: observation or rescue points. Type-specific fields
-- (title/animal name, quiz, treatments, worksheet fields, etc.)
-- live in `data` jsonb so the schema stays stable as content
-- evolves — this is what makes the app a reusable framework
-- rather than hard-coded to one field trip.
-- ------------------------------------------------------------
create table if not exists stations (
  id uuid primary key default gen_random_uuid(),
  activity_set_id uuid not null references activity_sets(id) on delete cascade,
  site_id uuid references sites(id) on delete set null,
  type text not null check (type in ('observation', 'rescue')),
  lat double precision not null,
  lng double precision not null,
  zone text default '',
  emoji text default '📍',
  sort_order int default 0,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists stations_activity_set_idx on stations(activity_set_id);

alter table stations enable row level security;

create policy "stations: readable by anyone" on stations for select using (true);

create policy "stations: lecturer manages own" on stations
  for all using (
    exists (select 1 from activity_sets a where a.id = stations.activity_set_id and a.lecturer_id = auth.uid())
  ) with check (
    exists (select 1 from activity_sets a where a.id = stations.activity_set_id and a.lecturer_id = auth.uid())
  );

create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists stations_touch_updated_at on stations;
create trigger stations_touch_updated_at
  before update on stations
  for each row execute function touch_updated_at();

-- ------------------------------------------------------------
-- participants: one row per (auth user, activity set). Students
-- join anonymously — auth.uid() from an anonymous sign-in becomes
-- auth_user_id, so their identity is stable across the session
-- without needing a password, while still being a real database
-- identity RLS can key off.
-- ------------------------------------------------------------
create table if not exists participants (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  activity_set_id uuid not null references activity_sets(id) on delete cascade,
  display_name text not null,
  student_id text,
  device_id text,
  created_at timestamptz not null default now(),
  unique (auth_user_id, activity_set_id)
);

alter table participants enable row level security;

create policy "participants: self manages own" on participants
  for all using (auth.uid() = auth_user_id) with check (auth.uid() = auth_user_id);

create policy "participants: lecturer reads own activity set" on participants
  for select using (
    exists (select 1 from activity_sets a where a.id = participants.activity_set_id and a.lecturer_id = auth.uid())
  );

-- ------------------------------------------------------------
-- station_progress: current status per participant per station —
-- what the map/drawer reads to know what's done.
-- ------------------------------------------------------------
create table if not exists station_progress (
  participant_id uuid not null references participants(id) on delete cascade,
  station_id uuid not null references stations(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'found', 'completed')),
  score_earned int not null default 0,
  answers jsonb,
  treatment_selected jsonb,
  quiz_correct int,
  updated_at timestamptz not null default now(),
  primary key (participant_id, station_id)
);

alter table station_progress enable row level security;

create policy "station_progress: self manages own" on station_progress
  for all using (
    exists (select 1 from participants p where p.id = station_progress.participant_id and p.auth_user_id = auth.uid())
  ) with check (
    exists (select 1 from participants p where p.id = station_progress.participant_id and p.auth_user_id = auth.uid())
  );

create policy "station_progress: lecturer reads own activity set" on station_progress
  for select using (
    exists (
      select 1 from participants p
      join activity_sets a on a.id = p.activity_set_id
      where p.id = station_progress.participant_id and a.lecturer_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- submissions: append-only log of every observation/quiz/treatment
-- a student submits. This is what survives even if a device is
-- lost or its storage is cleared, and what a lecturer can export
-- for grading.
-- ------------------------------------------------------------
create table if not exists submissions (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references participants(id) on delete cascade,
  activity_set_id uuid not null references activity_sets(id) on delete cascade,
  station_id uuid not null references stations(id) on delete cascade,
  kind text not null check (kind in ('observation', 'quiz', 'treatment')),
  payload jsonb not null default '{}'::jsonb,
  score_delta int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists submissions_activity_set_idx on submissions(activity_set_id);
create index if not exists submissions_participant_idx on submissions(participant_id);

alter table submissions enable row level security;

create policy "submissions: self inserts and reads own" on submissions
  for all using (
    exists (select 1 from participants p where p.id = submissions.participant_id and p.auth_user_id = auth.uid())
  ) with check (
    exists (select 1 from participants p where p.id = submissions.participant_id and p.auth_user_id = auth.uid())
  );

create policy "submissions: lecturer reads own activity set" on submissions
  for select using (
    exists (select 1 from activity_sets a where a.id = submissions.activity_set_id and a.lecturer_id = auth.uid())
  );
