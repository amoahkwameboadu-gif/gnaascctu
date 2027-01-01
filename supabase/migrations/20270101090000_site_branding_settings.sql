-- Site logo and public branding settings.
create table if not exists public.site_branding (
  id smallint primary key default 1 check (id = 1),
  logo_path text,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.site_branding enable row level security;
grant select on public.site_branding to anon, authenticated;
grant insert, update on public.site_branding to authenticated;
drop policy if exists "Anyone can read site branding" on public.site_branding;
create policy "Anyone can read site branding" on public.site_branding
  for select to anon, authenticated using (true);
drop policy if exists "Chapter staff can manage site branding" on public.site_branding;
create policy "Chapter staff can manage site branding" on public.site_branding
  for all to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));
