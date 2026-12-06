# Craftvaro — December 2026 CI, UI/UX, competitors and open PR release audit

Date: 6 December 2026. Canonical source: `asaffilate01-ship-it/jobflow-tradehub`.
Status: Repo source audit + a new frontend-only quick-navigation/SEO change. A green GitHub workflow is **not** proof that its SQL, Edge Functions, payments or mobile app have been deployed.

## Current CI and release state

- Main `997a10d753cfa99aa795f1259e094c19854c2202` passed the existing CI and responsive-browser jobs at the start of this audit. No newer failing `main` run was found.
- Open PRs `#11`, `#14`, `#17`, `#18`, `#19` are draft release candidates. Their source CI success does **not** verify Craftvaro's hosted database migration ledger. Continue to hold any frontend that requires a missing RPC or changed RLS.
- Older PRs `#1`–`#4` are incompatible with current main (GitHub mergeable=false); they contain overlapping and partially shipped go-live work. Do not blindly merge stale branches and replace newer main code.
- PR `#6` concerns Veyumo account linking and Gigs/billing integration: needs independent customer identity, linking consent, financial entitlement and hosted API checks before merge.
- PR `#7` adds activity/notification SQL. Its source is stale/conflicting and requires a live migration, recipient-RLS and security review.
- The connected Supabase organisation exposes **DISHBEE only**, not Craftvaro. Never execute Craftvaro SQL on DISHBEE or assume its migration history can be used for Craftvaro.
- No production database migration, payment, Stripe configuration, credential, foreign platform account or Lovable credit is changed by this new UI PR.

## Competitor evidence and gap priorities

| Comparable product | Current, source-verified capabilities | Craftvaro response |
|---|---|---|
| [MyBuilder](https://www.mybuilder.com/how-it-works) | Guided job posting, photos, contractor shortlisting, contact details shared only when the customer agrees, estimate/review comparison | **P0** Customer-authorised address/contact visibility in staged PR #19; **P1** richer offer comparison once atomic quote PR #14 is deployed |
| [MyHammer](https://www.my-hammer.de/auftraggeber-info/so-funktionierts) | German task posting, suitable nearby contractors, emailed offers and customer-selected contact disclosure | **P0** real German entity/country/credential checks before DE launch; **P1** selective introductions and explicit customer approval |
| [Checkatrade TradeMore](https://www.checkatrade.com/trademore) and [Trades App](https://www.checkatrade.com/support/trade/trade-jobs/managing-work-on-checkatrade) | Quotes, invoices, certificates, scheduling, customer management, lead statuses, and optional AI-driven inbox enrichment | **P1** unified work queue, controlled statuses, document lifecycle. No unverified calendar or billing claims; any AI extraction must be opt-in, scoped, auditable and reviewable |
| [Houzz Pro](https://pro.houzz.com/for-pros/feature-mobile-app) | Mobile project/schedule, client communication, approvals, photos, invoices, daily logs, limited client dashboards, selected offline use | **P1** make all existing Craftvaro destinations findable, accessible on phones and tablets, and tied to real permissioned workflows; **P2** controlled progress digest and offline evidence queue after storage controls and audit are proven |

## Why this UI phase

The repo has separate public/customer, trader, driver and administrator layouts with many operational routes. Mobile bottom navigation exposes only a few; the remaining pages are scattered across sidebar and account menus. Yet `cmdk`, Radix Dialog, React Router and icons are already present. Adding a role-aware command palette provides fast, native-like findability **without an additional SaaS bill, dependency or schema change**.

### Implemented

- **Quick Navigate**: keyboard `Ctrl+K` / `⌘K`, a single responsive header trigger and accessible command dialog. Search static route labels, keywords and role-safe categories; no customer records, server queries, user messages or AI-generated destinations.
- Navigation is split by public/customer, trader, driver, admin, agent and staff role. This is only a visual filter; `ProtectedRoute`, TierGate, KYC and RLS retain authority.
- One compact palette trigger in public navigation prevents duplicate keyboard listeners at mobile/desktop breakpoints. The trader and admin workspaces each receive their own trigger.
- **SEO/meta fix**: restore the public robots directive after leaving a protected page in the React SPA; don't accidentally publish a `noindex` on the homepage after navigation.
- Regression tests: route catalogue exists, role visibility, no private dynamic URLs, mounted once per shell, robots metadata cleanup, Playwright mobile and desktop open/search/escape/navigation.

## Roadmap: gen AI, agentic AI and MCP (not deployed)

1. **Read-only case digest**: With an explicitly authenticated job party, summarize permission-scoped quotes, milestones and site updates for human review. No raw or unselected customer address to external LLMs.
2. **Customer-approved job brief drafting**: Suggest clearer, privacy-safe public scope text; never automatically publish, expand visibility or disclose contact details. Human approval and server RLS must precede sending.
3. **Quote comparison co-pilot**: Identify exclusions, material quantities, insurance and milestone differences from **only authorised** bids. Costs remain calculated by typed code and verified database totals, not generated estimates.
4. **Agentic project coordinator**: Propose schedule changes and supplier communications. Require human confirmation + signed, role-gated server actions for posting, award, procurement, invoice/settlement and dispatch. Store retries, approvals, cost budgets and audit.
5. **MCP**: Start with scoped read-only adapters to company-owned schedules, evidence and order status, using tenant + market + user context. Strict tool allowlist and consent. No browser-exposed service-role key, autonomous payments, licence verification or untested GitHub merge agents.

## GitHub/open-source inspiration already verified

- [pbakaus/impeccable](https://github.com/pbakaus/impeccable) — current design review is advisory, not a build gate.
- [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) and [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) — product-specific style and quality rules, without copying another brand.
- [dip/cmdk](https://github.com/dip/cmdk) — the command menu primitives are already installed through Craftvaro's existing `cmdk` dependency; no new package needed.
- [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) and [dequelabs/axe-core](https://github.com/dequelabs/axe-core) — controlled browser exploration and accessibility checks, using only staging personas.
- [langchain-ai/langgraphjs](https://github.com/langchain-ai/langgraphjs) — potential human-reviewed agent orchestration after tool security and operational policy are audited.
- [xyflow/xyflow](https://github.com/xyflow/xyflow) — graph UI for schedule dependencies once status truth is established.
- [maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js) — service-area maps without exposing exact client locations.

## Next release gates

- **Independent frontend**: merge this quick-navigation/robots fix after unit, lint, typecheck, production build and Playwright responsive checks; verify the merged commit's main CI.
- **Server privacy and account integrity**: connect the real Craftvaro staging project, compare migration ledger and policies, apply PR #19 + #18 + #14 in reviewed dependency order and test actual JWT access, email confirmation, quote rollback, notification RLS and exact address-release rules before any source publish. Do not assume all three migrations safely deploy together without a staging rehearsal.
- **Fulfilment and EU market**: stage #11 with driver/merchant/RLS checks; release #17 only with German entity/legal/credential/business approval and real user-country acceptance.
- **Legacy PR cleanup**: review each stale PR for unique commits not already on main. Close superseded PRs with cross-references only after human/code review, never merge older conflicting branches merely to make the open PR count zero.
