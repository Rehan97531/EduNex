# Phase 0.5 Security Plan — Demo Payments

Documentation only; controls below are proposals, not implemented or verified security. Retain the [Phase 0 security risks](../saas-phase-0/Security-Risk-Assessment.md), tenant-isolation design and prior approved D1–D6 safeguards.

| Threat / boundary | Required design control | Future negative/regression test |
|---|---|---|
| Client posts approved/mode/live/foreign academy | Server derives context/mode and immutable quote; rejects unsafe fields | Tamper every identifier, status, amount and currency |
| Student or instructor approves SaaS | Explicit named platform demo-review permission, separate from global admin/membership | Student/instructor/ordinary LMS admin denied platform API |
| Instructor A reads/reviews B | Scoped find/update/count/aggregate/export; verified membership and assignment on every request | Cross-tenant list/detail/review/notification ID substitution denied |
| Reviewer loses access while request pending | Re-evaluate authority at decision/delivery time | Revoked membership cannot review or receive private details |
| Applicant approves own request | Recommended independent-review rule; owner must approve delegation/fallback | Self-approval denied under selected policy |
| Demo grants escape to production | Server environment allowlist, mode-bound access, production default deny | Fake cookie/header/deployment-mode change cannot grant live access |
| Broader demo auth bypass | Payment policy separate from existing seeded-account/email/auth demo flags | Payment demo does not enable account seeding or weaken verification |
| Duplicate approvals/race | Pending compare-and-set revision, unique grant/invoice identity, idempotency | Concurrent approve/reject and duplicate renewal cannot double grant |
| Crash during decision/grant | Transaction or reviewed saga with durable reconciliation and outbox | Restart at each boundary; approved but unfulfilled recover once |
| Notifications leak buyers | Minimum DTO, current recipient checks, scoped detail link, no global broadcast | Foreign/stale staff denied detail and retry delivery |
| Logs/card data | No card fields, proof-of-bank-payment forms, secrets or raw provider payload; safe errors | Reject unexpected sensitive fields; check logs/exports |
| Demo enters actual revenue | Immutable mode/purpose/environment predicates in all reports/exports | Mixed-mode, mixed-purpose, multi-currency totals exclude simulations |
| Legacy enrollment conversion erases evidence | Additive grant provenance; preserve IDs/progress/attempts/certificates | Demo-to-live later retains approved learning evidence; paid/free source never downgraded |
| Old global automatic approvals reused | Preserve historical records but no replay into new scoped terms | Legacy approved records cannot activate arbitrary academy/subscription |
| Abuse/spam | Auth, CSRF protection appropriate to sessions, bounded validation, throttles, paginated scopes | Submission/review flood and injection tests; no bypass via search/export |

Do not create a general platform-support override from the demo inbox. Technical Admin emergency access, retention schedules, environment exceptions, reviewer delegation and corrective revocation remain owner-review gates. Audit decisions include actor, time, scope, reference, prior/new state, reason, policy and grant outcome; restricted append-only storage and reviewed retention/backup treatment. Do not place private customer data in unlimited notification history.

No packages, vulnerability scans, database tests or production security checks were executed for this documentation task. Application implementation, isolated test execution and live/production configuration require separately bounded authorization. [Decision register](PHASE-0-5-DECISION-REGISTER.md).
