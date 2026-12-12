# Coordinated security release candidate — 12 December 2026

Draft only. Reconciles #14 (atomic quote), #18 (signup roles and notifications) and #19 (address privacy) onto main after #30. Preserves the newer membership and dashboard account-transition safeguards and public commercial/PWA changes. No SQL or Edge Function deployment, no live customer data or payments, no Lovable credits.

## Required release conditions
- Correct Craftvaro project access: currently unavailable; connected project is DISHBEE and must not be touched.
- Check the live migration ledger and compare all grants/policies, including any policies not present in source. Do not assume historical candidate migrations were never run. Test in a disposable or explicitly authorised isolated environment first.
- Rehearse the three candidate migrations in timestamp order (atomic quote, signup/notifications, lead privacy) and matching Edge Function. Verify permissions with customer, unrelated trader, awarded trader, unpaid/unverified trader, staff and admin. Publish dependent frontend only after successful coordinated migration acceptance. Rehearse rollback and stop paid expansion until address disclosure is confirmed closed.
- Run full migrations together, not only isolated PGlite fixtures. Quote RPC eligibility and lead preview eligibility must agree on KYC and active subscriptions; the existing candidate SQL requires this cross-check. Review fixed search paths and grants, trusted awards, quote rejection/acceptance, direct REST and storage reads.
- Quote notification follow-up is NOT fully wired: with lead privacy, the submitting trader may not read the customer profile ID via getJobCustomer. Replace this with a server-authorised quote-ID dispatch or durable notification outbox that resolves recipient internally, deduplicates retries and never reveals the customer ID. The UI reports the quote saved with notification follow-up required rather than retrying the quote. Verify cross-party notifications and email independently.
- Check signup confirmation, KYC and profile/account switching, actual permissions, notification forgery prevention, private lead titles and postcode district, quote rollback and generated totals, and full authenticated flows. Review other callers of jobs and quotes to avoid regressions.

Source-only draft and green CI are not live security assurance. Do not merge/deploy until these gates are met. Original PRs remain available for provenance.
