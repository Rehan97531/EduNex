# EduNex — Implementation Roadmap and Initialization Plan

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Status and change control

This is an incremental plan around the existing LMS. It neither restarts old phases nor authorizes SaaS activation. Existing accepted work and historical records remain intact.

| Stage | Current/proposed work | Main files | Dependencies and exit gate |
|---|---|---|---|
| 0 | Current-state inventory and preservation | Existing src/server/shared/docs, package/config | Source baseline, known uncommitted changes, complete capability labels |
| 1 | Marketing presentation refinement | Existing saas-marketing.css, SaasMarketingLayout.jsx and individually approved marketing pages | Preserve headline/routes/pricing/contact; current source/build work exists; rendered acceptance still pending |
| 2 | Isolated frontend verification | External harness proposal; no app-file change implied | Approved assurance level, runtime/versions, synthetic fixtures, privacy/retention, owned processes |
| 3 | Legacy authorization/consumer gaps | authorization/*, app.js, courses.js, admin.js, InstructorOverview.jsx as separately approved | H1/H2/M1–M6 requirements; no new roles or private P1-C merge |
| 4 | Durable approval/audit integration proposal | Existing protected governance modules are NOT an automatic edit scope | Ratified authority/lanes, durable evidence, safe financial callbacks; new package approval |
| 5 | Full organization isolation | tenancy/* plus every affected router/service/job | Legacy ownership policy, all reads/writes/assets/reports covered, actual A/B tests; no guard removal shortcut |
| 6 | Subscription/entitlements | Future approved models/services/UI; existing billing remains independent | Configured versioned plans/quotes, currency, expiry/data preservation, idempotency and settlement decisions |
| 7 | Organization/branding/operations | Future exact allow-list | Secure membership/onboarding, domain verification and access controls |
| 8 | Optional learning expansion | Existing/future assignment/calendar/message/live adapters | Server-backed scope, data privacy and provider approval |
| 9 | Release readiness | Deployment runbook, approved infrastructure | Security findings, regressions, restore drill, monitoring and explicit rollout approval |

## Delivery workflow for each package

1. Owner approves precise behavior, files, DB/provider/testing boundaries.
2. Read source and all relevant prior decisions.
3. Record baseline and recoverable source copy; preserve existing changes.
4. Define positive/negative cases before making the bounded change.
5. Implement minimum compatible extension; no unrelated formatting.
6. Run only separately authorized checks on proven disposable resources.
7. Review diff, hashes, data impact, actual evidence and rollback.
8. Stop for Owner acceptance; do not auto-start next stage or deploy.

## Acceptance criteria

Marketing: six pages, all preserved CTA/auth routes, truthful unavailable states, theme/reduced motion, actual responsive/keyboard evidence.

Authorization: direct API deny/allow, resource ownership, encoded IDs, strict field omission and legacy compatibility.

Governance: independent non-conflicted approval bound to actual executed action and durable atomic evidence; synthetic unit success alone is insufficient.

Tenancy: full route/service/query/job/export/asset coverage plus leakage/mutation/transaction tests. Existing legacy records must not receive guessed ownership.

Subscriptions: backend-enforced entitlements, no invented prices, clean demo/test/live separation, confirmed callbacks and no data loss at expiry.

## Rollback per stage

Frontend: reverse owned hunks/build from reviewed baseline.
Backend: compatible adapter/feature rollback without dropping data or disabling security.
Schema/index change: separate approved forward/backward plan and backup/restore drill; no destructive reverse migration by default.
Provider effects: reconcile confirmed external outcomes; never pretend source rollback reverses a charge/email.
Governance: preserve original evidence, including failed attempts; do not rewrite audit history.

## Outstanding dependencies

Commercial plan configuration, legacy ownership resolution, approvals/Owner identity ratification, audit storage/retention, browser isolation, disposable replica-set tests, provider eligibility and data-retention policy remain decisions/evidence requirements. See [Decision register](EVIDENCE_DECISION_REGISTER.md).
