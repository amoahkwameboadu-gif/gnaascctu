create or replace function public.guard_member_profile_changes()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() = old.user_id and not public.is_chapter_staff() then
    if new.admin_note is distinct from old.admin_note then
      raise exception 'Only chapter administrators can change membership notes.';
    end if;
    if new.status is distinct from old.status and not (old.status = 'approved' and new.status = 'pending') then
      raise exception 'Members may only resubmit an approved profile for review.';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;