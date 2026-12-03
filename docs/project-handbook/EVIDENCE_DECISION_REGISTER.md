# EduNex — Evidence, Decisions and Documentation Provenance

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Evidence taxonomy

Source-inspected = code/document exists and was read.
Historical = retained report or earlier authorized execution, not a fresh run.
Executed = actually run within the stated package.
Planned = design requirement, not implementation.
Unknown = unavailable/unverified.
Blocked = required authorization/environment not established.

For this package, executed work is document creation and read-only inventory/link/hash checks only. No application test/build/service/browser/database/provider execution occurred.

## Principal sources

| Source | What it supports / limitation |
|---|---|
| ../../package.json | Current scripts, declared stack/dependencies and Node minimum; not installed-runtime assurance |
| ../../src/routes/AppRoutes.jsx | Current marketing/account/public/workspace routes |
| ../../src/layouts/SaasMarketingLayout.jsx | Shared account/marketing scope and current motion lifecycle |
| ../../src/styles/saas-marketing.css | Current navy/blue/teal theme and marketing motion/refinement |
| ../../server/app.js | Mounts, raw webhook order, startup/background behavior |
| ../../server/db.js | Native collection access, runtime indexes and ordinary audit helper |
| ../../server/course-models.js | Actual Course/Enrollment/Review validation and status values |
| ../../server/auth.js, ../../server/authorization/registry.js | Existing three roles and selected permission boundaries |
| ../../server/ai-course-creator.js | Current five-request admission, job/draft and provider-budget behavior |
| ../../server/ai-providers.js | Existing provider IDs/model selection |
| ../../server/test-support/isolated-mongo.js | Actual disposable process/marker cleanup mechanics and limitations |
| ../EDUNEX_PHASE_1_FINAL_CLOSURE_REVIEW.md | Historical 122 passed / 0 failed / 1 skipped; H1/H2/M1–M6 |
| ../EDUNEX_P2_A1_IMPLEMENTATION_REPORT.md | Historical bounded synthetic governance implementation; 44 new tests and reported combined run |
| ../saas-transformation-review/SAAS_ARCHITECTURE.md | Future SaaS proposal, not current activation |
| ../saas-transformation-review/SAAS_DATABASE_DESIGN.md | Future schema impact proposal |
| ../saas-transformation-review/SAAS_SECURITY_REQUIREMENTS.md | Open security/activation gates |
| ../saas-transformation-review/SAAS_PHASE_1_BROWSER_VERIFICATION_REPORT.md | Retained blocked browser verification |
| ../saas-transformation-review/SAAS_PHASE_1_BROWSER_HARNESS_OWNER_APPROVAL_DECISION.md | Pending assurance/runtime/privacy decisions |
| ../premium-visual-review/PREMIUM_VISUAL_DIRECTION.md | Original design direction; later explicit Owner instructions govern implementation scope |

The root README is retained unchanged. Some historical startup/demo/test guidance is broader than current safe execution boundaries; this handbook flags those effects rather than silently altering history.

## Historical execution ledger

| Evidence | Result | What it does NOT prove |
|---|---|---|
| Retained Enterprise Phase 1 closure | 122 pass, 0 fail, 1 skip reported and reviewed historically | Current suite totals, transaction verification, browser/production certification |
| P2-A1 report | 44 new pure synthetic governance tests; final combined 51-test run reported | Real identities, durable DB audit, real approval execution |
| Earlier authorized marketing build in this chat | Vite build exit 0; 2235 modules transformed; large-chunk warning; updated dist | Runtime flows, responsive/a11y, secure backend or deployment |
| Earlier marketing source/artifact inspection | Scoped CSS/motion included; existing sources preserved outside approved edits | What a particular live browser actually rendered |
| Current handbook preparation | Read-only audit plus new documents | No fresh application/test/build results |

Latest historical build log was delivered in the chat, not a new independently retained test artifact in this handbook. Do not invent a log path or treat the current source as the source tested by every older run.

## Owner decision register

| ID | Decision | Current state |
|---|---|---|
| D-01 | Exact future SaaS organization/legacy ownership scope | Pending bounded design/activation approval |
| D-02 | Plan prices, limits, entitlements, currencies, renewal/expiry policy | Pending; marketing tiers informational |
| D-03 | Subscription merchant versus instructor course settlement/payout model | Pending |
| D-04 | Owner/Super Admin authority, lanes, no-self-approval and execution policy | Pending ratified production integration |
| D-05 | O1 unratified succession subsections, recovery and real identity assurance | Pending; no account work |
| D-06 | Durable audit storage, atomicity, independent anchors/retention and privileges | Pending; H2 OPEN |
| D-07 | Browser context-only versus independent OS/VM egress assurance | Pending |
| D-08 | Harness runtime/versions/install/downloads and owned lifecycle | Pending |
| D-09 | Synthetic evidence privacy/location/access/retention/cleanup | Pending |
| D-10 | Disposable replica initialization/failpoints and integration-test scope | Separate explicit authorization required |
| D-11 | Actual public contact channel/legal/commercial publication | Pending; no contact delivery implied |
| D-12 | Hosting/monitoring/backups/RPO/RTO/release authority | Pending |

Documentation creation is approved by the current request. It does not settle the decisions above or authorize implementation, tests, services, migrations, providers or deployment.

## Preservation statement

This package is designed to add only new Markdown files in docs/project-handbook. Existing root README, source/configuration, historical reports and protected governance evidence must remain byte-identical to their pre-package baseline. Completion verification must report actual preservation outcomes separately; no earlier SHA manifest is regenerated.
