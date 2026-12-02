-- ============================================================
-- WildWatch — lecturer roster visibility
-- Run this in the Supabase SQL Editor after 0001 and 0002.
--
-- Lets any signed-in lecturer see the display names of OTHER
-- lecturer profiles (not students' profiles), so the admin panel's
-- Lecturers tab can show who already has an account. Safe to re-run.
--
-- IMPORTANT: the lecturer-check used to be a subquery directly on
-- public.profiles inside the policy itself. That subquery is ALSO
-- subject to this same RLS policy, so Postgres has to evaluate the
-- policy to run the subquery, which needs the policy evaluated again,
-- forever — "infinite recursion detected in policy for relation
-- profiles" (error 42P17). The fix is to do that check inside a
-- SECURITY DEFINER function, which runs with elevated privileges and
-- bypasses RLS entirely, so it can read profiles directly without
-- re-triggering the policy.
-- ============================================================

create or replace function public.is_lecturer(uid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles where id = uid and role = 'lecturer'
  );
$$;

grant execute on function public.is_lecturer(uuid) to authenticated, anon;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_select_own_or_lecturer_roster" on public.profiles;

create policy "profiles_select_own_or_lecturer_roster" on public.profiles
  for select using (
    auth.uid() = id
    or (
      role = 'lecturer'
      and public.is_lecturer(auth.uid())
    )
  );
