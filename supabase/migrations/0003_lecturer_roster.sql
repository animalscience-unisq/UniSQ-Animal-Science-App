-- ============================================================
-- WildWatch — lecturer roster visibility
-- Run this in the Supabase SQL Editor after 0001 and 0002.
--
-- Lets any signed-in lecturer see the display names of OTHER
-- lecturer profiles (not students' profiles), so the admin panel's
-- Lecturers tab can show who already has an account. Safe to re-run.
-- ============================================================

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_select_own_or_lecturer_roster" on public.profiles;

create policy "profiles_select_own_or_lecturer_roster" on public.profiles
  for select using (
    auth.uid() = id
    or (
      role = 'lecturer'
      and exists (select 1 from public.profiles me where me.id = auth.uid() and me.role = 'lecturer')
    )
  );
