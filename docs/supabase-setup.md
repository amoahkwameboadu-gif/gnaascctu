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
