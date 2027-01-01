-- Free, administrator-assisted phone verification.
-- The OTP is generated and validated only by the Edge Function; plaintext codes are never stored.
alter table public.member_profiles
  add column if not exists phone_verified boolean not null default false;

create table if not exists public.member_phone_otp (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code_hash text not null,
  salt text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts between 0 and 5),
  generated_by uuid not null references auth.users(id),
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.member_phone_otp enable row level security;
revoke all on table public.member_phone_otp from anon, authenticated;
grant all on table public.member_phone_otp to service_role;

comment on table public.member_phone_otp is
  'Private short-lived OTP challenge storage. Only the server-side member-phone-otp Edge Function may access it.';
comment on column public.member_profiles.phone_verified is
  'Set by the server-side OTP verification function after a valid one-time code is redeemed.';
