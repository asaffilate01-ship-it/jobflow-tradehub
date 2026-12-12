# Craftvaro — ten-phase execution and release gates, 12 December 2026

Baseline: acc2dc2e7b7006d45d52cb28dfae3ce7e72d23c5. This change reconciles the review-only commercial partner brief from #28 with the newer main, adds hospitality maintenance source labels, public navigation/SEO and protects PWA CacheStorage and notification navigation. No account link, external transfer, payment, AI call, procurement, migration or production deployment is performed by this change.

## Workstreams / acceptance
| Phase | Release work | Status / evidence required |
|---|---|---|
| 1 | Security, RLS, signup, quotes (#19, #18, #14); reconcile older #1–4, #7 | BLOCK paid expansion until correct database and coordinated migrations are tested; no UI-only fix claimed. |
| 2 | Customer, trader, team, subcontractor, quote, award, schedule, invoices, disputes | Authenticated transaction tests and rollback/duplicate tests required. |
| 3 | Responsive navigation, dashboards, role-specific layouts, accessibility | Commercial brief and navigation shipped in this candidate; run CI and responsive browser checks; remaining roles require authenticated testing. |
| 4 | Commercial partners, property accounts, procurement and SLA | Review-only UK brief; no partner account or live award. Approved organisation membership and API intake remain required. |
| 5 | Materials, supplier orders, drivers, dispatch (#11) | Approved suppliers, authorised fulfilment, dispatch and financial reconciliation; hold migration-dependent PR. |
| 6 | Gabley, Gabley Retrofit, Domureva, Immoviq, Dokuvera, Dishbee, MealDeck, ChefzHub, Omniqora, finance, logistics, Veyumo (#6) | Draft source labels and existing outbox are not live links. Verify counterpart service auth, consent, tenant mapping, versioned contracts and durable acknowledgements. |
| 7 | AI/MCP tools, repair support, estimation, procurement, evidence | Tenant-scoped read-only tools first; human approval for mutations; test prompt injection, privacy, unsafe suggestions and usage budgets; no paid provider activation. |
| 8 | Native and PWA | Static offline fallback, cache eviction and same-origin push links; no private offline data; signed Android/iOS builds and real device tests remain. |
| 9 | CI, security, backup, billing, operational acceptance | Main CI baseline green; fresh candidate checks needed. Verify live RLS, migrations, Stripe webhooks and restoration. |
| 10 | UK/DE regional deployment (#17) | UK-first; Germany remains disabled pending market-specific law, operator, credentials, billing and consent review. |

## Production blockers
Only DISHBEE is exposed through the connected Supabase account. Do not run Craftvaro SQL on that project. Obtain the correct Craftvaro project connection and compare the deployed migration ledger with source; reconcile PRs #19, #18, #14 before publishing dependent UI; test RLS with distinct non-customer test identities and direct REST reads. Follow the existing protected, project-confirmed deployment workflow. Never close a conflicting PR until its unique changes are accounted for. Existing pricing and entitlement settings remain unchanged.

## Acceptance for this source-only change
Run launch preflight, typecheck, lint, Vitest, production build, public responsive Playwright at 390/768/1440 and advisory design review. The new service worker clears only prior Craftvaro caches and does not store navigation responses or arbitrary same-origin requests; its static offline page intentionally does not show account data. Push previews use generic text and same-origin links. Real service-worker update, push delivery, user-switch and native testing still required. The local brief's contact-detail warning is heuristic, not redaction, RLS or a data-transfer approval. No Lovable credits.
