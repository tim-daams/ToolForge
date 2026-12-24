# ToolForge — Project handoff for Grok

Last updated: 24 December 2026

This document is the current working handoff. Read it before changing code. The repository is `tim-daams/ToolForge`; the correct Vercel production project is `toolforge` under team `The Observer` (`the-observer3`).

## 1. Domains and corporate-network limitation

- Public production domain: https://toolforge.agency
- Owner's temporary work/testing URL: https://toolforge-site.vercel.app/
- Both domains are attached to the same Vercel project. Use the old Vercel URL for the owner's testing while at work; use the custom domain for public checks and visitors.
- The corporate network categorizes `toolforge.agency` as **Newly Registered Domain** and blocks it. The site works on the owner's phone/mobile connection. This is a corporate web-filter classification, not evidence of a site or deployment failure.
- The domain's Vercel DNS configuration was corrected by switching the domain to Vercel nameservers (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`). Vercel reported `misconfigured: false`; both apex and `www` were verified. `www.toolforge.agency` redirects to the apex domain with HTTP 308.
- Do not change DNS/nameservers again unless fresh diagnostics show a real issue. Newly Registered Domain reclassification timing depends on the corporate security vendor; allow several weeks, potentially around 30 days or more. Do not promise a specific unblock date.
- Do not create a second website or separate codebase for the fallback domain.

## 2. Correct project/repository

- GitHub: `tim-daams/ToolForge`
- Vercel project: `toolforge`
- Vercel team: `The Observer`, slug `the-observer3`
- Do not use similarly named older Vercel projects or stale deployment URLs as the production target.
- Keep changes in the repository's active default branch unless the owner explicitly requests a branch/PR workflow.

## 3. Site and user-facing requirements

- Maintain both English and Dutch experiences. Check every visible string on both versions; the Dutch page must not contain stray English UI/copy.
- Keep mobile navigation, account access and primary calls to action easy to find. Account entry was previously too hidden on mobile; do not regress this.
- Mobile performance is important. The owner specifically compared the site unfavorably with a competitor's smooth mobile experience after heavy visual changes. Prefer CSS transforms and lightweight effects; avoid turning a flat image into a fake 3D object or adding expensive continuous animations.
- The Mars visual was previously criticised because it rotated as a flat image rather than looking like a 3D planet. Do not reintroduce that treatment as if it were real 3D.
- Keep review/testimonial disclaimers discreet in the footer or lower page area, not as a prominent warning block. Never represent fictional reviews as genuine customer reviews.
- Demo Lab examples are illustrative concepts, not real customer projects, live booking integrations or processed transactions. Label them honestly.
- Demo Lab pricing examples use US dollars (`# ToolForge — Project handoff for Grok

Last updated: 24 December 2026

This document is the current working handoff. Read it before changing code. The repository is `tim-daams/ToolForge`; the correct Vercel production project is `toolforge` under team `The Observer` (`the-observer3`).

## 1. Domains and corporate-network limitation

- Public production domain: https://toolforge.agency
- Owner's temporary work/testing URL: https://toolforge-site.vercel.app/
- Both domains are attached to the same Vercel project. Use the old Vercel URL for the owner's testing while at work; use the custom domain for public checks and visitors.
- The corporate network categorizes `toolforge.agency` as **Newly Registered Domain** and blocks it. The site works on the owner's phone/mobile connection. This is a corporate web-filter classification, not evidence of a site or deployment failure.
- The domain's Vercel DNS configuration was corrected by switching the domain to Vercel nameservers (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`). Vercel reported `misconfigured: false`; both apex and `www` were verified. `www.toolforge.agency` redirects to the apex domain with HTTP 308.
- Do not change DNS/nameservers again unless fresh diagnostics show a real issue. Newly Registered Domain reclassification timing depends on the corporate security vendor; allow several weeks, potentially around 30 days or more. Do not promise a specific unblock date.
- Do not create a second website or separate codebase for the fallback domain.

## 2. Correct project/repository

- GitHub: `tim-daams/ToolForge`
- Vercel project: `toolforge`
- Vercel team: `The Observer`, slug `the-observer3`
- Do not use similarly named older Vercel projects or stale deployment URLs as the production target.
- Keep changes in the repository's active default branch unless the owner explicitly requests a branch/PR workflow.

## 3. Site and user-facing requirements

- Maintain both English and Dutch experiences. Check every visible string on both versions; the Dutch page must not contain stray English UI/copy.
- Keep mobile navigation, account access and primary calls to action easy to find. Account entry was previously too hidden on mobile; do not regress this.
- Mobile performance is important. The owner specifically compared the site unfavorably with a competitor's smooth mobile experience after heavy visual changes. Prefer CSS transforms and lightweight effects; avoid turning a flat image into a fake 3D object or adding expensive continuous animations.
- The Mars visual was previously criticised because it rotated as a flat image rather than looking like a 3D planet. Do not reintroduce that treatment as if it were real 3D.
- Keep review/testimonial disclaimers discreet in the footer or lower page area, not as a prominent warning block. Never represent fictional reviews as genuine customer reviews.
) consistently on both English and Dutch pages. The shared demo calculator formats estimates in USD; do not reintroduce euro symbols in demo prices unless the owner explicitly changes the international pricing decision.
- A promotional video banner is on both homepages and links to this X post:
  https://x.com/TheToolForge/status/2135888809313071381
  Video source currently used:
  https://cdn.creativeclaw.co/u/a3b9f3e7/videos/8ef9952a-5e66-4e82-8c13-87c10cc637cb.mp4
- The entire banner should remain clickable and link to the X post unless the owner requests otherwise.
- Business positioning: international, practical tools and automation for small businesses. Avoid country-specific assumptions in general copy. Services include automations, calculators, booking mechanics, custom apps/tools and coaching/teaching.
- Coaching target rate previously discussed: approximately 70 per hour. Ensure the displayed currency is intentional and consistent; do not silently revert to euro-only positioning.
- Marketing is organic-first; no paid ads budget is assumed. ToolForge X posting target: five posts per day.

## 4. Account portal and admin

- Account portal files: `account.html`, `account.js`, `account.css`.
- Supports Supabase Auth sign-up/sign-in, customer dashboard, project/enquiry history, profile editing and password updates.
- Admin files: `admin.html`, `admin.js`.
- Admin dashboard manages enquiries and registered accounts. The registered-account list uses the `admin_list_registered_accounts` Supabase RPC.
- Admin access is checked against `public.admin_users`; do not weaken this check or expose account lists to ordinary users.
- The owner has successfully signed into the admin area and confirmed that registered accounts are listed.
- Recent known account-portal deployment was marked READY in Vercel. Still test the current live flow after future changes rather than assuming it works.

## 5. Supabase and contact form

- Supabase URL: `https://hhlgruvqbxzdtktlhhrt.supabase.co`
- Public publishable key is used client-side. It is not a service-role secret.
- Tables include `public.leads` and `public.admin_users`.
- Contact form inserts new enquiries into `public.leads`; authenticated customer enquiries can be associated with `user_id`.
- RLS must remain enabled. Anonymous users may submit an enquiry under the intended policy; only authorised admins may read/manage all enquiries.
- SQL for registered-account listing has been run in the Supabase SQL Editor.
- Never put a Supabase service-role key or private credentials in client JavaScript, HTML, CSS, public GitHub commits or chat messages.

## 6. Email notification status — NOT DONE

The owner asked about notifications for new enquiries and status changes. The implementation was investigated but deliberately not completed because there is no configured mail provider, verified sender setup or server-side credentials.

Current known behavior:
- Contact form saves the enquiry to Supabase.
- Admin dashboard reads enquiries and updates their status (`new`, `in_progress`, `closed`).
- No email is currently sent to the owner or customer.
- Vercel environment variables were previously empty; no Resend API key or service-role key was configured.

Desired future behavior, only after the owner has configured a provider and verified sender:
1. Notify the owner when a new lead is submitted.
2. Send the customer a receipt confirmation.
3. Notify the customer when an admin changes the lead status.

Potential implementation discussed: a secure Vercel serverless API route using server-only environment variables, validating the customer's/admin's Supabase JWT and checking admin membership server-side. Resend was suggested as a possible provider, but it is not configured. Do not claim email works until credentials, sender domain and end-to-end delivery have been tested. The owner wants to avoid extra monthly costs.

## 7. Development and release checklist

Before coding:
- Read the current files and understand existing behavior; do not rely solely on this handoff if code has changed.
- Confirm the target is the `toolforge` Vercel project.
- Preserve the bilingual pages, account portal, admin authorization and RLS.

After coding:
- Check for syntax errors and broken paths.
- Test English and Dutch pages.
- Test mobile layout/navigation and account CTA visibility.
- Test contact form and relevant Supabase flows where possible.
- Check mobile performance and avoid unnecessary payload/animation.
- Deploy to the correct production project only when intended.
- Verify the deployed result at https://toolforge-site.vercel.app/ (work/testing fallback) and https://toolforge.agency (public domain) where network access allows.
- Clearly report what was changed, what was deployed, and what remains untested.

Never:
- Claim DNS, SSL, email, account or payment functionality works without verification.
- Add secrets to the repository.
- Invent real customers, real testimonials, case studies or integrations.
- Revert to a stale deployment or wrong Vercel project.
