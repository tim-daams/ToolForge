# Offerline setup

Offerline is not live until these steps are done in the existing Supabase and Vercel projects. This branch does not create a project, does not merge, and does not deploy.

Do not point Offerline at `api/frontier-ai.js` or `api/frontier-audit.js`. Those stay on Gemini and are unchanged.

## 1. Database

In the existing Supabase project, open the SQL editor and run `supabase/offerline.sql` once.

Then, as the anon or publishable key, confirm a select from `public.offers` is rejected. The service role is the only key the API uses for writes. The existing `public.leads` table is not modified.

## 2. Vercel environment

Add these to the existing Vercel project. Do not commit the values.

| Name | Required | Purpose |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Yes, before any Offerline request | Server-side database access. Never put this in a page. |
| `XAI_API_KEY` | Yes, before a paste can be priced | Extraction and the optional draft. |
| `XAI_MODEL` | Yes, before a paste can be priced | Model id from the xAI console that supports structured outputs. There is no default. |
| `OFFER_TOKEN_PEPPER` | Yes, before approval can mint a link | Secret mixed into the offer-token hash. Use a long random string. |
| `SUPABASE_URL` | No | Defaults to the project URL already used by the site. |
| `SUPABASE_PUBLISHABLE_KEY` | No | Defaults to the publishable key already in the site. |
| `APP_URL` | No | Defaults to `https://toolforge.agency`. Used only to build the copyable offer link. |

Google Calendar, inbound email, n8n and payments are not part of this MVP. Do not add keys for them yet.

## 3. What works after that

1. Open `/offerline` and sign in with a Supabase Auth user.
2. Create the business. That inserts one `businesses` row and one owner membership.
3. Save a rate card. Prices are stored as integer cents.
4. Paste an enquiry. The same `Idempotency-Key` returns the existing result and does not call xAI again.
5. Approve, or approve without a total when a line has no rate. The page shows a link.
6. Open that link. Accept posts once. Reloading does not accept twice.

The status after approval is `approved`, not sent. No email is dispatched. No calendar event is created. The public page says so. The token is in the link query string, so it can appear in access logs. There is no separate email channel in this version.

## 4. Checks that were not run

The automated tests do not call Supabase, xAI, Vercel or Google. They cannot prove the SQL has been applied or that a real enquiry was priced.
