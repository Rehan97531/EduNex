# Proposed Architecture — Existing LMS as the Learning Engine

## Implemented P1-B boundary — 24 November 2026

The Owner conditionally approved the next bounded slice. [Report](../EDUNEX_PHASE_1_P1B_IMPLEMENTATION.md) documents connection-bound Mongo loaders/adapters, separate staff/learner/legacy contexts, own read projections, selected real routes and system/provider defensive preflight. Explicit legacyDb wrappers are used; raw db()/driver prototypes are not patched.

Activation requires a fresh owned edunex_test_* target and matching marker in NODE_ENV=test. No ordinary startup activates tenancy, no real account/grant/ownership changed and production remains unenabled. Native/actual-router tests ran on Mongo9.0; final 70 tests produced 69 pass/0 fail/1 replica-set transaction skip. Full production multi-tenancy, transaction guarantees and commercial provider readiness are NOT claimed.


## Implemented bounded foundation — 24 November 2026

Six new modules under server/tenancy plus server/tenant-foundation.test.js now implement schema definitions, verified immutable membership/platform contexts, capability checks, canonical owner/course/lesson references and a restricted native repository surface. They are not connected to application startup or existing APIs. The existing LMS is not yet tenant-isolated.

[Implementation report](../EDUNEX_PHASE_1_FOUNDATION_IMPLEMENTATION.md) records 23 passing synthetic/AI/video unit checks and pending Mongo/runtime/migration/UI verification. Decisions: trusted request-local loaders, WeakSet provenance, no implicit admin platform authority, no import-time model/collection/index creation, and fail-closed unsupported aggregate/bulk/global-personal collection paths. No later SaaS/payment/UI work is implied.


## Phase 0.5 payment addendum — current development intent

**Owner requirement, 23 November 2026:** Demo Mode is intended now for BOTH instructor SaaS subscriptions and student course purchases. No live gateway integration is authorized at this stage. The gateway-oriented diagrams below describe future live behavior; current demo activation requires authorized server-side administrative approval, never a browser return or automatic success.

Add a mode-and-purpose-aware demo adapter, separate scoped approval services, durable grant reconciliation and outbox to the proposed boundaries. SaaS Admin reviews only authorized SaaS requests; academy reviewers review only their own course requests. All demo terms/enrollments are environment-bound simulation rights; no real revenue or production entitlement is inferred. Preserve manual 1/3/6/12-month renewal and the approved 14-calendar-day grace baseline.

See [Phase 0.5 decision register](../saas-phase-0-5/PHASE-0-5-DECISION-REGISTER.md), [Demo architecture](../saas-phase-0-5/DEMO-PAYMENT-ARCHITECTURE.md), [Payment architecture](../saas-phase-0-5/Payment-Architecture.md) and [Security plan](../saas-phase-0-5/Security-Plan.md). Detailed design approval and implementation authorization remain separate and pending. All legacy ownership, platform-grant, privacy, retention, backup/restore and rollout gates below remain in force.


**Design only.** Current source has no active tenant/SaaS foundation.

## Architectural decisions

| ID | Proposal | Rationale / preservation |
|---|---|---|
| ADR-01 | Keep React/Vite + Express/Mongoose modular monolith | Existing routes/components/services remain the foundation; no premature microservices |
| ADR-02 | Shared database, verified logical tenant isolation | Tenant-owned records scoped in repositories; global identity and personal data explicitly separated |
| ADR-03 | Named platform grants separate from tenant memberships | Existing global admin is not an implicit platform owner |
| ADR-04 | Fixed-duration manual terms | Matches owner clarification; a subscription service need not be an automatically recurring provider subscription |
| ADR-05 | Separate payment purpose and merchant context | SaaS company receipts cannot grant course access; course receipts cannot activate academy service |
| ADR-06 | Versioned plan/quote/grace/entitlement snapshots | Current paid terms survive pricing/policy edits |
| ADR-07 | Explicit, reviewed legacy academy mapping | Preserve all original IDs; missing tenantId never means “any tenant” |
| ADR-08 | Durable events/outbox/jobs before scale | Reliable retries/reconciliation without introducing a broker prematurely |
| ADR-09 | Path-based academies first; verified domains later | Same-origin compatibility before more complex custom-domain SSO |
| ADR-10 | Truthful feature availability | Browser previews/live-class plans are not current commercial services |

## Logical service boundaries

```mermaid
flowchart TD
    Public[SaaS public site] --> Auth[Global identity and sessions]
    AcademySite[Verified academy public site] --> Auth
    Auth --> Platform[Explicit platform permissions]
    Auth --> Context[Verified academy membership or enrollment]
    Platform --> Business[SaaS plans quotes terms invoices support analytics]
    Context --> LMS[Existing course editor player quizzes Tutor downloads]
    Business --> Payments[Purpose and merchant aware gateway adapters]
    LMS --> Payments
    Payments --> Events[Verified events reconciliation and ledger]
    Events --> Terms[Academy service grants]
    Events --> Enrollments[Student course entitlements]
    LMS --> ScopedDB[Scoped native repositories]
    Business --> ScopedDB
    Events --> Jobs[Durable jobs outbox and audit]
```

### Modules and existing anchors

| Boundary | Existing reuse | Future work |
|---|---|---|
| Identity | auth.js, sessions/tokens, Account/AppContext | Instructor intent, context choice, privileged step-up; preserve old accounts |
| Platform governance | admin audit/config patterns only | Explicit grants, platform DTOs, operator workflow and separate UI |
| Tenant registry | None active | Academy, membership, suspension, structured branding |
| LMS teaching | courses.js, course-models.js, Studio | Course-level scoped permissions; assignment workflow and authoritative collaboration |
| Student learning | learning.js, Player/Quiz/certificates | Tenant/reference-aware enrollment and own multi-academy access |
| AI/video | tutor/context/providers, youtube/jobs | Private context, budgets, cache/job scopes and material provenance |
| Subscription business | No active service | Plan versions, manual quotes/payments, service terms, grace and renewal |
| Course finances | billing.js/orders/demo | Approved tenant/merchant routing and separate reports |
| Support/notifications | notifications + nodemailer and browser previews | Scoped tickets/messages, transactional outbox, delivery/retry audit |
| Analytics | Recharts and existing aggregation patterns | Separate business/course books and accurate definitions |
| Media/offline | assets, downloads, ZIP and PWA | Tenant-aware storage grants and cache/version/privacy rules |

## API and route strategy

Proposed namespaces: platform business under /api/platform/*, academy management under /api/academies/:academyId/*, public academy DTOs under /api/public/academies/:slug/* and own learner resources under existing compatible /api/courses/* or versioned aliases.

Current /api/admin/* stays legacy LMS administration until an approved mapping moves it behind the legacy academy boundary. New /saas-admin screen must replace its current redirect deliberately after server permissions exist. No route may become a bypass merely because it is “legacy”.

Global auth pages may remain shared. Academy login carries a validated return context; the server resolves actual authority. Existing /courses/:id and /learn/:id/:lesson URLs retain their IDs and acquire verified academy context from the canonical course.

## Authentication and contexts

Session identifies a global user. It does not grant academy or platform privileges by itself. A server-created immutable TenantContext includes tenantId, userId, membership revision, effective capabilities, assignments and authorization purpose. Student requests additionally verify a matching enrollment and resource relation.

PlatformContext is distinct and audited; a platform analytics grant does not grant private learner-content retrieval. Public context uses safe published DTOs and cannot be reused for writes.

For later custom domains, prefer central identity with allowlisted, single-use, audience-bound code exchange; do not blindly share a broad parent-domain cookie or redirect to client-supplied hosts. Exact SSO/CSRF/cookie design requires Phase 9 security review.

## Persistence and transactional invariants

Use native scoped repositories because db.js returns native collections. Every transaction/repository operation must receive the verified context and database session. Atomically bind verified receipt, invoice, service grant/membership and audit/outbox events where supported.

MongoDB transaction-capable topology has not been verified in this phase; earlier observations indicated a standalone local source. A verified staging replica set or a separately reviewed idempotent saga/reconciliation design is a prerequisite, not an unannounced database configuration change.

## Jobs, caches and external services

- Provider-event inbox: stable account/environment/event identity, bounded leases, explicit failed/quarantined states and retries.
- Expiry/reminder jobs: authoritative term/policy snapshots, deduplicated notifications, no course entitlement deletion.
- Video jobs: existing course-version/lease engine extended with verified tenant ownership.
- AI generation: background jobs only under configured budgets; private prompt/material caches partition by tenant/course/version.
- Public YouTube metadata may be shared; course selections, private query context and job/user ownership may not.
- Email outbox: commit intent with the business operation; provider delivery and retry cannot silently lose the notification.

## Operations and rollout

Use staged feature exposure, staging data isolation, approved additive indexes, bounded queries, media/object-storage planning, request IDs, sanitized logs, service health and graceful shutdown. No CI/container/hosting deployment is asserted from the current repository.

Before any migration: confirm source, take a consistent supported backup, verify an isolated restore, review the association manifest and rehearse rollback. Do not copy running MongoDB raw files or run local/seed launchers to inspect data.

Current code snapshot/archive documents are historical evidence only; restored SaaS code is not automatically compatible with manual renewal, Pakistan gateways or the new acceptance criteria.

## Key unresolved architecture gates

Merchant/provider contract, transactional topology, verified legacy ownership, named operator bootstrap/recovery, configurable-grace effective dates, learner-continuity funding, client offline-data migration, legal content and later domain/SSO operations.
