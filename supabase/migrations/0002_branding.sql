-- ============================================================
-- WildWatch — custom app icon support
-- Run this in the Supabase SQL Editor AFTER 0001_schema.sql.
--
-- Lets a signed-in lecturer upload an image through the admin panel
-- and have it become the app's installed icon / favicon for every
-- visitor, with no code change or redeploy. The image is stored in a
-- public Supabase Storage bucket; the single current icon URL is kept
-- in `app_branding` (one row, id = 'default').
-- ============================================================

insert into storage.buckets (id, name, public)
values ('branding', 'branding', true)
on conflict (id) do nothing;

drop policy if exists "branding_bucket_public_read" on storage.objects;
create policy "branding_bucket_public_read" on storage.objects
  for select using (bucket_id = 'branding');

drop policy if exists "branding_bucket_lecturer_insert" on storage.objects;
create policy "branding_bucket_lecturer_insert" on storage.objects
  for insert with check (
    bucket_id = 'branding'
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'lecturer')
  );

drop policy if exists "branding_bucket_lecturer_update" on storage.objects;
create policy "branding_bucket_lecturer_update" on storage.objects
  for update using (
    bucket_id = 'branding'
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'lecturer')
  );

create table if not exists public.app_branding (
  id text primary key default 'default',
  icon_url text,
  icon_width int,
  icon_height int,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

alter table public.app_branding enable row level security;

drop policy if exists "app_branding_select_all" on public.app_branding;
create policy "app_branding_select_all" on public.app_branding
  for select using (true);

drop policy if exists "app_branding_lecturer_write" on public.app_branding;
create policy "app_branding_lecturer_write" on public.app_branding
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'lecturer')
  ) with check (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'lecturer')
  );
