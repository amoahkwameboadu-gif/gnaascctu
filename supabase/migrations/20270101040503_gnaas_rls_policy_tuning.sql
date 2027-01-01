-- Split public reads and staff writes by role to avoid duplicate permissive SELECT policies.
drop policy if exists "Chapter staff can manage latest message" on public.latest_messages;
drop policy if exists "Anyone can read published latest message" on public.latest_messages;
create policy "Anonymous visitors can read published latest message"
  on public.latest_messages for select to anon using (is_published = true);
create policy "Signed-in visitors and staff can read allowed latest messages"
  on public.latest_messages for select to authenticated
  using (is_published = true or (select public.is_chapter_staff()));
create policy "Chapter staff can insert latest message"
  on public.latest_messages for insert to authenticated with check ((select public.is_chapter_staff()));
create policy "Chapter staff can update latest message"
  on public.latest_messages for update to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));
create policy "Chapter staff can delete latest message"
  on public.latest_messages for delete to authenticated using ((select public.is_chapter_staff()));

drop policy if exists "Chapter staff can manage events" on public.chapter_events;
drop policy if exists "Anyone can read published events" on public.chapter_events;
create policy "Anonymous visitors can read published events"
  on public.chapter_events for select to anon using (is_published = true);
create policy "Signed-in visitors and staff can read allowed events"
  on public.chapter_events for select to authenticated
  using (is_published = true or (select public.is_chapter_staff()));
create policy "Chapter staff can insert events"
  on public.chapter_events for insert to authenticated with check ((select public.is_chapter_staff()));
create policy "Chapter staff can update events"
  on public.chapter_events for update to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));
create policy "Chapter staff can delete events"
  on public.chapter_events for delete to authenticated using ((select public.is_chapter_staff()));

drop policy if exists "Chapter staff can manage media updates" on public.media_updates;
drop policy if exists "Anyone can read published media updates" on public.media_updates;
create policy "Anonymous visitors can read published media updates"
  on public.media_updates for select to anon using (is_published = true);
create policy "Signed-in visitors and staff can read allowed media updates"
  on public.media_updates for select to authenticated
  using (is_published = true or (select public.is_chapter_staff()));
create policy "Chapter staff can insert media updates"
  on public.media_updates for insert to authenticated with check ((select public.is_chapter_staff()));
create policy "Chapter staff can update media updates"
  on public.media_updates for update to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));
create policy "Chapter staff can delete media updates"
  on public.media_updates for delete to authenticated using ((select public.is_chapter_staff()));
