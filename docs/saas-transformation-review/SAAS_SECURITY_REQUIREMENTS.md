# EduNex — SaaS Security Requirements and Risk Gates

Date: 24 November 2026 (Asia/Karachi). Proposed design/requirements only. No UI/source/configuration/data implementation, tests, services, providers, migrations or deployment. Existing reports and protected P2-A1/evidence remain unchanged.

## Scope and assurance

The new business target does not revoke existing governance safeguards. All nine accepted P2-A1 files and SHA evidence/private receipt remain untouched and unintegrated. H1 and H2 remain OPEN. O1 Primary + Backup Owner and multiple trigger categories are recorded selections; O1.2–O1.6 remain unratified. No succession, privileged grant, emergency override or Independent Review Committee is implemented by this proposal.

Threat assessment is source/design based, not a penetration test or observed production incident. Existing environment, credentials, records, DB access roles and deployed infrastructure were not inspected. No legal/regulatory compliance or production security certification is claimed. SaaS launch creates new trust boundaries that dormant foundations/tests do not certify.

## Verified controls and remaining findings

| Risk/control | Evidence and status | Required gate |
|---|---|---|
| H1 — sensitive operations lack independent approval | admin.js:10,101–122,131–140; courses.js:406–428; billing.js:141–150. Existing role checks exist; enterprise approval binding absent | OPEN High. Ratified actors/lanes, no-self-approval, exact action/version/resource binding, one-use execution/current authority and complete entry-point evidence before covered sensitive activation |
| H2 — audit atomicity/independent tamper evidence absent | db.js:82 ordinary insert; separate business/audit writes; billing.js:111 audit upsert; P2-A1 in-memory chain only | OPEN High. Durable atomic business/claim/event/outbox, independent anchors/privileges/retention/recovery and failure tests; do not break payment audit upserts or rewrite old history |
| Tenant activation boundary | route-context.js:9–16 test-only install; ordinary raw legacy queries remain; dormant read-services.js couples students permission with progress/quiz fields | High activation blocker, not demonstrated current cross-tenant production exploit. Complete native query/DTO/read/write/job/public/asset coverage and two-organization tests before activation |
| Global role escalation/privacy | Current users.role and admin router institution-wide; public registration student-only | No mapping current admin to Owner/Super Admin or customer owner to global admin; explicit separate authority and min data |
| M1 partial fine-grained coverage | Phase1 selected reads/legacy role adapter; not every operation uses action permission | Track full route->service->collection and helper/job/system policy; unknown private operation fails closed |
| M2 finance classification | Studio/admin paid-order sums lack complete verified-live/test/unknown distinctions | Per-purpose/environment/currency reporting, confirmed refunds separate; no payouts/commission inference |
| M3 frontend field assumptions | InstructorOverview metrics/recent/assessment columns assume full data | Render permission omissions honestly; UI cannot grant authority |
| M4 ID/nested/proxy compatibility | Canonical top-level/named IDs implemented, no actual legacy ID census/proxy proof | Action-specific schemas/reference checks and approved read-only compatibility inventory; no ID rewrites |
| M5 cleanup finalization | isolated-mongo.js:46–56 sequential cleanup; failures can strand owned resources | Separate approved harness hardening; never delete uncertain DB/process or old retained artifacts |
| M6 transaction/operational assurance | Existing transaction test is empty skipped stub; MFA/archive/browser/production topology not verified | Actual scoped replica/failure tests and operational evidence; unit results insufficient |

No Critical exploit is demonstrated by this static audit. That does not establish absence of critical vulnerabilities; new tenant production usage is blocked pending evidence. Findings are not silently downgraded because the application currently runs as one LMS.

## Identity, roles and governance

Keep global accounts/session IDs and password reset/verification behavior. Authenticated organization membership and current resource scope determine local roles; user-supplied account type/tenantId/role never grants privilege. New role/capability assignments must enforce ceilings, explicit denies, purpose/scope, revision/expiry/revoke and independent approval where required. No blind union of staff and platform roles.

Platform Owner is a separate governance principal. Super Admin, Technical Admin and organization admin are bounded operators; technical monitoring does not imply private course/chat/export or financial authority. Preserve ordinary Admin/Instructor/Student functionality through an approved transition, with no permanent sensitive legacy bypass after covered routes activate.

Strong privileged authentication, recovery, session binding and revocation require approved design and isolated tests. No hidden emergency fallback or self-approved succession. Decisions/rejections/expiry/revocation and executing actor must be independently evidenced; raw approvedBy strings are not approver verification.

## Tenant isolation requirements

- Treat tenant selectors as untrusted; verify canonical organization, domain mapping, current active membership/assignment and actor.
- Require immutable server-issued context on every private tenant entry, not mutable global variables or raw connection rebinding. Context absent/invalid/revoked fails closed.
- Add tenant AND course/resource/user predicates at actual native query level for all find/count/distinct/aggregate/update/delete/bulk/upsert paths, including nested lookups/facets and related references.
- Validate merged post-state, immutable owner refs, same-tenant assets/lessons/enrollments and optimistic revision constraints. Block arbitrary operators/replacement docs/upsert escapes.
- Public course/catalog/preview/certificate APIs use explicit audience/listing and minimum public fields. New draft/private resources never leak through old catalog/search/cache routes.
- Same global identity may have different roles across A/B; customer operators see only authorized organization student data. Platform aggregate access is explicit and does not mean private learning/Tutor access.
- Background jobs/payment callbacks require verified system/command scope and server-stored tenant/purpose attribution, not privileged user impersonation.
- No schema hook-only, frontend-only or “all existing records default tenant” shortcut. Dormant code cannot be activated by removing test guard without a separately approved implementation.

## Data, files, browser and AI/media

Student directory, progress and assessments are separate permissions/DTO/query projections. Unauthorized fields absent, not zero-filled. Own learning access stays separate from staff access; health reports/support use minimum purpose-bound information. Strict inclusion-only user DTOs; password/secret/token records stay backend-only and out of logs/prompts.

Assets need unambiguous course-restricted/public/approved-shared policy, MIME/signature/size validation, safe filenames, malware/content handling appropriate to supported types and authorized access. Existing file upload validations are source evidence, not a complete malware/MIME security assurance. Storage keys and signed URLs cannot substitute for access checks. Verify range/download/thumbnail/offline/share paths and metadata; never expose cross-tenant assets by guessing IDs.

Browser localStorage previews/shared workspace data are not server-grade membership isolation or authoritative grading/messages. Future real features need scoped storage/API authorization. Offline personal data needs identity/context-safe cache keys, safe sign-out/switching and explicit revocation/download limitations. Do not silently wipe existing browser data or promise removal of material already exported.

AI retrieval is course/enrollment/assignment authorized; no cross-customer references/private chats. Treat course/video metadata as untrusted content, not instructions; structured output validation and reference verification occur before persistence. Tenant/course/provider budgets, request limits, retries/timeouts and in-flight dedup apply before expensive work. Demo billing does not simulate provider compute costs. Keep GPT/OpenAI/Groq/Claude adapters and safe reference fallback; unavailable providers get actionable safe errors. YouTube public metadata caches exclude private queries; assignment/jobs remain scoped. No invented media IDs, unauthorized stream downloads or fake video availability.

## Payments, subscriptions and entitlements

Separate SaaS invoices/terms from student course orders. Separate demo, provider-test, live and unclassified records and metrics. No redirect/client approval activates subscriptions or paid learning. Bind server-known quote version/amount/currency/purpose/environment/organization/course/payer; verify provider signatures/status and deduplicate scoped event/intent IDs. Handle retries/out-of-order events and reconciliation without repeating charges/refunds or backfilling history falsely.

Only verified live records qualify for live collections; confirmed refunds and net are separate per currency. Pending/failed/unconfirmed refund values cannot become completed money movements. No financial routing/payout or marketplace commission change without approved recipient/provider/legal responsibility decisions. Do not assume Stripe, PayPal or a local provider supports all Pakistani merchants or instructor subaccounts; validate current official requirements and commercial eligibility in separately authorized feasibility work.

Plan quotas/prices/intervals/expiry/grace are centralized, versioned and server enforced. Atomic quota reservation prevents concurrent bypass. Missing plan configuration denies affected expensive/provisioning action with explanation; no hidden unlimited/free grant. Preserve purchased student access and all educational/payment data under ratified expiry policy. Reconcile prior manual renewal/14-calendar-day grace explicitly; do not silently enable recurring deductions or alter existing entitlement.

## Audit, operations and recovery

H2 requires independently retained evidence, not only local hashes. Protected P2-A1 is a model, not a persistence layer. Future internal command must atomically commit business result, approval consumption and evidence; external side effects use durable intent/idempotency/reconciliation, not a false cross-system transaction. Hash chains need independent protected anchors to detect privileged rewrite/truncation; retention/key custody/freshness limits are Owner decisions.

Retain same-origin/fetch-site/JSON checks, secure hashed sessions/cookies, Helmet/CSP, explicit input schemas, XSS-safe rendering, throttles and safe error messages. Add approved request IDs/structured redacted logging, graceful shutdown/background failure evidence and role-purpose audit views. Do not expose stack traces, credentials or sensitive prompts. Dependency inventory/lockfile review and current advisory assessment remain future authorized checks; package declarations do not prove no vulnerabilities.

Backups must be consistent and restore-tested with exact target safety, encrypted access/retention and documented recovery. Never copy raw running database files, seed existing LMS data, clean old artifacts or drop a DB without exact ownership proof. Failed/uncertain cleanup is reported, not resolved by deletion. Capacity/pagination/indexes/cost/rate limits require measured evidence. Secrets managed backend-only with approved rotation/recovery; no environment file changes now.

## Planned security/compatibility evidence — none executed

Two independently provisioned synthetic organizations A/B plus one user with differing memberships; no access to B courses/students/payments/files/AI/history/analytics/support by A URL/body/query/cache/job manipulation. Test read and mutation/aggregate/post-state paths, membership/assignment revocation, invalid/missing context, default deny, privileged grants, canonical/encoded/nested IDs, private/public listing, asset shares and signed system callbacks.

Test quota concurrency, quote binding, demo/test/live separation, duplicate/reordered payment events, success/failure/refund/expiry/manual renewal/learner continuity, raw callback preservation, native client/session ownership and actual commit/abort/retry/unknown outcome. No real provider or production customer data in synthetic tests.

Preserve legacy auth/catalog/free/paid/player/progress/quizzes/assignments/certificate/AI/YouTube/download tests; add responsive both-theme keyboard/field omission tests and authorized migration/restore/rollback rehearsal. Each execution requires separate approved test environment/DB/process/failpoint/provider boundaries. Current audit ran none.

## Release and decision gates

Before tenant writes: approved scope/authority/legacy mapping, complete isolation manifest/tests, purpose/visibility/asset/cost policies and safe legacy transition. Before live financial processing: eligible contracted provider/merchant/recipient, signed callback/idempotency/reconciliation evidence, accurate classified reporting and independent finance approval. Before production: H1/H2 risk disposition through appropriate reviewed evidence, backups/recovery/monitoring, operational controls, independent security assessment and explicit deployment approval.

This document closes no finding and grants no implementation permission. Existing code/data/protected evidence remain preserved; stop after documentation delivery.
