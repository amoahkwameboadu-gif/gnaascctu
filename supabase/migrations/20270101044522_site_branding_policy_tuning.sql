-- Keep public logo reads separate from staff-only writes to avoid
-- overlapping permissive SELECT policies for authenticated users.
drop policy if exists "Chapter staff can manage site branding" on public.site_branding;
drop policy if exists "Chapter staff can insert site branding" on public.site_branding;
drop policy if exists "Chapter staff can update site branding" on public.site_branding;
create policy "Chapter staff can insert site branding" on public.site_branding
  for insert to authenticated with check ((select public.is_chapter_staff()));
create policy "Chapter staff can update site branding" on public.site_branding
  for update to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));
