# Craftvaro UK & Germany — competitor, wiring, design and AI integration review
**Reviewed 6 December 2026 | Canonical code: asaffilate01-ship-it/jobflow-tradehub**

This is a source-and-official-site assessment, **not** a live, role-authenticated browser audit or a statement that any pending branch is deployed. Keep the public marketplace/TraderOS canonical, and avoid Lovable-credit usage.

## Competitor comparison and Craftvaro responses

| Comparator | Verified product behaviour (official source) | Craftvaro gap / action |
|---|---|---|
| [MyBuilder UK](https://www.mybuilder.com/how-it-works) | Free multi-step posting, photo attachments, relevant trades express interest, customer controls contact-sharing, quotes, profiles and reviews | P0: release job-address privacy gate (PR #19) and customer-approved public briefs; P1: quote comparison and response tracking; P2: verified reviews |
| [Checkatrade UK](https://join.checkatrade.com/pricing/) | Verified-trader directory, review requests, AI job management and quote-to-booking tools; higher-tier payments/booking | P0: trust/verification must come from KYC server state. P1: quote lifecycle and appointment booking; P2: payment/payout design (not implied by Stripe subscription checkout) |
| [MyHammer Germany](https://www.my-hammer.de/auftraggeber-info/so-funktionierts) | Customers post requests, get proposed contractors, review profiles and compare estimates; contact details shared to selected trades | P0: do not treat EN/DE language switch as business market jurisdiction; complete German registration and credentials before activating DE workflows. Market-country independence staged in PR #17 |
| [Houzz Pro UK](https://pro.houzz.co.uk/for-pros/schedule) | Dependency-aware project timeline, tasks, shareable schedules, client dashboards and mobile app | P1: clarify job owners, next action and due dates; P2: dependency alerts, schedule templates and customer-visible milestones |

**No assertion that a competitor's payments, warranty or AI estimator can be copied or is approved for Craftvaro.** Payment regulations, guarantees, trademark/IP and credential APIs require separate contracts/compliance.

## Verified repository / CI findings

Source facts as of this review:
- Main branch has React 18, Vite, Tailwind/shadcn, Supabase, Stripe trader subscriptions, Capacitor, 5-role marketplace/TraderOS paths, KYC gate, customer portal, site evidence, basic schedule, materials and dispatch views.
- The latest existing draft PRs #11/#14/#17/#18/#19 have passing checks, **but are not merged and many require a coordinated database migration**. Do not infer a live backend state from CI alone.
- **P0 job address visibility:** current ordinary-job RLS broadly exposes complete rows to paying traders. PR #19 prepares an explicit private job / safe lead RPC split. The planned migration must precede its frontend; this branch is **not** a substitute for that permission fix.
- **P0 quote integrity:** generated-total and multi-request quote save in main can fail partially. PR #14 stages atomic RPC and permission protections; migration first.
- **P0 merchant delivery:** PR #11 stages admin confirmation and server transition audit; migration and matching driver frontend first.
- **P0 new-account role / notification write:** PR #18 stages safe auth trigger and notification grants; release coordinated with Edge Function.
- **P0 UK/DE identity:** PR #17 separates country from language, but legal operator/DE launch and user testing still need sign-off.
- **P1 no-migration repairs in this PR #20:** job evidence Storage path, collision-safe names, partial file success/error recovery, generic no-PII trader broadcast, customer job review, mobile action placement/reduced motion and public responsive Playwright smoke.
- Main's payment system includes trader subscriptions. Do not display quote payment as settled or claim escrow, marketplace payout or merchant purchase without source-of-truth integration.

## Curated OSS / UI / agent resources (verified public repositories)

| Repository | Targeted value | Integration decision |
|---|---|---|
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | Art direction and real-browser visual review rather than generic gradients | Already documented in DESIGN.md; use prompts/critique, not unreviewed auto-imported assets |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Consistency critique, polish, accessibility review | Already in advisory GitHub checks; remain advisory until provenance/version pinned |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | Product-owned design documentation and responsive UX recipes | Borrow structure, **not competitor branding**; own visual rules in DESIGN.md |
| [dequelabs/axe-core](https://github.com/dequelabs/axe-core) | Automated accessibility audit | Add to browser workflow after package pin/review; report violations, not unsupported WCAG-conformance claims |
| [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | Scriptable browser and UI operation for coding agents | Test non-production personas and mock PII only; use Playwright CI fixtures for repeatability |
| [xyflow/xyflow](https://github.com/xyflow/xyflow) | Dependency visualisation for large projects, job tasks/dispatch | Consider later for planner UI if schedule and permissions are stable; avoid bloating first paint |
| [maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js) | Service-area visualization | Only approximate service zones on prospect screens; never plot exact customer address before award |
| [langchain-ai/langgraphjs](https://github.com/langchain-ai/langgraphjs) | Traced, human-approved long-lived agent workflows | Plan after trace/tenant-isolation and approvals; no autonomous invoice, award, merchant or payment decisions |
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | MCP integration patterns and maintained examples | Only allow-listed tools with least-privilege tokens; user consent for source reads and writes |

These are **review candidates, not dependencies installed by this PR**. Audit licences, security advisories and supply-chain provenance before integration.

## Recommended agent architecture (not deployed)

A separate orchestrator, with strict Craftvaro tenant/market and user permission context, may run:
1. **Private Job Brief Assistant** — summarise a customer draft locally/server-side, flag possible PII and request explicit approval before any public release. Never insert raw title or postcode into broadcasts.
2. **Verified Trade Match Assistant** — match by postcode *district*, category, credential, verification and paid subscription using server-controlled policy. Do not call a service 'verified' based on an LLM prediction.
3. **Quote Comparison Assistant** — explain scope differences, excluded work and estimated totals; read only offers authorised to the customer. No automatic acceptance.
4. **Schedule & Dispatch Assistant** — propose dependencies, visits and delivery availability; execute only after role-controlled staff confirmation and validated server transactions.
5. **Evidence/Compliance Assistant** — extract opt-in site documentation for human review, redact PII, preserve original evidence with signed URL and audit; never issue a certification or Gas Safe attestation.
6. **Customer Support Assistant** — explain statuses and raise support cases; no finance/write side effects without permissions and owner approval.

**Controls before agent activation:** scoped MCP adapters, tenant and country data segregation, prompt-injection screening on documents, egress allowlists, max token/cost budgets, PII redaction, typed tool schemas, explicit human authorisation for write/finance actions, full execution log and rollback/recovery paths. An LLM must not use an API service-role key from the browser.

## Product-specific visual design direction

- **Customer/mobile (360–390px):** one obvious action per screen, persistent step context, minimum 44px targets, explicit error recovery, scope/price clarity, private-data warnings and a final review. Show only verified credentials and genuine reviews.
- **Tablet (768px):** two-column job/review layout when enough width, consistent filtered lists, no horizontal document overflow; support keyboard and portrait orientation.
- **Desktop (1440px):** work-queue header with status/owner/due/next action, compact evidence timeline, structured side panel; keep finance estimated vs actual distinct.
- Retain Craftvaro's navy/orange identity and existing tokens. Replace repeated glass-card decoration with deliberate flat operational surfaces and consistent trade-specific badges, not a generic Lovable template.
- Respect prefers-reduced-motion, 200% zoom, contrast and focus; run independent public browser smoke and signed-in role scenarios.

## Release order and acceptance gates

1. **Independent safe PR #20**: no schema change. Validate and merge after CI/browser smoke; run a signed-in evidence upload/delete test later.
2. **Stage PR #19 first for PII**, together with its matching database changes and server RPC. Direct PostgREST authenticated role tests must fail to see an unawarded job's full address.
3. **Coordinate PR #14 and #18**, with hosted migration and Edge Function and real quote/account tests. Do not merge a frontend ahead of missing RPC/trigger.
4. **Coordinate PR #11** for supplier confirmations and server-recorded delivery state.
5. **Release PR #17 only with legal UK/DE wording, identity, billing, and German-role acceptance**. German signup/payment remains disabled until regulatory/merchant operational approval.
6. **Pilot**: signed-in flow tests for customer/trade/driver/admin/staff, 360/390/768/1440px and physical iOS/Android, with accessibility and incident recovery. No production credentials or payouts in test fixtures.

**Critical outstanding blocker:** the connected Supabase account may not expose the Craftvaro staging project. Never run Craftvaro migration SQL against another product's project, even if its token works.
