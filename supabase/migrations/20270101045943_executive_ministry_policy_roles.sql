drop policy if exists "Public can read published executives" on public.chapter_executives;
drop policy if exists "Public can read published slideshow" on public.chapter_slideshow;
drop policy if exists "Public can read published ministry media" on public.ministry_media;
create policy "Public can read published executives" on public.chapter_executives for select to anon using (is_published);
create policy "Authenticated can read published or staff executives" on public.chapter_executives for select to authenticated using (is_published or (select public.is_chapter_staff()));
create policy "Public can read published slideshow" on public.chapter_slideshow for select to anon using (is_published);
create policy "Authenticated can read published or staff slideshow" on public.chapter_slideshow for select to authenticated using (is_published or (select public.is_chapter_staff()));
create policy "Public can read published ministry media" on public.ministry_media for select to anon using (is_published);
create policy "Authenticated can read published or staff ministry media" on public.ministry_media for select to authenticated using (is_published or (select public.is_chapter_staff()));
