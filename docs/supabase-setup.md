# GNAAS CCTU — Supabase setup

The application uses the existing Supabase project and Vercel hosting. No paid database branch is required.

## Vercel environment variables

In the Vercel project settings, add these for Production, Preview and Development:

- `VITE_SUPABASE_URL=https://rggnjcnenesaejtiabpv.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY=<the project's publishable key>`

Use the publishable key only. Never add a Supabase secret or service-role key to a `VITE_*` variable or browser code. Redeploy after setting variables.

## First staff account

1. In Supabase Dashboard → Authentication → Settings, disable public sign-ups. Staff accounts are created or invited by an authorized project administrator only.
2. In Supabase Dashboard → Authentication → Users, create/invite the first staff user.
2. Copy that user's UUID.
3. In SQL Editor, grant the owner role (replace the UUID):

```sql
insert into public.staff_roles (user_id, role)
values ('00000000-0000-0000-0000-000000000000', 'owner');
```

Only users in `staff_roles` can access the admin CMS or write content. The first owner can grant additional staff roles in the dashboard.

## Admin

Open `/#/admin` on the deployed site and sign in with the invited staff account. Password reset/invite delivery is managed through Supabase Auth.

## Content and media

Published messages, events and media updates are public. Staff writes require a valid Supabase Auth session and a row in `staff_roles`. Media is stored in the public `chapter-media` bucket; only staff can upload, replace, list or delete files. The bucket limits uploads to 25 MB and approved image/video MIME types.

## Cost guardrails

Do not create Supabase development branches or upgrade plans for this project. Monitor the free-plan database, storage, bandwidth and authentication quotas in Supabase and Vercel. Free tiers have usage limits and are not a guarantee of unlimited hosting.


## Free administrator-assisted phone verification

Phone verification uses a server-side Supabase Edge Function and a private database table. It does not use an SMS or WhatsApp provider and does not create a paid subscription.

1. A member creates an account using the existing email/password registration flow and completes their profile.
2. An administrator reviews and approves the membership.
3. From Admin → Membership, staff generate a six-digit phone verification code and privately share it with the member. The code is revealed once in the admin screen; do not post it publicly.
4. The member signs in and enters the code in the phone verification section.

Codes expire after five minutes, are stored only as salted hashes, allow up to five incorrect attempts, and can be redeemed once. A one-minute cooldown applies to code regeneration. Changing a member's phone number clears its verified status.

This is a manual verification step, not automatic SMS delivery. Routine sign-in remains email/password because phone OTP delivery requires an SMS provider, which may charge fees. Do not enable a paid SMS/WhatsApp provider without explicit approval.

### Deploying the Edge Function

After the code and migration have been reviewed and merged, apply the migration and deploy `supabase/functions/member-phone-otp/index.ts` as the `member-phone-otp` Edge Function with JWT verification enabled. The function uses Supabase's server-side secret key injected into the Edge Function environment; never copy that key into Vercel browser variables or source control. Apply the migration before deploying the function.
