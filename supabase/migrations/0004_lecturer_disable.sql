-- ============================================================
-- WildWatch — revoke a lecturer's access ("delete" a lecturer)
-- Run this in the Supabase SQL Editor after 0001, 0002 and 0003.
--
-- The app's publishable key has no way to permanently delete an
-- auth.users row — that needs the secret/service_role key, which must
-- never be shipped in client code (anyone could use it to read or
-- rewrite every user's data). So "deleting" a lecturer from the admin
-- panel instead flips a `disabled` flag: lecturerSignIn() checks it
-- and refuses to sign a disabled account in, which is the practical
-- effect the lecturer wants (that username/password stops working)
-- without touching Supabase Auth at all. To fully remove the
-- underlying account later, delete it from the Supabase dashboard
-- under Authentication → Users instead — that's the one place this
-- can be done safely, because it runs under your own dashboard login
-- rather than a key embedded in the app.
-- ============================================================

alter table public.profiles add column if not exists disabled boolean not null default false;

-- Lecturers can update the `disabled` flag on OTHER lecturer rows (to
-- revoke/restore a colleague's access), in addition to each updating
-- their own row as before. Uses the same public.is_lecturer() helper
-- from 0003 so this doesn't hit the "infinite recursion detected in
-- policy" error that a direct self-join subquery would cause.
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_update_own_or_lecturer_roster" on public.profiles;

create policy "profiles_update_own_or_lecturer_roster" on public.profiles
  for update using (
    auth.uid() = id
    or (role = 'lecturer' and public.is_lecturer(auth.uid()))
  )
  with check (
    auth.uid() = id
    or (role = 'lecturer' and public.is_lecturer(auth.uid()))
  );
