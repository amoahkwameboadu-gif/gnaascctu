create table if not exists public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  church_name text not null default '',
  ministry text not null default '',
  bio text not null default '',
  avatar_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists member_profiles_status_created_idx on public.member_profiles(status, created_at desc);
create or replace function public.create_member_profile_for_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.member_profiles(user_id, full_name, status) values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'pending') on conflict (user_id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created_member_profile on auth.users;
create trigger on_auth_user_created_member_profile after insert on auth.users for each row execute procedure public.create_member_profile_for_new_user();
create or replace function public.guard_member_profile_changes() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() = old.user_id and not public.is_chapter_staff() then
    if new.status is distinct from old.status or new.admin_note is distinct from old.admin_note then
      raise exception 'Only chapter administrators can change membership approval status or notes.';
    end if;
  end if;
  new.updated_at = now();
  return new;
end; $$;
drop trigger if exists guard_member_profile_changes_trigger on public.member_profiles;
create trigger guard_member_profile_changes_trigger before update on public.member_profiles for each row execute procedure public.guard_member_profile_changes();
alter table public.member_profiles enable row level security;
create policy "Members can read own profile" on public.member_profiles for select to authenticated using (auth.uid() = user_id);
create policy "Members can create own profile" on public.member_profiles for insert to authenticated with check (auth.uid() = user_id and status = 'pending');
create policy "Members can update own profile" on public.member_profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Chapter staff can manage member profiles" on public.member_profiles for all to authenticated using (public.is_chapter_staff()) with check (public.is_chapter_staff());
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('member-avatars','member-avatars',true,26214400,array['image/jpeg','image/png','image/webp']) on conflict (id) do update set public=true,file_size_limit=26214400,allowed_mime_types=excluded.allowed_mime_types;
create policy "Members upload own avatar" on storage.objects for insert to authenticated with check (bucket_id='member-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Members update own avatar" on storage.objects for update to authenticated using (bucket_id='member-avatars' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='member-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Members delete own avatar" on storage.objects for delete to authenticated using (bucket_id='member-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Public can view member avatars" on storage.objects for select to anon,authenticated using (bucket_id='member-avatars');
drop policy if exists "Public can view approved members" on public.member_profiles;
create or replace view public.approved_member_directory with (security_barrier=true) as select user_id,full_name,church_name,ministry,bio,avatar_path,created_at from public.member_profiles where status='approved';
grant select on public.approved_member_directory to anon,authenticated;
