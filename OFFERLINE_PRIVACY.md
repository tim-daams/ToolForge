# Offerline privacy

This describes the current code. It is not a legal opinion. Nothing here has been sent to Google Gemini or stored in the production Supabase project by the tests.

## What is sent to Google Gemini

One Gemini generateContent request per new extraction, to `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`.

The request contains:

- The pasted enquiry, in the user message. That text can include whatever the customer wrote: name, phone, email, address, vehicle, date, and other free text.
- A system instruction plus the active service codes and units from that business's rate card. Prices, minimums, and modifier amounts are not included.
- The model name from `OFFERLINE_GEMINI_MODEL` (default `gemini-3.8-flash`), temperature 0, and a JSON response schema for language, service codes, labels, quantities, a timing note, a location string, and open questions. The schema has no price fields. The server rejects a response that contains a price, amount, total, cents, cost, or tariff field.

The request does not include the offer token, the token pepper, other enquiries, or the service-role key.

Customer wording in the offer is not requested from the model. `chooseDraft` is called with an empty model draft, so the text is the deterministic template built from the priced lines. Prices come only from `priceEnquiry`.

## Free-tier data handling\n\nGoogle's terms distinguish Unpaid Services and Paid Services. For users in the EEA, Switzerland or UK, Google applies the Paid Services data-use protections even when unpaid quota is used: prompts and responses are not used to improve Google's products, and are processed under the applicable data-processing terms. However, the same terms separately require Paid Services when making an API Client available to users in the EEA, Switzerland or UK. Therefore this free-tier integration must remain an isolated development test and must not be used to serve Offerline to EEA customers. The pasted enquiry can contain names, phone numbers, email addresses, addresses, vehicle details, and other personal data. Do not use real customer enquiries in this Preview test.\n\n## What is stored in Supabase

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

## How long it is kept

There is no retention timer. Rows stay until they are deleted.

Deleting an enquiry from the owner page, or `DELETE /api/offerline/enquiries/:id`, deletes that enquiry. The database then deletes its extraction and offer. The audit row for the deletion remains, without the enquiry text. A signed-in user cannot delete the row directly.

Deleting the business row cascades memberships, services, modifiers, enquiries, extractions, and offers. `audit_log.business_id` is not a foreign key, so those audit rows are not removed with the business.

## What has to be checked before launch

1. The Google Gemini terms that apply to this API key: retention, training use, and whether a data-processing agreement is required. Confirm that in the Google Gemini console or contract. This repository does not set those terms.
2. The Supabase region, backup retention, and data-processing terms for the existing project.
3. Who the controller is for the enquiry text. Offerline stores it for the business that pastes it.
4. How long the business wants enquiries kept. The product does not expire them on its own.
5. That tests and CI use no real customer messages. The GitHub workflow runs local tests only, unless someone deliberately points a separate variable at a non-production Supabase project.

## Tests

Automated tests use invented strings such as `enquiry a` and `Please valet the car`. They do not call Google Gemini or the production database.
