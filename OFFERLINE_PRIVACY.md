# Offerline privacy

This describes the current Offerline code and production database configuration. It is not legal advice. Automated tests use invented enquiry text and do not call Cloudflare or the production Supabase project.

## What is sent to Cloudflare Workers AI

One request is sent for each new enquiry extraction to the Cloudflare Workers AI OpenAI-compatible Chat Completions endpoint:

`https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1/chat/completions`

The default model is `@cf/meta/llama-3.3-70b-instruct-fp8-fast`. It is listed in Cloudflare's model catalog as supporting Zero Data Retention and JSON Mode. The request contains:

- The pasted enquiry. It can contain a customer's name, phone number, email, address, vehicle, date, and other free text.
- A system instruction and the active service codes and units from that business's rate card. Prices, minimums, and modifier amounts are not included.
- A JSON response schema for language, service codes, labels, quantities, a timing note, a location string, and open questions. The schema contains no price fields.

The request does not include the offer token, token pepper, other enquiries, or Supabase service-role key. The Cloudflare API token and account ID are read only on the server and are not returned to the browser.

Customer wording in the offer is not requested from the model. `chooseDraft` is called with an empty model draft, so the text is the deterministic template built from the priced lines. Prices come only from `priceEnquiry`.

## Free allowance and fallback behavior

Cloudflare Workers AI Free includes 10,000 Neurons per day, resetting at 00:00 UTC. Once the allowance or available model capacity is exhausted, requests fail. Offerline does not switch providers, upgrade billing, retry on a paid model, or create a paid fallback. Limits, pricing, and model availability can change; check Cloudflare's current pricing and dashboard.

Cloudflare's model listing marks the default model as Zero Data Retention. That model-level designation should not be treated as a complete AVG/GDPR assessment. Before launch, review Cloudflare's current terms, DPA, international data-transfer mechanism, region/processing details, and applicable retention controls. Do not use real customer enquiries in Preview tests.

## What is stored in Supabase

In the existing Supabase project, after `supabase/offerline.sql` has been applied:

| Data | Where | Notes |
|---|---|---|
| Pasted enquiry | `enquiries.raw_text` | Full text, up to 8000 characters. |
| Extraction | `extractions.payload` | Language, codes, labels, quantities, timing note, location, questions. |
| Priced offer | `offers.snapshot` | Lines, amounts in cents, blockers, and the template text. |
| Offer link secret | not stored | Only `offers.token_hash`, a SHA-256 of the pepper plus the token. |
| Rate card | `services`, `modifiers`, `businesses.minimum_cents` | The business's own prices. |
| Account link | `businesses.owner_id`, `memberships.user_id` | Supabase Auth user id. The email stays in Supabase Auth. |
| Audit | `audit_log` | Action name and ids; no enquiry body is copied into the audit row. |

`anon` cannot read these tables. A signed-in user can select only rows for a business they belong to. Writes go through the API with the service role.

## How long Offerline keeps data

Offerline production is configured to retain enquiry and offer data for **12 months from the enquiry's creation date**. A daily Supabase database job runs at 02:17 UTC and deletes enquiries older than 12 months. The foreign-key cascades delete their associated extractions and offers as well. The same job deletes audit rows older than 12 months. The retention function is in the private schema and execution is revoked from `PUBLIC`, `anon`, and `authenticated`.

An owner can also delete an enquiry immediately from the owner page, or through `DELETE /api/offerline/enquiries/:id`. That removes the enquiry, extraction, and offer. Deleting a business cascades memberships, services, modifiers, enquiries, extractions, and offers.

This database cleanup does not by itself establish the retention period for Supabase backups, provider security logs, or any separate exports. Those provider settings and contractual terms must be checked independently. The 12-month period is a product default, not a legal determination that every business should retain every enquiry for that long. Businesses remain responsible for choosing and communicating an appropriate lawful retention period to their customers.

## What has to be checked before launch

1. Cloudflare's current terms and DPA, including the applicable international data-transfer mechanism, data processing locations, and retention controls.
2. The Supabase region, backup retention, and data-processing terms for the existing project.
3. Who the controller is for the enquiry text. Offerline stores it for the business that pastes it.
4. That each business's customer-facing privacy notice explains its purpose and retention period. The 12-month cleanup is the configured default.
5. That tests and CI use no real customer messages. The GitHub workflow runs local tests only, unless someone deliberately points a separate variable at a non-production Supabase project.

## Tests

Automated tests use invented strings such as `enquiry a` and `Please valet the car`. They do not call Cloudflare Workers AI or the production database.
