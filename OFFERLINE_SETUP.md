# Offerline setup

This branch is deployed only to Vercel Preview. The production Supabase schema has now been prepared with empty Offerline tables and RLS; existing leads and analytics data were left untouched. Production Vercel has its Supabase URL, publishable key and a dedicated offer-token pepper, but the application code is not merged or deployed. Cloudflare production credentials remain intentionally unset pending the data-processing review and release approval.

Offerline does not call `api/frontier-ai.js` or `api/frontier-audit.js`. Those existing site routes are untouched. Offerline uses Cloudflare Workers AI server-side.

## 1. Database, once, in the existing Supabase project

Open the SQL editor for the intended Supabase project and run the whole file `supabase/offerline.sql`. This file now represents the current schema, including the business/customer profile fields, the private membership helper, and the priced-line acceptance guard. It is idempotent for existing Offerline tables and does not create or alter the site's leads or analytics tables.

That file creates the Offerline tables, forces row level security, adds the non-exposed `private.is_member` membership helper, and adds three service-role-only RPC functions:

- `offerline_claim_enquiry` inserts one row per business and idempotency key. A second caller locks that row and gets `claimed = false`. The same key never inserts a second enquiry, offer, or extraction. If a claim is still inside its 90 second lease, the retry is told to wait. After that, or if the offer was never stored, the same key continues the original text instead of starting another enquiry. The lease is longer than the 60 second function limit.
- `offerline_accept` updates an offer only when it is `approved`, unexpired, and contains at least one priced line. An empty/unpriced offer cannot be accepted. A second call reports a repeat. An expired row stays `approved`.
- `offerline_save_card` updates the minimum, services, and modifiers in one transaction. A failed save leaves the previous card in place.

`anon` and `authenticated` cannot execute the three RPC functions or insert into the tables. The `authenticated` role can execute the private membership helper only so row-level policies can check tenant membership; it is not exposed as a public REST function. `authenticated` can select only rows for businesses they belong to. `service_role` is the role the API uses.

The file does not change the studio contact table or the analytics table. Running it again replaces the functions and policies, adds `claimed_at` if it is missing, and does not delete rows. That is the intended recovery if an earlier draft of this branch was applied. It still does not touch the studio contact table or analytics.

After it runs, in the SQL editor, confirm the publishable key cannot read offers. The Table Editor uses your login, so use a request with the anon key instead, or `set role anon` if you are comfortable doing that:

`select * from public.offers;`

as `anon` must be permission denied. Also confirm a normal signed-in user who is not a member cannot read another business.

## 2. Environment variables, on the existing Vercel project

Add these. Do not commit the values, and do not replace variables that are already set for the rest of the site.

| Name | Required now | What it is |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-side database access. Never put it in a page. |
| `CLOUDFLARE_ACCOUNT_ID` | Yes, before a paste can be priced | Cloudflare account ID. Configured in Preview; production remains unset pending the data-processing review. |
| `CLOUDFLARE_API_TOKEN` | Yes, before a paste can be priced | Sensitive token with Workers AI permissions. Configured in Preview; production remains unset pending the data-processing review. Never expose it to browser code. |
| `OFFERLINE_CLOUDFLARE_MODEL` | No | Defaults to `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, which supports JSON Mode. Do not select a model that requires paid billing. |
| `OFFER_TOKEN_PEPPER` | Yes, before approval can mint a link | Long random string mixed into the offer-token hash. |
| `SUPABASE_URL` | Yes | Exact HTTPS URL of the Supabase project for this Vercel environment. No production fallback exists. |
| `SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable/anon key belonging to the same Supabase project. No hardcoded fallback exists. |
| `APP_URL` | No | Defaults to `https://toolforge.agency`, the origin already used by the site (`README.md`, canonical links, and `sitemap.xml`). Customer links are `APP_URL/offerline/o#t=...`. Set this only if that public origin changes. Do not point it at a new domain, and do not change the DNS records from this setting. |

The enquiry route sets `maxDuration` to 60 seconds. On Vercel Pro, Fluid compute defaults to 300 seconds and allows up to 800 seconds (1,800 seconds is a separate beta). The explicit 60 second limit is below that Pro maximum. It is not a Hobby cap. Docs checked 16 December 2026: [function duration](https://vercel.com/docs/functions/configuring-functions/duration) and [limits](https://vercel.com/docs/functions/limitations).

The code's own worst case for one paste is 48 seconds: 4 seconds for the auth check, nine 4 second database calls, and one 8 second Cloudflare Workers AI call. The route allows 60 seconds, so those timeouts finish before Vercel kills the invocation. A local test with mocked calls measures a normal paste in well under 5 seconds, and a hung model call aborting at 8 seconds. That measurement does not call the production Supabase project or Cloudflare Workers AI. There is no second model call and no paid-model fallback.

The copyable link puts the offer token in the URL fragment (`#t=`), not the query string and not the API path. The browser does not send a fragment to Vercel, so the document request is `/offerline/o`. The page then posts the token in a JSON body to `/api/offerline/public/view` and `/api/offerline/public/accept`. Access logs that record only the URL do not receive the token. A log drain that stores request bodies would. The server does not write the token to a log line. Only a hash of the token is stored. Acceptance is still the single SQL update.

Saving a rate card is one database function. A failure rolls the whole card back.

Do not add Google Calendar, email, n8n or payment keys for this version. Those paths are not built.

Customer data sent to Cloudflare Workers AI, what is stored, retention, and deletion are written in [OFFERLINE_PRIVACY.md](OFFERLINE_PRIVACY.md).

## Tests in GitHub

`.github/workflows/offerline.yml` runs `npm test` on every pull request and on pushes to `feature/offerline-mvp`. That job uses the local Postgres build in the tests. It has no Supabase or Cloudflare secrets.

A second job runs only when the repository variable `OFFERLINE_RUN_SUPABASE_TESTS` is `true`. It refuses the production host `hhlgruvqbxzdtktlhhrt` and does not connect or run SQL. To use a separate test project later: create a new Supabase project, run `supabase/offerline.sql` there yourself, store its URL in the secret `OFFERLINE_TEST_SUPABASE_URL`, and set the variable. Do not put the production URL in that secret. Do not use real customer messages.

Cloudflare Workers AI Free includes 10,000 Neurons per day. The daily allowance resets at 00:00 UTC; once the Free allowance or model capacity is exhausted, requests fail. The code does not retry through another provider, upgrade the account, or invoke a paid fallback. Cloudflare may change pricing, limits, and model availability; verify the current dashboard before launch. The default model is listed by Cloudflare as supporting JSON Mode and Zero Data Retention. This does not by itself establish that the full Offerline data flow meets the AVG/GDPR: review Cloudflare's current terms, DPA, international-transfer mechanism, region/processing details, and retention settings before sending real customer enquiries. Use synthetic data for Preview tests.\n\n## 3. What you can try after both steps

1. Open `/offerline` and sign in with a Supabase Auth user.
2. Create the business.
3. Save a rate card. Prices are integer cents.
4. Paste an enquiry. The same `Idempotency-Key` cannot create a second enquiry, extraction, or offer. A retry during the 90 second lease returns "already being processed". After that, the same key continues the same enquiry.
5. Approve, or approve without a total when a line has no rate. Copy the link. The token is after `#`, not in `?t=`. Status is `approved`, not sent. The wording is the template, not a second model draft.
6. Open the link. Accept once. A second accept does not book anything, because nothing is booked. An expired link is refused.
7. Delete the enquiry from the owner page when it should not be kept. That removes the enquiry, the extraction, and the offer.

The public page and the owner page both say that no email is sent and no time is reserved.

## 4. What the automated tests do not prove

They use a local Postgres build and the handler code. They do not call your Supabase project, Cloudflare or Vercel. A real enquiry has not been priced.
