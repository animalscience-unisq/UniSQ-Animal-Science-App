-- ============================================================
-- WildWatch — simulator-kind activities
-- Run this in the Supabase SQL Editor after 0001 through 0005.
--
-- Not every activity is a GPS walk-around-with-a-map field activity.
-- Some bundled content (e.g. a yards/race/loading handling simulator)
-- is a self-contained, non-GPS interactive page with no real-world
-- sites or stations. `kind` distinguishes the two; a 'simulator' row
-- has no sites/stations of its own and `simulator_key` says which
-- bundled page (from src/lib/simulators.ts in the app) to show.
--
-- No RLS changes needed — the existing activity_sets policies and the
-- get_activity_set_by_join_code() RPC aren't column-specific, so they
-- already cover these new columns.
-- ============================================================

alter table public.activity_sets add column if not exists kind text not null default 'field' check (kind in ('field', 'simulator'));
alter table public.activity_sets add column if not exists simulator_key text;
