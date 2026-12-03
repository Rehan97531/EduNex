# EduNex tenant foundation implementation

Date: 23 November 2026

## Delivered behavior

The existing LMS now has a My Academies navigation entry and authenticated academy overview, team, course-list and subscription-read views. These views read actual MongoDB records through the new API; accounts with no academy membership see an empty state. This increment does not create an academy or assign existing records.

The security foundation separates global identity from academy roles, verifies membership against server-loaded academy records, creates immutable request contexts and checks assigned-course permissions. Native repositories scope reads, counts, distinct values, inserts, updates, deletes, upserts, bulk operations, facets and approved tenant lookups. Global users, provider caches and personal libraries are intentionally outside the generic tenant repository.

Subscription policy helpers use the approved 14-calendar-day grace period. The grace start must be supplied explicitly by a future verified billing service. The code does not infer a billing event, seed plan prices or quotas, activate a subscription, or promote a legacy administrator.

## Files created

| File | Purpose |
|---|---|
| server/tenant-policy.js | Membership roles, capability ceilings, immutable verified contexts, assigned-course checks, enrollment checks and explicit platform-grant evaluation |
| server/tenant-context.js | Verified academy resolution and conflicting-selector rejection |
| server/tenant-repository.js | Native MongoDB scope enforcement, mutation validation and aggregation/bulk protections |
| server/academy-entitlements.js | Explicit 14-day policy calculation and configurable plan-limit evaluation |
| server/academy-models.js | Academy, membership, invitation, plan, subscription, subscription-event, tenant-audit and platform-grant schema definitions |
| server/academies.js | Authenticated read APIs with membership and purpose-based field projections |
| server/tenant-foundation.test.js | Database-free policy/repository/schema/resolver tests and isolated HTTP fixture tests |
| src/pages/academy/Academies.jsx | Membership list and academy overview/team/subscription views |
| docs/EDUNEX_TENANT_FOUNDATION_IMPLEMENTATION.md | This implementation and verification report |

## Existing files modified

- server/app.js: mount the new academy router after existing identity processing. Existing authentication, webhook order and legacy business handlers remain intact.
- src/routes/AppRoutes.jsx: lazy-loaded /academies and /academies/:academyId routes.
- src/layouts/WorkspaceLayout.jsx: My Academies link using the existing navigation system.
- server/flows.test.js: append a native-MongoDB isolation test; preserve every previous test.

## API endpoints added

All endpoints require sign-in. Per-academy endpoints require an active academy and matching active membership.

| Method and path | Access |
|---|---|
| GET /api/academies | Own active memberships; bounded registry projection |
| GET /api/academies/plans | Published plan DTOs; no default or sample plans |
| GET /api/academies/:academyId | Academy membership and own effective permission list |
| GET /api/academies/:academyId/members | team.read; member names and academy roles, no global email directory |
| GET /api/academies/:academyId/courses | courses.read; instructors/assistants see only assigned course IDs |
| GET /api/academies/:academyId/billing | billing.manage; own subscription and plan summary, no provider secrets |

A global admin role does not bypass academy membership in these endpoints. The selector header must agree with the route; conflicting body/query academy selectors are rejected. The endpoints contain no checkout, creation, subscription activation, privilege-grant or migration operation.

## Database impact

Schema definitions disable automatic collection and index creation. The application does not import them to run index changes at startup, and the existing connect/index initialization was not extended. Existing schema definitions, users, courses, enrollment IDs and production records were not migrated.

The user explicitly authorized temporary local edunex_test_* databases for regression execution. Tests created synthetic academy/member/course/asset/enrollment records only in the suite's disposable database and used its guarded cleanup. No live academy records, platform grants, plan prices or subscriptions were created.

No production backup or restore was performed. Those remain prerequisites to a later reviewed live migration.

## Tests and build

Final full-suite command, with TEST_MONGO_URL explicitly constrained to local MongoDB:

    node --test server/*.test.js

The command ran through a child process with a loopback-only test URI. The existing flow harness replaces the URI database name with a new random edunex_test_* name, seeds that database and drops it during cleanup.

Result: **55 tests passed, 0 failed, 0 skipped**.

The final suite includes the original 36 regressions, 18 new database-free foundation tests and one appended native-MongoDB academy integration test. Checks include legacy authentication, courses, demo and verified payment contracts, progress, certificates, AI provider request contracts and video discovery, plus new membership, foreign-ID, upsert collision, bulk-write, lookup/facet and HTTP access tests.

Provider requests in these regressions are fixtures/mocks. Passing tests do not establish real Stripe charges, OpenAI/Claude/Groq availability, or current YouTube provider quota.

Frontend build:

    npm.cmd run build

Result: passed; Vite built the new lazy-loaded academy page with the existing frontend. The existing large-chunk warning remains. Responsive styling reuses the current design system; no browser-based mobile/accessibility acceptance is claimed for this increment.

## Remaining implementation gates

This is an initial foundation, not completed SaaS conversion or production tenant isolation. Existing legacy course/payment/AI/report routes still use their original access paths. Do not enable writable independent academies or populate live tenant-owned resources until those paths have been converted and the complete security matrix has passed.

Still required:

1. Owner identifies the legacy academy name/slug, accountable existing owner account, and explicitly named platform operator. No automatic grant or ownership inference.
2. Review actual ownership/reference mappings, shared assets and anonymous cleared Tutor usage.
3. Create and verify an isolated backup restore; approve a concrete additive migration and rollback manifest before modifying existing data.
4. Convert the legacy route/service/collection matrix to the scoped boundary, including AI retrieval, background jobs, assets, analytics, notifications, public resource modes and personal associations.
5. Implement guarded academy onboarding, invitations, team mutations and owner transfer only after isolation coverage.
6. Approve pricing/quotas and implement verified SaaS billing separately from student orders and demo payments.
7. Add marketplace audience/listing and verified attribution, ledger/commission/earnings; proposed 15%/5% rates remain unapproved and are not applied.
8. Keep instructor payouts, production configuration, domains and rollout under their separate approval gates.

No default tenant assignment, new Super Admin grant, environment edit, package installation, payment-provider configuration or production deployment occurred.

## Rollback for this increment

The change is additive and does not require a database rollback for the existing LMS. A code rollback can remove the academy router mount, the two frontend route registrations and the navigation link, then rebuild the frontend. Preserve the added modules/tests for review or remove only this increment under normal code review; do not reset the pre-existing dirty working tree.

Do not use this code rollback as a substitute for a future live migration rollback. After tenant writes are eventually enabled, their reconciliation needs a separately tested procedure.
