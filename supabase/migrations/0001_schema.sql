-- ============================================================
-- WildWatch — initial schema
-- Run this once in the Supabase SQL Editor (Dashboard → SQL Editor
-- → New query → paste → Run) on a fresh project.
-- ============================================================

-- ---- profiles: one row per authenticated user, tracks role ----
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'lecturer')),
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- Automatically create a profile row whenever a new auth user signs up
-- (anonymous student sign-ins included — they default to role 'student').
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Called by the app right after a lecturer signs up, to upgrade their
-- own profile to role 'lecturer'. Runs as the caller (not security
-- definer) so a student can never call this to promote themselves to
-- a *different* user's row — only their own, via auth.uid().
create or replace function public.become_lecturer()
returns void
language sql
security invoker
as $$
  update public.profiles set role = 'lecturer' where id = auth.uid();
$$;

-- ---- activity_sets: one deployable field activity ----
create table if not exists public.activity_sets (
  id uuid primary key default gen_random_uuid(),
  lecturer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text not null default '',
  join_code text not null unique,
  centre_lat double precision not null,
  centre_lng double precision not null,
  default_zoom int not null default 18,
  proximity_metres int not null default 40,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists activity_sets_join_code_idx on public.activity_sets (upper(join_code));

alter table public.activity_sets enable row level security;

drop policy if exists "activity_sets_select_active" on public.activity_sets;
create policy "activity_sets_select_active" on public.activity_sets
  for select using (is_active or lecturer_id = auth.uid());

drop policy if exists "activity_sets_lecturer_all" on public.activity_sets;
create policy "activity_sets_lecturer_all" on public.activity_sets
  for all using (lecturer_id = auth.uid()) with check (lecturer_id = auth.uid());

-- ---- sites: mapped boundary areas within an activity set ----
create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  activity_set_id uuid not null references public.activity_sets(id) on delete cascade,
  name text not null,
  sw_lat double precision not null,
  sw_lng double precision not null,
  ne_lat double precision not null,
  ne_lng double precision not null,
  color text not null default '#22c55e'
);

alter table public.sites enable row level security;

drop policy if exists "sites_select_all" on public.sites;
create policy "sites_select_all" on public.sites for select using (true);

drop policy if exists "sites_lecturer_write" on public.sites;
create policy "sites_lecturer_write" on public.sites
  for all using (
    exists (select 1 from public.activity_sets a where a.id = activity_set_id and a.lecturer_id = auth.uid())
  ) with check (
    exists (select 1 from public.activity_sets a where a.id = activity_set_id and a.lecturer_id = auth.uid())
  );

-- ---- stations: observation or rescue points ----
create table if not exists public.stations (
  id uuid primary key default gen_random_uuid(),
  activity_set_id uuid not null references public.activity_sets(id) on delete cascade,
  site_id uuid references public.sites(id) on delete set null,
  type text not null check (type in ('observation', 'rescue')),
  lat double precision not null,
  lng double precision not null,
  zone text not null default '',
  emoji text not null default '📍',
  sort_order int not null default 0,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.stations enable row level security;

drop policy if exists "stations_select_all" on public.stations;
create policy "stations_select_all" on public.stations for select using (true);

drop policy if exists "stations_lecturer_write" on public.stations;
create policy "stations_lecturer_write" on public.stations
  for all using (
    exists (select 1 from public.activity_sets a where a.id = activity_set_id and a.lecturer_id = auth.uid())
  ) with check (
    exists (select 1 from public.activity_sets a where a.id = activity_set_id and a.lecturer_id = auth.uid())
  );

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists stations_touch_updated_at on public.stations;
create trigger stations_touch_updated_at
  before update on public.stations
  for each row execute function public.touch_updated_at();

drop trigger if exists activity_sets_touch_updated_at on public.activity_sets;
create trigger activity_sets_touch_updated_at
  before update on public.activity_sets
  for each row execute function public.touch_updated_at();

-- ---- participants: one row per student per activity set ----
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  activity_set_id uuid not null references public.activity_sets(id) on delete cascade,
  display_name text not null,
  student_id text,
  device_id text not null,
  created_at timestamptz not null default now(),
  unique (auth_user_id, activity_set_id)
);

alter table public.participants enable row level security;

drop policy if exists "participants_select_own_or_lecturer" on public.participants;
create policy "participants_select_own_or_lecturer" on public.participants
  for select using (
    auth_user_id = auth.uid()
    or exists (select 1 from public.activity_sets a where a.id = activity_set_id and a.lecturer_id = auth.uid())
  );

drop policy if exists "participants_upsert_own" on public.participants;
create policy "participants_upsert_own" on public.participants
  for insert with check (auth_user_id = auth.uid());

drop policy if exists "participants_update_own" on public.participants;
create policy "participants_update_own" on public.participants
  for update using (auth_user_id = auth.uid());

-- ---- station_progress: per-participant completion state ----
create table if not exists public.station_progress (
  participant_id uuid not null references public.participants(id) on delete cascade,
  station_id uuid not null references public.stations(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'found', 'completed')),
  score_earned int not null default 0,
  answers jsonb,
  treatment_selected jsonb,
  quiz_correct int,
  updated_at timestamptz not null default now(),
  primary key (participant_id, station_id)
);

alter table public.station_progress enable row level security;

drop policy if exists "progress_select_own_or_lecturer" on public.station_progress;
create policy "progress_select_own_or_lecturer" on public.station_progress
  for select using (
    exists (select 1 from public.participants p where p.id = participant_id and p.auth_user_id = auth.uid())
    or exists (
      select 1 from public.participants p
      join public.activity_sets a on a.id = p.activity_set_id
      where p.id = participant_id and a.lecturer_id = auth.uid()
    )
  );

drop policy if exists "progress_upsert_own" on public.station_progress;
create policy "progress_upsert_own" on public.station_progress
  for insert with check (
    exists (select 1 from public.participants p where p.id = participant_id and p.auth_user_id = auth.uid())
  );

drop policy if exists "progress_update_own" on public.station_progress;
create policy "progress_update_own" on public.station_progress
  for update using (
    exists (select 1 from public.participants p where p.id = participant_id and p.auth_user_id = auth.uid())
  );

-- ---- submissions: append-only log of every answer/quiz/treatment ----
create table if not exists public.submissions (
  id text primary key,
  participant_id uuid not null references public.participants(id) on delete cascade,
  activity_set_id uuid not null references public.activity_sets(id) on delete cascade,
  station_id uuid not null references public.stations(id) on delete cascade,
  kind text not null check (kind in ('observation', 'quiz', 'treatment')),
  payload jsonb not null default '{}'::jsonb,
  score_delta int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.submissions enable row level security;

drop policy if exists "submissions_select_own_or_lecturer" on public.submissions;
create policy "submissions_select_own_or_lecturer" on public.submissions
  for select using (
    exists (select 1 from public.participants p where p.id = participant_id and p.auth_user_id = auth.uid())
    or exists (select 1 from public.activity_sets a where a.id = activity_set_id and a.lecturer_id = auth.uid())
  );

drop policy if exists "submissions_insert_own" on public.submissions;
create policy "submissions_insert_own" on public.submissions
  for insert with check (
    exists (select 1 from public.participants p where p.id = participant_id and p.auth_user_id = auth.uid())
  );

-- ---- RPC: look up an activity set by its student-facing join code ----
create or replace function public.get_activity_set_by_join_code(code text)
returns public.activity_sets
language sql
security definer set search_path = public
stable
as $$
  select * from public.activity_sets
  where upper(join_code) = upper(code) and is_active
  limit 1;
$$;

grant execute on function public.get_activity_set_by_join_code(text) to anon, authenticated;
grant execute on function public.become_lecturer() to authenticated;
