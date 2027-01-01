-- Executive directory, event slideshow, and Get Involved ministry media.
create table if not exists public.chapter_executives (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  bio text not null default '',
  photo_path text,
  group_name text not null default 'Executive Team',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chapter_executives_public_order_idx
  on public.chapter_executives (is_published, sort_order, created_at);

create table if not exists public.chapter_slideshow (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Event highlight',
  caption text not null default '',
  image_path text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists chapter_slideshow_public_order_idx
  on public.chapter_slideshow (is_published, sort_order, created_at);

create table if not exists public.ministry_media (
  id uuid primary key default gen_random_uuid(),
  ministry_key text not null check (ministry_key in ('music','welfare','evangelism','sports','education','social')),
  title text not null,
  description text not null default '',
  media_path text not null,
  media_type text not null check (media_type in ('image','video')),
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists ministry_media_public_order_idx
  on public.ministry_media (ministry_key, is_published, sort_order, created_at desc);

alter table public.chapter_executives enable row level security;
alter table public.chapter_slideshow enable row level security;
alter table public.ministry_media enable row level security;

grant select on public.chapter_executives, public.chapter_slideshow, public.ministry_media to anon, authenticated;
grant insert, update, delete on public.chapter_executives, public.chapter_slideshow, public.ministry_media to authenticated;

drop policy if exists "Public can read published executives" on public.chapter_executives;
create policy "Public can read published executives" on public.chapter_executives
  for select to anon, authenticated using (is_published or (select public.is_chapter_staff()));
drop policy if exists "Staff can manage executives" on public.chapter_executives;
create policy "Staff can manage executives" on public.chapter_executives
  for all to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));

drop policy if exists "Public can read published slideshow" on public.chapter_slideshow;
create policy "Public can read published slideshow" on public.chapter_slideshow
  for select to anon, authenticated using (is_published or (select public.is_chapter_staff()));
drop policy if exists "Staff can manage slideshow" on public.chapter_slideshow;
create policy "Staff can manage slideshow" on public.chapter_slideshow
  for all to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));

drop policy if exists "Public can read published ministry media" on public.ministry_media;
create policy "Public can read published ministry media" on public.ministry_media
  for select to anon, authenticated using (is_published or (select public.is_chapter_staff()));
drop policy if exists "Staff can manage ministry media" on public.ministry_media;
create policy "Staff can manage ministry media" on public.ministry_media
  for all to authenticated using ((select public.is_chapter_staff()))
  with check ((select public.is_chapter_staff()));
