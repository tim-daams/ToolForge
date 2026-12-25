# Offerline setup

Nothing in this branch is live. Do not merge it, and do not deploy it, until these steps are done on purpose. Running the SQL and saving the environment variables are manual. This repository does not do either one.

Offerline does not call `api/frontier-ai.js` or `api/frontier-audit.js`. Those stay on Gemini.

## 1. Database, once, in the existing Supabase project

Open the SQL editor and run the whole file `supabase/offerline.sql`.

That file creates the Offerline tables, forces row level security, and adds two functions:

- `offerline_claim_enquiry` inserts one row per business and idempotency key. A second caller locks that row and gets `claimed = false`. The same key never inserts a second enquiry, offer, or extraction. If a claim is still inside its 45 second lease, the retry is told to wait. After that, or if the offer was never stored, the same key continues the original text instead of starting another enquiry.
- `offerline_accept` updates an offer only when it is `approved` and `expires_at` is still in the future. A second call reports a repeat. An expired row stays `approved`.

`anon` and `authenticated` cannot execute those functions and cannot insert into the tables. `authenticated` can select only rows for businesses they belong to. `service_role` is the role the API uses.

The file does not change the studio contact table or the analytics table. Running it again replaces the functions and policies, adds `claimed_at` if it is missing, and does not delete rows. That is the intended recovery if an earlier draft of this branch was applied. It still does not touch the studio contact table or analytics.

After it runs, in the SQL editor, confirm the publishable key cannot read offers. The Table Editor uses your login, so use a request with the anon key instead, or `set role anon` if you are comfortable doing that:

`select * from public.offers;`

as `anon` must be permission denied. Also confirm a normal signed-in user who is not a member cannot read another business.

## 2. Environment variables, on the existing Vercel project

Add these. Do not commit the values, and do not replace variables that are already set for the rest of the site.

| Name | Required now | What it is |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-side database access. Never put it in a page. |
| `XAI_API_KEY` | Yes, before a paste can be priced | Extraction only. One call. |
| `XAI_MODEL` | Yes, before a paste can be priced | Model id from the xAI console that supports structured outputs. There is no default. |
| `OFFER_TOKEN_PEPPER` | Yes, before approval can mint a link | Long random string mixed into the offer-token hash. |
| `SUPABASE_URL` | No | Defaults to the project URL already used by the site. |
| `SUPABASE_PUBLISHABLE_KEY` | No | Defaults to the publishable key already in the site. |
| `APP_URL` | No | Defaults to `https://toolforge.agency`. Used only to build the copyable link. |

The enquiry route declares `maxDuration` of 30 seconds. The xAI request aborts after 6 seconds, so the model call is not the same length as the function budget. On a Hobby plan the platform can still stop a function at 10 seconds. Confirm the project plan allows the declared 30 seconds before relying on a slow extraction. There is no second model call.

The copyable link puts the offer token in the query string (`/offerline/o?t=...`). Server and proxy logs can store that URL. Only a hash of the token is stored in the database. There is no email channel in this version, so the link cannot be moved out of the URL yet.

Saving a rate card deletes modifiers and then inserts the new ones. Those are two requests. If the second fails, the card has no modifiers until the next successful save.

Do not add Google Calendar, email, n8n or payment keys for this version. Those paths are not built.

## 3. What you can try after both steps

1. Open `/offerline` and sign in with a Supabase Auth user.
2. Create the business.
3. Save a rate card. Prices are integer cents.
4. Paste an enquiry. The same `Idempotency-Key` cannot create a second enquiry, extraction, or offer. A retry during the 45 second lease returns “already being processed”. After that, the same key continues the same enquiry.
5. Approve, or approve without a total when a line has no rate. Copy the link. Status is `approved`, not sent.
6. Open the link. Accept once. A second accept does not book anything, because nothing is booked. An expired link is refused.

The public page and the owner page both say that no email is sent and no time is reserved.

## 4. What the automated tests do not prove

They use a local Postgres build and the handler code. They do not call your Supabase project, xAI, Vercel or Google. A real enquiry has not been priced.
