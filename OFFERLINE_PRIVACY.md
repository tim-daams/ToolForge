# Offerline privacy

This describes the current Offerline code and is not legal advice. Automated tests use invented enquiry text and do not call Cloudflare or the production Supabase project.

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
| Audit | `audit_log` | Action name and ids. Deletion does not copy the enquiry text into the audit row. |

`anon` cannot read these tables. A signed-in user can select only rows for a business they belong to. Writes go through the API with the service role.

## How long Offerline keeps data

There is no retention timer. Rows stay until they are deleted.

Deleting an enquiry from the owner page, or `DELETE /api/offerline/enquiries/:id`, deletes that enquiry. The database then deletes its extraction and offer. The audit row for the deletion remains, without the enquiry text. A signed-in user cannot delete the row directly.

Deleting the business row cascades memberships, services, modifiers, enquiries, extractions, and offers. `audit_log.business_id` is not a foreign key, so those audit rows are not removed with the business.

## What has to be checked before launch

1. Cloudflare's current terms and DPA, including the applicable international data-transfer mechanism, data processing locations, and retention controls.
2. The Supabase region, backup retention, and data-processing terms for the existing project.
3. Who the controller is for the enquiry text. Offerline stores it for the business that pastes it.
4. How long the business wants enquiries kept. The product does not expire them on its own.
5. That tests and CI use no real customer messages. The GitHub workflow runs local tests only, unless someone deliberately points a separate variable at a non-production Supabase project.

## Tests

Automated tests use invented strings such as `enquiry a` and `Please valet the car`. They do not call Cloudflare Workers AI or the production database.
