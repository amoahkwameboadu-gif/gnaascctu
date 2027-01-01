-- GNAAS CCTU CMS foundation. Safe additive schema.
create table public.staff_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','administrator','editor','media_manager','secretary','treasurer','chaplain')),
  created_at timestamptz not null default now()
);
alter table public.staff_roles enable row level security;
grant select on public.staff_roles to authenticated;
create policy "Staff can read their own role" on public.staff_roles
  for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.is_chapter_staff()
returns boolean language sql stable security invoker set search_path = ''
as $$
  select exists (select 1 from public.staff_roles where user_id = (select auth.uid()));
$$;
grant execute on function public.is_chapter_staff() to authenticated;

create table public.latest_messages (
  id text primary key default 'current' check (id = 'current'),
  title text not null, body text not null, media_path text, media_type text,
  is_published boolean not null default false,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.latest_messages enable row level security;
grant select on public.latest_messages to anon, authenticated;
grant insert, update, delete on public.latest_messages to authenticated;
create policy "Anyone can read published latest message" on public.latest_messages
  for select to anon, authenticated using (is_published = true);
create policy "Chapter staff can manage latest message" on public.latest_messages
  for all to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));

create table public.chapter_events (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text not null default '', event_date timestamptz not null,
  category text not null check (category in ('worship','social','outreach','sports')),
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index chapter_events_public_date_idx on public.chapter_events (event_date) where is_published = true;
alter table public.chapter_events enable row level security;
grant select on public.chapter_events to anon, authenticated;
grant insert, update, delete on public.chapter_events to authenticated;
create policy "Anyone can read published events" on public.chapter_events
  for select to anon, authenticated using (is_published = true);
create policy "Chapter staff can manage events" on public.chapter_events
  for all to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));

create table public.media_updates (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text not null default '', media_path text not null,
  media_type text not null check (media_type in ('image','video')),
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index media_updates_public_created_idx on public.media_updates (created_at desc) where is_published = true;
alter table public.media_updates enable row level security;
grant select on public.media_updates to anon, authenticated;
grant insert, update, delete on public.media_updates to authenticated;
create policy "Anyone can read published media updates" on public.media_updates
  for select to anon, authenticated using (is_published = true);
create policy "Chapter staff can manage media updates" on public.media_updates
  for all to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chapter-media','chapter-media',true,26214400,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Chapter media can be uploaded by staff" on storage.objects
  for insert to authenticated with check (bucket_id = 'chapter-media' and (select public.is_chapter_staff()));
create policy "Chapter staff can list chapter media" on storage.objects
  for select to authenticated using (bucket_id = 'chapter-media' and (select public.is_chapter_staff()));
create policy "Chapter media can be updated by staff" on storage.objects
  for update to authenticated using (bucket_id = 'chapter-media' and (select public.is_chapter_staff()))
  with check (bucket_id = 'chapter-media' and (select public.is_chapter_staff()));
create policy "Chapter media can be deleted by staff" on storage.objects
  for delete to authenticated using (bucket_id = 'chapter-media' and (select public.is_chapter_staff()));
