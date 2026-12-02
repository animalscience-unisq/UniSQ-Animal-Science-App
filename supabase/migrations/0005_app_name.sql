-- ============================================================
-- WildWatch — custom app name support
-- Run this in the Supabase SQL Editor after 0001, 0002, 0003 and 0004.
--
-- Lets a signed-in lecturer rename the whole app (browser tab title,
-- "Add to Home Screen" name, the heading shown while the app is in
-- use, and the join screen) from the admin panel's Icon tab — with no
-- code change or redeploy, the same pattern already used for the
-- custom app icon.
-- ============================================================

alter table public.app_branding add column if not exists app_name text;
