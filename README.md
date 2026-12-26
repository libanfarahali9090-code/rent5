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

## Database tables
| Table | Holds | Who can access |
| --- | --- | --- |
| profiles | name, admin flag | public read; you edit your own name |
| listings | homes and photos | public sees visible ones; owner edits |
| bookings | requests and status | renter and owner |
| messages | chat per home and renter | renter and owner |
| favorites | saved homes | only you |
| reports | complaints | admin reads |

## Setup
1. Install Node.js 22 or newer.
2. Create a Supabase project (EU region). Run `supabase/schema.sql` once in the SQL Editor.
3. Copy `.env.example` to `.env.local` and fill in your project URL and anon (publishable) key.
   Never use the service_role / secret key.
4. `npm install`, then `npm run dev`, and open http://localhost:3000
5. In Supabase > Authentication > URL Configuration set Site URL to your site address, and add
   `http://localhost:3000/**` and `https://YOUR-SITE.vercel.app/**` to Redirect URLs.
6. Push this folder to a GitHub repository, import it in Vercel, and add the same variables
   (NEXT_PUBLIC_SITE_URL = your live address). Deploy.
7. Sign up on your site, then make yourself admin:

       update public.profiles set is_admin = true
       where id = (select id from auth.users where email = 'YOUR@EMAIL');

8. Set up your own SMTP provider in Supabase before real users sign up.
9. Replace every [bracket] in `app/privacy` and `app/terms`, and have a lawyer review them.

## Costs and limits
- Vercel's free Hobby plan is for non-commercial use only. A business needs Pro.
- Supabase free projects pause after a week of inactivity and have no backups.
- OpenStreetMap's tile server is for light use; change the address in `components/Map.tsx` if traffic grows.
- Cloudflare in front of the site needs your own domain; it is not required for the first release.

## Not included yet
Payments, contract signing, identity checks, email alerts, rate limiting, Spanish translation.
