# Phase 1 — Isolated Tenant Foundation Implementation

Date: 24 November 2026. Status: **approved first bounded slice implemented and synthetically tested; runtime tenant rollout and later phases NOT implemented.**

## Authorization and preservation

Owner approved starting implementation after reviewing the final plan. This authorizes the first bounded Phase 1 package: pure tenant/membership/grant definitions, verified contexts, permission checks, native repository guards and synthetic tests. It does not authorize real-data mapping, migrations, named live account grants, payment changes, academy onboarding, production deployment or later phases.

Existing application source/startup/auth/routes and schemas were not edited. New modules are deliberately NOT imported by server/app.js, server/db.js or the frontend. No database was connected, no collection/index created, no account/enrollment changed, no gateway called and no dependency/environment configuration changed. Existing dirty Git changes were preserved.

**No visible SaaS dashboard is delivered by this slice.** Current SaaS redirect behavior remains unchanged; public site and business console belong to later approved phases. The existing LMS is not yet tenant-isolated simply because these primitives exist.

## Files and responsibilities

| New file | Implementation |
|---|---|
| server/tenancy/policy.js | Safe IDs/errors, verified active-user contract, academy capability defaults/ceilings, role/delegation validation and time/revision checks |
| server/tenancy/models.js | Exported tenant, membership and named platform-grant schemas; declared uniqueness/index proposals; strict unknown-field rejection; no model registration/connection/autoCreate/autoIndex |
| server/tenancy/context.js | Trusted-loader resolution, active matching academy/membership and canonical owner association, assignment scope, immutable context/arrays and WeakSet provenance; clones/forgeries denied |
| server/tenancy/platform-policy.js | Separate explicitly approved named-grant context; user binding, approval metadata, no self-approved grant, validity window/revocation/revision/capability checks; no issuer/bootstrap |
| server/tenancy/references.js | Tenant-record assertion; course-read permission, canonical academy/course/assigned-course and nested lesson validation |
| server/tenancy/repository.js | Narrow native-collection adapter, mandatory tenant predicates, assigned-course predicates, immutable ownership, bounded pagination, parent reference validation, session forwarding and restricted mutation methods |
| server/tenant-foundation.test.js | 17 synthetic security/model/import/HTTP tests, no seed/app/db imports or real database |

Existing plan/architecture/database/testing/review-index documentation is updated with an implementation-status addendum. Historical approvals remain historical; no earlier safeguard is silently removed.

## Public module contracts — internal only

- resolveTenantContext({user, tenantId, loadTenant, loadMembership, clock?}) creates authority from a trusted authenticated user and trusted server loaders. Loader return IDs/status must match the requested relation.
- requireTenantContext / requirePermission / requireAssignedCourse reject absent, copied or forged contexts and insufficient capability/assignment.
- resolvePlatformContext({user, grantId, loadGrant, clock?}) verifies one existing named grant from a governed registry. requirePlatformPermission is distinct from academy authority.
- createTenantRepository({context, resource, collections, session?}) returns find, findOne, count, insert, update and remove primitives. Native adapters are trusted server dependencies, never request input.
- requireCourseReference validates academy/course plus optional embedded lesson before private reference access.
- Schemas are definitions only: compile on an explicitly chosen approved connection later. IDs stay strings compatible with existing records.

No new HTTP API endpoints were mounted. The synthetic HTTP server exists only inside the test process with fixed fixture identities; its x-fixture-user header must NEVER be used as production authentication.

## Deliberately constrained repository surface

Allowed resource adapters: courses, assets, courseVideoAssignments, enrollments, orders and practiceAttempts. Personal/global collections (including users, sessions, private Tutor history and settings) are denied. Financial/enrollment/attempt mutations are not exposed by this generic repository.

Filters support only scalar _id, courseId and status equality. Ownership selectors, arbitrary operators, dotted keys and caller-supplied tenant predicates are rejected. All collection queries include canonical tenantId; instructor/assistant queries additionally intersect assigned course IDs. Child collection queries require an explicit courseId validated within context, preventing unrestricted scans or foreign-parent references.

Generic writes have narrow allowed fields; _id/tenantId/courseId/userId/ownerId/instructorId rebinding, operator/dotted/prototype payloads and upsert options are denied. New courses must start draft; lifecycle changes need courses.publish separately from courses.update. Child writes and returned child records validate course/lesson references. Payload snapshots prevent caller mutation during an await.

Aggregation and bulkWrite explicitly fail closed. Replace/upsert/unbounded export interfaces do not exist. Later reviews must add scoped implementations rather than bypass these guards. These are security primitives, not a complete existing Course domain service: full domain schema validation, deletion/learner-continuity constraints, quote/payment validation and safe DTO projections remain mandatory in later adapters.

## Permission and governance limits

Global legacy admin does not bypass tenant membership or platform grants. Academy owner has academy capabilities only. Manager delegation is explicit; instructor/assistant access is assigned-course limited. Student membership does not authorize staff repositories or private course-reference retrieval; later student services must use verified enrollment-aware access.

Platform grants require named user binding, approvalId/approvedBy/approvedAt, no self-approval, validity bounds, active status and valid capability list. These fields come from a trusted governed grant source. This slice does not verify a live approval registry, create/revoke operators, implement MFA/recovery, enable emergency authority or add administrative audit-writing APIs. Those governance workflows remain deferred; fabricated browser grant data must never be supplied as a trusted loader result.

Contexts are per-request snapshots. Resolve fresh on each request/job; do not cache or reuse across membership/grant revocation or subscription changes. Tests prove subsequent resolution rejects revocation. Mid-request global revocation and business expiry/service entitlements are not claimed implemented. Future writes need the reviewed transaction/revision/authorization lifecycle and durable audit/outbox services.

## Tests actually executed

Command:

    node --test server/tenant-foundation.test.js server/video-query.test.js server/tutor-sdk.test.js

Final run: **23 tests passed, 0 failed, 0 cancelled, 0 skipped**. Breakdown: 17 new foundation tests; 1 existing video-query test; 5 existing Tutor SDK/provider contract tests using injected fake transports. The expected safe provider-error log is an intentional mocked error-path test, not a live provider request.

Verified in synthetic fixtures:
- A/B tenant list/count/read/update/delete isolation; unmapped legacy records excluded.
- Course-dependent asset/order/student/attempt/video queries validate the canonical parent.
- Assignment and role ceilings, no student/classmate browse or global-admin/platform bypass.
- Immutable contexts, copied/forged context rejection, revoked/expired/mismatched membership/grants and stale owner associations.
- Foreign lessons, foreign tenants, missing ownership, NoSQL/prototype/ownership injection, unsupported bulk/aggregation/upsert.
- Draft-only course creation, separate publication capability, read-only finance adapters.
- Session forwarding, bounded pagination, patch mutation while awaiting, safe import and schema validation.
- Synthetic loopback HTTP: A cannot access B, student/ordinary LMS admin denied staff/platform APIs; only explicit fixture platform grant passes.
- Fresh-process imports with connection/model/index methods trapped; no model registry or database activity.

Not executed/NOT claimed:
- Real MongoDB native integration or transaction/index enforcement; adapters were in-memory.
- Existing flows.test.js full LMS DB-backed regression (it seeds a random test database).
- Current production/legacy route tenant security, live user/session workflows, migration/restore checks.
- Frontend build or browser/UI/accessibility verification (no frontend changed).
- External OpenAI/Claude/Groq/YouTube/Stripe calls, subscription/demo payment workflows or production verification.

No synthetic result is presented as proof that existing live APIs are protected by the new modules.

## Outstanding route and data gates

The earlier source inventory remains the coverage checklist. Before connecting any writable independent academy, review ALL legacy catalog/editor/player/Tutor/video jobs/files/downloads/reports/payment paths; add guarded HTTP adapters and tests against actual native MongoDB queries. Never add a legacy no-tenant wildcard or fall back to global repositories on authorization failure.

Resolve authoritative database/consistent backup/isolated restore, reviewed legacy academy identity/course manifest/shared assets, operator approvals, demo prices/currency/quotas, reviewer/cancellation policy and transaction topology. No mapping or privilege bootstrap occurred here.

Payment status changes, manual terms/14-day grace engine, cancelled requests, notifications/outbox, live domains/SSL, merchant routing and SaaS UI remain later phase work. The demo-first requirement and separate real/demo SaaS/course books remain unchanged.

## Rollback and next review

As no existing application imports the new modules and no DB writes occurred, this slice has no live-data rollback. If rejected, prepare a reviewed inverse patch removing only this slice's new files/documentation additions; never reset/clean the dirty working tree or restore an old database.

Next: Owner reviews this first-slice result and separately authorizes the next bounded Phase 1 integration work (trusted DB adapters, guarded route boundary and real isolated Mongo tests), resolving relevant gates first. Phase 2 public SaaS UI and Phase 4 business dashboard are not authorized by completion of this package.

## Final file verification

Compared SHA-256 hashes against 175 pre-existing files: only six existing documentation files changed, with no missing files and no pre-existing application/configuration/environment/dependency/test changes. Added seven source/test files plus this implementation report. Links in changed/new documentation resolve. Existing Git work was not reset, cleaned, staged or overwritten.

Existing documentation updated:

- docs/saas-phase-0/Approval-Record.md — records the bounded authorization and retained gates.
- docs/saas-phase-0/Architecture.md — distinguishes internal primitives from runtime rollout.
- docs/saas-phase-0/Database-Design-Proposal.md — definition-only schemas; no collection/index changes.
- docs/saas-phase-0/Implementation-Roadmap.md — current first-slice status and next review.
- docs/saas-phase-0/README.md — review entry links to actual implementation evidence.
- docs/saas-phase-0/Testing-Plan.md — actual executed checks versus pending integration tests.
