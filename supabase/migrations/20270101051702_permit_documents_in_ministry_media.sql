alter table public.ministry_media
  drop constraint if exists ministry_media_media_type_check;
alter table public.ministry_media
  add constraint ministry_media_media_type_check
  check (media_type = any (array['image'::text, 'video'::text, 'document'::text]));
