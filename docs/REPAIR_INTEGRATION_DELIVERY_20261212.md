# Repair integration delivery assurance — 12 December 2026
- Queue claim is tied to the existing attempt counter and checked before a request is sent.
- A successful receiver HTTP response is not reported as delivered unless the matching processing attempt is persisted and returned. Unconfirmed records require reconciliation; the worker does not automatically re-send a successfully acknowledged request just because local confirmation failed.
- Failure/retry state writes also require a returned row. The admin dashboard flags unconfirmed outcomes and explains that processing events may need reconciliation.
- Configured destinations require HTTPS and cannot follow redirects. Existing idempotency keys, signature format and destination names remain unchanged.
- Source-level regression tests protect these changes. This is not a full delivery protocol test; receiver durable idempotency, signed acknowledgements, operator recovery of stranded processing rows, cross-organisation mappings, real Deno execution and deployed provider acceptance remain required. No migrations, deployment dispatch or real repairs performed.
