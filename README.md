# ToolForge — Vercel-ready website

This is a static HTML/CSS/JavaScript website. No framework, build command, environment variables or paid services are required.

## Deploy to Vercel
1. Extract this folder.
2. Push the contents to a new GitHub repository (or replace the files in your existing site repository).
3. Import the repository in Vercel.
4. Framework Preset: **Other**.
5. Build Command: leave empty.
6. Output Directory: `.`
7. Deploy.

## Before publishing — please verify
- The contact link currently points to the X account `@_CryptoWORLD`, because that is the contact method shown on the existing ToolForge website. Change it in `index.html` if you want another channel.
- The site is positioned internationally in English, with USD pricing ($299 / $499 / $799+). Update these figures in `index.html` if your offer changes.
- The enquiry form copies the enquiry text to the visitor’s clipboard and opens the existing X profile. The visitor must paste it into a private DM. Nothing is sent or stored automatically. If you want a real private enquiry form, connect a form backend or CRM before launch.
- Hosting, integrations, maintenance and payment processing are explicitly not promised as included; quote these separately per project.

## Files
- `index.html` — all page content and sections
- `styles.css` — responsive visual design
- `script.js` — mobile menu, interactive calculator, enquiry draft and reveal effects
- `vercel.json` — clean URLs
