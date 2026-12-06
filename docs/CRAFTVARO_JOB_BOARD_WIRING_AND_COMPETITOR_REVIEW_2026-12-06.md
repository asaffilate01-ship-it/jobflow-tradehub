# Craftvaro job-board wiring and UK/DE product review
Date: 6 December 2026. Canonical repo: asaffilate01-ship-it/jobflow-tradehub.

## Confirmed source findings
- Two independently wired customer posting forms existed. The /jobs quick form wrote jobs directly without the 6-step /post-job review, local PII checks or recipient-notification flow. This left a working bypass of the previous safety improvements.
- The general jobs board selected every column of jobs, including original customer title, address and postcode, though its visual cards did not need these fields. Rendering a masked postcode is not equivalent to protecting its Data API result.
- The earlier board had no substantive text search, stage filter, load failure/retry UI or bounded initial result count; it could incorrectly show 'no jobs' after a fetch error.
- A trade subscription is a billing entitlement, not verification, quote acceptance, customer consent, contact disclosure or employment agreement.
- Existing RLS on main still permits broad selected-trader access to project rows; PR #19 contains the proposed authoritative server-side job-preview split. This frontend-only PR does not resolve direct PostgREST access to address fields. Do not claim full location privacy until #19's migration and accepted-party verification passes.

## Implemented in this no-migration phase
1. Removed the duplicate /jobs quick-post form; the customer CTA goes to canonical /post-job with review and local privacy checks, and /post-job is role-gated for customer/admin in the React router. This route gate is not a substitute for RLS role restrictions.
2. The new job board only selects id, trade, city, status, created_at, category and indicated budget. Card titles derive from the trade and category, not customer-entered free-text that may contain PII. Exact address/full postcode are not fetched by this screen.
3. Search by town/trade/category, a dedicated category filter, stage chips for accepting quotes/in progress/finished, progressive cards, clear filters, refresh and a recoverable network error state.
4. Responsive 44px+ controls, accessible input labels, aria-pressed stage states, focus-visible surfaces, no invented open-job counts, and genuine server-returned budgets labelled as customer indicated.
5. Pure Vitest filters, static privacy regression contracts, role-aware route checks, React component tests, plus mobile browser smoke for the jobs board. No new runtime dependencies, database changes, paid AI usage or Lovable credits.

## Competitor evidence (official product sites checked 6 December 2026)
- MyBuilder UK (https://www.mybuilder.com/how-it-works): guided free posting, photos, relevant interested trades, customer-controlled sharing of contact details, quote/review comparison. Craftvaro should prioritise opt-in contact release with a server-owned award event and richer comparison after the atomic quote RPC is deployed.
- MyHammer Germany (https://www.my-hammer.de/auftraggeber-info/so-funktionierts): guided task posting with optional photos and offers, local contractor selection and contact sharing to selected traders. Craftvaro Germany needs actual market-specific onboarding, Germany trade credentials and verified customer permissions; an EN/DE language toggle is not sufficient.
- Checkatrade UK (https://join.checkatrade.com/pricing/): centralised communications, reviews, quotes-to-booking and AI job tooling in paid packages. Craftvaro gaps: unified inbox/notification receipts, verified review flows, quote-to-calendar and honest invoicing status.
- Houzz Pro (https://pro.houzz.co.uk/for-pros/feature-client-dashboards): role-shared schedule, approvals, documents, daily logs and client visibility. Craftvaro's next native-like phase should show a single permissioned project status/next-action timeline, with source-of-truth milestones and audit records.

## Verified public OSS design and agent candidates
- Leonxlnx/taste-skill: product-specific frontend composition; use as critique input, not imported branding or unreviewed CSS.
- pbakaus/impeccable: existing advisory design CI; keep version controlled and repair issues against source.
- VoltAgent/awesome-design-md: improve Craftvaro DESIGN.md templates and acceptance rubric.
- dequelabs/axe-core: recommended accessibility checks for focus, contrast and forms; pin reviewed version before installing into CI.
- microsoft/playwright-mcp: computer-led manual regression review with staging test personas; CI should still use deterministic Playwright scripts.
- langchain-ai/langgraphjs: human-approved agent orchestration for draft comparison and safe support escalation, not automatic job awards/payments.
- xyflow/xyflow: potential dependency graph for project schedule after milestone permissions are hardened.
- maplibre/maplibre-gl-js: service zones at town/district resolution, never exact unselected job addresses.

These repositories were verified as existing, unarchived references; none is automatically installed here. Resist indiscriminate installation of thousands of GitHub repositories.

## Next gated functionality
- P0: Stage and validate job-address RLS/preview (draft PR #19), fix initial signup roles/notifications (draft PR #18), and atomic quotes (draft PR #14). Coordinate each migration with exact frontend and backend version, not normal source-only merge.
- P1: Confirm merchant stock and driver dispatch workflow (draft PR #11), then controlled UK pilot with real profiles, KYC, insurance, evidence and cancellation scenarios.
- P2: Germany operating entity, German consent/Impressum, credentials, VAT/EUR/SEPA and localised support; pilot before activating German signup (draft PR #17).
- P2 AI: opt-in read-only customer brief helper; verified quote comparison with human accept; tenant-scoped read adapters, rate/budget limits and audit trails. No autonomous financial, legal or regulated trade decisions.
- End-to-end: signed-in customer/trade/driver/admin/staff checks on 360, 390, 768 and 1440px plus physical iOS/Android. Source-only CI and browser smoke cannot prove server RLS, payments or mobile camera reliability.

## Release boundary
This patch is a safe frontend refactor with CI gate; it does not deploy Supabase SQL or Edge Functions. Only the DISHBEE Supabase project is visible to the connected Supabase account during this audit. Never apply Craftvaro migration SQL against another project's database.
