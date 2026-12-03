# EduNex Enterprise LMS — Revised Implementation Roadmap

Date: 24 November 2026 (Asia/Karachi). Single LMS, no SaaS conversion. This is a proposal, not implementation permission. Each future phase needs a bounded reviewed scope. Complexity estimates are relative, not promised delivery dates.

## Phase 0 — Architecture/security audit (this documentation)

Objective: verify current code, preserve existing reports, re-scope governance/roles/data/API/security and identify pending Owner decisions.
Files: ten new reports only under docs/enterprise-lms-single-platform/; their exact names are listed by the architecture report links.
Dependencies/complexity: current source and historical policy records; Medium.
Checks: static endpoint extraction/comparison, cross-links, original-file hashes; no app import/start/build/test/database/provider commands.
Acceptance: all current API paths covered; no new tenant/subscription recommendations; old approvals reconciled; source/prior-report hashes unchanged; no data operations.
Rollback: no application rollback needed; any later report archival/removal is a separate file action.

## Phase 1 — RBAC and centralized LMS permission registry

Objective: approved role bundles/ceilings and ABAC obligations for one platform, strict DTOs and compatibility decisions.
Existing files expected: server/auth.js (integration seam), server/app.js (authorization ordering when approved); src/context/AppContext.jsx optional capability DTO consumption. Existing tenancy/policy.js and platform-policy.js are reuse references, not activation dependencies.
Proposed new files: server/authorization/registry.js, context.js, authorize.js, projections.js, models.js; server/lms-authorization.test.js. Keep a single authority implementation; extract safe generic helpers only after reviewing callers rather than duplicate competing policy engines.
Dependencies: role names/ceilings, legacy admin transition and Owner bootstrap policy; High complexity.
Risks: automatic promotion, blind grant union, field disclosure, stale authority and login incompatibility.
Tests: pure role matrix/ABAC decisions, public/self/assigned/institution/system categories, strict inclusion projections, canonical IDs, expired/revoked grants and unknown permission denial. Actual Mongo/HTTP only in separately approved disposable environments.
Acceptance: no tenant context or dummy organization; no unsupported role supplied by browser; directory/progress/assessment distinct; existing role/session behavior tested; no new real grants issued.
Rollback: disable new evaluator paths before issuance; hash-reviewed task diff reversal, no role/data reset.

## Phase 2 — Approval workflows and audit governance

Objective: independent decisions, rejection/history/expiry/revoke, exact approval-bound execution, audit durability and privileged step-up design.
Existing files: server/db.js audit seam; server/admin.js role/access/config seams; server/courses.js publication seam; server/billing.js refund intent seam; server/auth.js privileged verification seam.
Proposed new files: server/governance/approvals.js, execution.js, audit.js, models.js; server/lms-approval.test.js. Reuse existing audit instead of proliferating history collections; optional outbox only if necessary for durable delivery.
Dependencies: named Owner/independent lanes, scope/expiry/threshold/recovery/retention policy; High complexity.
Risks: self-approval, payload/version tampering, replay, lost audit, external refund accepted before crash.
Tests: request/decision lifecycle, actor/subject separation, stale/expired/revoked request, one-use concurrent execution and idempotency. Real disposable replica-set commit/abort/retry/failure and reconciliation require separate approval; no existing Mongo service.
Acceptance: actual approval/approver authority validated, not strings; current permission AND exact unused decision; no committee activation or blanket Technical Admin override. External gateway operation not falsely treated as a Mongo transaction.
Rollback: stop new decisions/execution, preserve intents/audit/history and reconcile; no event replay or destructive data reversal.

## Phase 3 — Integrate additional roles into existing LMS APIs

Objective: resource-based, field-aware authorization through current route/helpers/jobs, no tenant integration.
Existing files expected: server/admin.js, courses.js, learning.js, billing.js, demo-payments.js, tutor.js, tutor-context.js, practice.js, insights.js, discovery.js, skill-activity.js, course-videos.js, course-downloads.js, video-recommendations.js, video-library.js, playlists.js, additional-learning.js, video-tutor.js, youtube.js, ai-course-creator.js; app.js ordering and course-models.js only where an approved minimal schema change is needed. Existing ai-providers.js/openai-tutor.cjs retained, changed only if the approved resource/usage context requires it.
Dependencies: phases1-2, approved assignment/asset/publication/finance rules; Very High complexity, split into small route-family changes.
Risks: adding new role names to admin checks grants excessive power; native lookup/count/upsert and direct helpers can bypass a middleware-only policy; incorrect assignment/asset references.
Tests: all 137 current explicit API pairs; Instructor A/Course A versus B/B and learners 1/2 with distinct/both enrollments; no foreign record by URL/body/query/encoded selectors; minimum projections; helper/job revocation; verified callback/refund/access consistency. Not academy/tenant fixtures for new product behavior.
Acceptance: resource denials at backend; supported public previews/catalog and own history preserved; exact IDs/progress/paid access/certificates unchanged. No grants seeded to current users; dormant tenancy remains inactive.
Rollback: gate new role paths; restore only task diff with later edits preserved; keep original learner access and stricter required denies. No ownership migration.

## Phase 4 — Dashboard/navigation upgrades

Objective: shared role-aware panels on existing Admin/Studio/Student layouts, not twelve cloned dashboards.
Existing files: src/routes/AppRoutes.jsx, layouts/WorkspaceLayout.jsx, utils/routes.js, context/AppContext.jsx, services/api.js; pages/admin/Reports.jsx, UsersAdmin.jsx, Payments.jsx, Admin.jsx, PlatformSettings.jsx, LearningProgress.jsx; pages/instructor/InstructorOverview.jsx, Studio.jsx, Assignments.jsx, AICourseCreator.jsx; pages/student/Overview.jsx and Profile.jsx for approved navigation only; existing Dialog/common/style components.
Proposed optional components: src/pages/admin/Operations.jsx and Support.jsx only once corresponding authorized workflows exist; src/pages/student/Guardian.jsx only after relationship/consent approval. Finance/audit/content reuse existing panels rather than automatic duplicate pages.
Dependencies: approved backend DTOs/actions, Operations Admin naming/need, scope and student-data policy; Medium–High complexity.
Risks: hidden-button-only security, cached private data after revocation, fake aggregate metrics and browser previews mistaken for backend functions.
Tests: direct routes/API denial, mixed staff/student access, shared navigation, keyboard/mobile/loading/empty/stale errors, approval confirmation matching exact server payload.
Acceptance: no SaaS landing/onboarding/billing/tenant selector; old URLs/player unchanged; every visible action functional and authorized. Pending functionality remains hidden, not decorative.
Rollback: gate only new panels/navigation; preserve preferences/old pages/backend denies and records.

## Phase 5 — User management and Approval Center

Objective: controlled role requests, approver queues, reasons/history/expiry/revoke, minimum identity lookup and approved guardian/support relationship process.
Existing files: server/admin.js, auth.js; authorization/governance modules above; src/pages/admin/UsersAdmin.jsx, routes/AppRoutes.jsx, layouts/WorkspaceLayout.jsx.
Proposed UI files: src/pages/admin/AccessManagement.jsx and ApprovalCenter.jsx; guardian server relationship model/routes only if separately accepted. New route names must be reviewed and not represented as current APIs.
Dependencies: phases1-4, named Owner/reviewers/step-up and data-purpose rules; High complexity.
Risks: self-grant, administrative account changes remove learner access, caller-supplied approvedBy, unsupported guardian inference, approving own support case.
Tests: exact role ceilings/denies, grant and approval revoke/expiry/concurrency, no mass assignment, same global identity with supplemental roles, guardian consent revoke and purpose-limited export.
Acceptance: no auto admin-to-Super-Admin promotion or normal Owner role; no private learning by title alone; all privileged executions have verifiable approval/audit evidence.
Rollback: stop new issuance, revoke only approved new grants with evidence; preserve users/login/enrollments/history and pending reconciliations.

## Phase 6 — Security and regression testing

Objective: resolve applicable High risks and justify relevant Medium deferrals with actual evidence.
Files: server/flows.test.js, tutor-sdk.test.js, video-query.test.js, course-price.test.js, ai-course.test.js; existing tenant-foundation.test.js, tenant-mongo.test.js, tenant-routes.test.js remain preserved historical regression sources; test-support/isolated-mongo.js; proposed lms-authorization.test.js and lms-approval.test.js plus approved browser checks.
Dependencies: reviewed code packages and explicit disposable DB/replica/failpoint authorization; High complexity.
Tests: all active route/helper paths, malicious IDs/projections/NoSQL, self/assigned roles, independent data permissions, grants/approvals/replay/races/audit, auth, course creation/review, quizzes/progress/certificates, payments/refunds/demo, AI/Tutor/YouTube/files, UI/accessibility and synthetic query/load evidence. Keep old assertions; report mocked/skipped/blocked/live separately.
Acceptance: no unresolved applicable High production blockers; actual transaction evidence; exact results, no invented passes; no current LMS DB/provider charges/emails unless separately authorized.
Rollback: close only owned disposable processes, drop only exact marker-proven test DBs; retain uncertain artifacts and failures. No production cleanup.

## Phase 7 — Staging validation and release preparation

Objective: reviewed release candidate, role pilot, backup/restore and rollback rehearsal, operational monitoring/response.
Files: new release/runbooks in the approved documentation location; server/app.js lifecycle/health only if approved. Proposed migration/index scripts only for minimal grants/approvals/approved resource fields after explicit DB authorization; never tenant backfill or automatic role seeder.
Dependencies: phases1-6, named operators/Owner approvals, verified storage/topology/backup and policy choices; High complexity.
Risks: wrong DB destination, index conflicts, stale roles during rollback, overwritten newer finance/learning history and unfunded providers.
Tests: isolated restored/synthetic staging, ID/link/currency invariants, role pilot/direct HTTP, fail/recovery/audit archival, rollout reversal under intervening synthetic writes. External provider/payment sandbox only with explicit authorization.
Acceptance: source hashes and complete evidence, all applicable decisions reviewed, old LMS regression passes and rollback rehearsed. Separate release approval before any production restart/deploy/config/grant/data action.
Rollback: halt new privileged execution, preserve learning and audit/payment evidence, reconcile pending external effects and restore only proven changes with operator approval.

## Explicit exclusions and stop

No SaaS customers, tenant onboarding/ownership transfer/isolation, subscription plans/renewal/grace enforcement or billing. No removal of existing dormant code/data. No current user grant or schema migration, tests, package changes, integration activation or deployment in this task. Stop after documentation verification; await explicit Owner approval for the next bounded implementation package.
