-- The staff-check helper is only needed by authenticated staff policies.
revoke all on function public.is_chapter_staff() from public, anon;
grant execute on function public.is_chapter_staff() to authenticated;
