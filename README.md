# RentSpace (Next.js + TypeScript + Supabase)

## Architecture
| Layer | Technology |
| --- | --- |
| Pages, routing, server logic | Next.js (App Router, Server Components, Server Actions), TypeScript |
| Database, login, photo storage | Supabase (PostgreSQL with row level security) |
| Server functions | PostgreSQL functions `set_booking` and `set_blocked` |
| Maps | MapLibre GL with OpenStreetMap tiles |
| Image delivery | Supabase Storage public URLs (resized before upload, long cache) |
| Hosting | Vercel |

## Database
Changes are versioned SQL files in `supabase/migrations`, run in number order in the Supabase SQL Editor.
A new project runs all of them; an existing project runs only the new ones.

Migration 0005 adds the admin management tools: blocking users, giving roles, website settings, announcements, featured listings and an activity log.

Migration 0007 adds payments through Chapa for featured listings and listing plans. Set CHAPA_SECRET_KEY and SUPABASE_SERVICE_ROLE_KEY on the server.

## Setup
1. Install Node.js 22 or newer.
2. Create a Supabase project and run each file in `supabase/migrations`.
3. Copy `.env.example` to `.env.local` and fill in your project URL and anon (publishable) key.
   Never use the service_role / secret key.
4. `npm install`, then `npm run dev`, and open http://localhost:3000
5. In Supabase > Authentication > URL Configuration set Site URL to your site address, and add
   `http://localhost:3000/**` and `https://YOUR-SITE.vercel.app/**` to Redirect URLs.
6. Push to GitHub, import in Vercel, and add the same variables (NEXT_PUBLIC_SITE_URL = your live address).
7. Sign up on your site, then make yourself admin:

       insert into public.user_roles (user_id, role)
       select id, 'admin' from auth.users where email = 'YOUR@EMAIL';

8. Set up your own SMTP provider in Supabase before real users sign up.
9. Replace every [bracket] in `app/privacy` and `app/terms`, and have a lawyer review them.

## Tests
`npm test` runs the migrations in an in-memory Postgres and checks access rules, limits and formatting.

## Costs and limits
- Vercel's free Hobby plan is for non-commercial use only. A business needs Pro.
- Supabase free projects pause after a week of inactivity and have no backups.
- OpenStreetMap's tile server is for light use; change the address in `components/Map.tsx` if traffic grows.
- Cloudflare in front of the site needs your own domain; it is not required for the first release.

## Not included yet
Online booking, payments, identity checks, listing approval, email and SMS alerts, reviews, support tickets, full Amharic.

## Listing approval (migration 0003)

New and substantially edited listings wait for an administrator (`/admin`) before they are public. Price, size, bedroom and amenity changes stay live. Neighbourhoods are managed at `/admin/locations`; cities are defined in `lib/types.ts`.

Known limit: an owner could delete a stored photo and upload another under the same file name without triggering a new review.

Migration 0004 adds in-app notifications (new messages and listing decisions) at `/notifications`. No emails are sent yet.

Migration 0008 adds deposit records, agent commissions and home page promo banners. RentSpace records these amounts and never holds the money.

Migration 0009 adds idempotency keys, so a form sent twice is only carried out once.
