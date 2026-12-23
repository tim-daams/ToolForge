# ToolForge

The primary ToolForge website: https://toolforge-site.vercel.app/

A static HTML, CSS and JavaScript website for ToolForge. No framework or build step is required.

## Pages
- `index.html` — English homepage
- `nl/index.html` — Dutch homepage
- `demos.html` — English Demo Lab
- `nl/demos.html` — Dutch Demo Lab

## Deploy to Vercel
- Vercel project: `toolforge`
- Production domain: https://toolforge-site.vercel.app/
- Framework preset: **Other**
- Build command: leave empty
- Output directory: `.`
- The included `vercel.json` enables clean URLs.

## Important
- Pricing is displayed in euros and is indicative starting pricing.
- The Demo Lab contains fictional concept demonstrations. They do not create real bookings, process payments or represent client work.
- The contact form stores enquiries in Supabase. The browser uses a publishable key; Row Level Security in `supabase/setup.sql` allows anonymous visitors to insert new enquiries but only an explicitly authorised admin user to read or manage them.
- The private admin dashboard is available at `/admin.html`. It requires a Supabase Auth user that is explicitly added to `public.admin_users`. No enquiry emails are sent.
- Hosting, integrations, payment fees and ongoing maintenance are not included by default; confirm these per project.

## Main files
- `index.html`, `nl/index.html` — homepage content
- `demos.html`, `nl/demos.html` — interactive concept demos
- `styles.css`, `demos.css` — visual styling
- `script.js`, `demos.js` — page interactions
- `i18n.js` — Dutch translations and language routing
- `vercel.json` — clean URL configuration

## Supabase setup (one-time)
1. Open the Supabase SQL Editor and run all of `supabase/setup.sql`.
2. In Authentication → Users, create the owner login account (email/password). This email is used only to sign in; it does not receive enquiry notifications.
3. Run the final commented SQL statement in `supabase/setup.sql`, replacing `YOUR-ADMIN-LOGIN-EMAIL` with that login email. It adds only that Auth user to the admin allowlist.
4. Open `/admin.html` and sign in. New enquiries appear in the dashboard; it refreshes automatically while open.

The Supabase URL and publishable key in the browser are public client configuration, not service-role credentials. Never put a Supabase secret or service-role key in website code. Keep Row Level Security enabled.
