# ToolForge

ToolForge is a bilingual website and business for practical automations, calculators, booking mechanics and custom digital tools for small businesses.

## Live environments

- **Primary public domain:** https://toolforge.agency
- **Work/testing fallback:** https://toolforge-site.vercel.app/
  - Use this URL for testing on the owner's corporate network because the newly registered `.agency` domain is currently categorized as **Newly Registered Domain** and blocked by the corporate web filter.
  - The fallback is the same Vercel project/deployment, not a separate codebase. Changes deployed to production should be reflected on both domains.
- **Vercel project:** `toolforge`
- **GitHub repository:** `tim-daams/ToolForge`
- **Vercel team:** `The Observer` (`the-observer3`)

Do not confuse this project with similarly named or older Vercel projects/deployments. The correct production project is `toolforge`.

## Tech and deployment

- Static HTML, CSS and JavaScript; no framework or build step is required.
- Vercel framework preset: **Other**
- Build command: empty
- Output directory: `. ` (repository root; configure as `.`)
- `vercel.json` enables clean URLs and disables trailing slashes.
- Keep the site lightweight and mobile-first. Avoid unnecessary dependencies and heavy animations/media that hurt mobile performance.

## Main pages and files

- `index.html` — English homepage
- `nl/index.html` — Dutch homepage
- `demos.html` — English Demo Lab
- `nl/demos.html` — Dutch Demo Lab
- `account.html`, `account.js`, `account.css` — customer account portal
- `admin.html`, `admin.js` — private admin dashboard
- `styles.css`, `demos.css` — styling
- `script.js`, `demos.js` — interactions
- `i18n.js` — Dutch translations and language routing
- `supabase/` — SQL setup and database functions
- `vercel.json` — Vercel routing/clean URL configuration

Check the current repository tree before assuming a path or file still exists.

## Current functionality and project decisions

- English and Dutch versions are maintained. All user-facing content must be correctly translated; do not leave English text on the Dutch page.
- Customer account portal supports sign-up/sign-in, dashboard/project history, profile editing and password updates.
- Admin dashboard provides registered-account and enquiry management. Access is restricted to authorised admin users.
- Contact form enquiries are stored in Supabase.
- The homepage includes a promotional video banner linking to the ToolForge X post:
  https://x.com/TheToolForge/status/2135888809313071381
- The Demo Lab contains fictional concept demonstrations. Clearly distinguish these from real client work, live bookings or processed payments. Keep any necessary disclaimer discreet and unobtrusive.
- The site should present a credible portfolio/demo experience without inventing real clients or presenting fictional testimonials as genuine.
- Business positioning is international. Avoid euro-only assumptions in general copy or pricing.
- Services include automations, calculators, booking mechanics, custom tools and coaching/teaching. Coaching target rate discussed: approximately 70 per hour (currency/market context should be handled consistently with the page).
- Marketing is organic-first; no paid advertising budget is assumed. The ToolForge X account target is five posts per day.

## Supabase and security

- Supabase project URL: `https://hhlgruvqbxzdtktlhhrt.supabase.co`
- Browser code uses the public publishable key. This is public client configuration, not a secret.
- Existing data includes `public.leads` and `public.admin_users`.
- Supabase Auth is used for customer accounts and admin sign-in.
- The registered-accounts admin RPC has been installed in Supabase.
- Keep Row Level Security enabled. Never put a service-role key, private API key or other secret in browser code or commit it to GitHub.
- Do not assume transactional email is configured. Email notifications are **not yet operational**; no mail provider credentials or server-side email setup have been configured. Keep this explicit until implemented and tested.

## Development instructions for Grok and other contributors

1. Read `PROJECT_HANDOFF.md` before making changes.
2. Work in this repository and the Vercel project `toolforge` only.
3. Preserve existing functionality, Supabase security rules, account flows and bilingual routing.
4. Test both English and Dutch pages, desktop and mobile layouts, and relevant account/admin flows after changes.
5. Keep mobile performance a priority; avoid regressions from large assets, excessive scripts or costly animation.
6. Do not claim a feature is live or working unless it has actually been deployed and verified.
7. Do not overwrite or roll back newer work with an older deployment or stale branch.
8. Keep documentation current when changing architecture, environment requirements or user-facing behavior.

