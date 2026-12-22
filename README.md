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
- The contact form currently prepares and copies an enquiry to the visitor's clipboard. It does **not** send or store submissions. Connect a real form endpoint or provide a verified contact address before relying on it to receive leads.
- Hosting, integrations, payment fees and ongoing maintenance are not included by default; confirm these per project.

## Main files
- `index.html`, `nl/index.html` — homepage content
- `demos.html`, `nl/demos.html` — interactive concept demos
- `styles.css`, `demos.css` — visual styling
- `script.js`, `demos.js` — page interactions
- `i18n.js` — Dutch translations and language routing
- `vercel.json` — clean URL configuration
