# EduNex — Existing System Audit and Twelve-Role Enterprise Proposal

Date: 24 November 2026 (Asia/Karachi).
Project inspected: C:\Users\ALAM PC\OneDrive\Documents\LMSs\my-lms.
Status: AUDIT / DOCUMENTATION ONLY. Owner explicitly permitted ten new reports in docs/enterprise-12-role-audit/. No existing document is replaced; no code, configuration, package, database, user, service or deployment change is authorized or performed.

## A. Executive Summary

EduNex is an existing modular React/Vite + Express/Mongoose LMS, not a project to rebuild. Three current global LMS roles coexist with isolated tenant-foundation primitives. The twelve-role system is not implemented. Existing users, course/lesson IDs, paid/free access, progress, certificates, payment history, Tutor and YouTube must remain intact.

Recommendation: incrementally extend the current permission/tenant modules, preserve legacy authority in its own domain, add approval-bound platform/academy grants and minimal field DTOs, then adapt existing dashboards. Do not change users.role to a twelve-value global enum or auto-promote current admins. Keep Platform Owner a separate governance principal and the Independent Review Committee paused.

The immediate gate is security design/remediation, not a new dashboard. High source-confirmed issues include ID canonicalization, permissive user projections, combined learner-data permissions and incomplete approval authority binding. Test-only primitives are not proof of safe production tenancy. No Critical exploit or production breach was demonstrated.

## B. Existing Project Architecture

Verified package configuration: ESM Node >=22.12; React 19.3.1, Vite 8.3.5, Express 5.3.0, Mongoose 9.12.2, React Router 7.18.6; Stripe/OpenAI SDK, Nodemailer, Helmet, Lucide and Recharts. Dependencies were read, not installed, audited remotely or changed.

Frontend entry: src/main.jsx -> AppContext/AppRoutes; shared PublicLayout and WorkspaceLayout; lazy role pages; useLoad/useAction and services/api.js. Require gates and dashboardFor depend on a single legacy role. Backend: server/app.js mounts native Express router modules under /api and /api/admin, raw signed Stripe webhook before JSON identity middleware, current security headers/origin guards, central error handling and background recommendation processing.

Database: native Mongo queries are pervasive; Course/Enrollment/Review Mongoose validation is explicitly invoked for writes. Courses embed sections/lessons/quizzes; enrollments embed attempts/completion/certificates. Tenancy exports schemas and trusted/scoped repository helpers but runtime installation is test-only. Physical DB contents/indexes/topology were not queried.

| Feature | Source-confirmed implementation | Important qualification |
|---|---|---|
| Authentication | auth.js identity, scrypt, hashed session/token, verify/reset/profile; Account.jsx | Registration is student-only; privileged MFA/approval role issuance absent |
| Course management | courses.js, course-models.js, instructor/Studio.jsx, admin/Admin.jsx | Normal create/write/status is admin-only; instructor assigned read access retained |
| AI Course Creator | ai-course-creator.js/content.js, AICourseCreator.jsx | Owned legacy drafts, explicit Groq/GPT selection, reference/video validation/review; no auto-publish; live provider availability not assured |
| Student learning | learning.js, Player/Quiz/LessonReading/YouTubeLesson | Active enrollment or approved public preview; progress/attempt/certificate IDs must persist |
| Payments | billing.js/payment-config.js, CourseCheckout/Orders | One-time configured Stripe course checkout with verification; no active SaaS subscription engine or instructor settlement service |
| Demo payment | demo-payments.js, DemoPayments.jsx | Non-production simulation; current source auto-completes local demo requests, not the previously proposed manual enterprise workflow |
| AI Tutor | tutor.js, tutor-context.js, ai-providers.js, openai-tutor.cjs | Authorized context, own conversation history, configurable adapters/fallback; quota/provider-dependent and privacy-sensitive |
| YouTube/video | youtube.js, course-videos.js, video-recommendations.js, video-library.js, playlists.js | Existing Data API/cache/actual channel IDs and public embeddings; public metadata and private assignments need distinct scope |
| Practice/assessments | practice.js, insights.js, shared/skills.js, Practice/Assessments/Insights | Server-persisted practice and quiz scores; written/coding feedback is advisory, not executed code proof |
| Downloads/certificates | course-downloads.js, download-zip.js, learning.js; courseDownloads/certificatePdf services | Authorized materials/offline cache, nested certificate source records; no YouTube stream copying |
| Notifications/reports | db.notify, learning notification routes, admin.js, Reports.jsx | User inbox/global announcements and legacy global reports; no approval-grade immutable audit store or full enterprise ticketing |
| Messaging/calendar/assignment grading | AppContext/workspace, Messages/Schedule/instructor Assignments | Explicit browser previews, not tenant-secure server workflows |

Operational inspection limits: npm run dev starts services and performs DB/index/demo sync; npm run local also seeds. npm test creates disposable databases. None was run in this audit. No .env values, credentials or live data were printed. No service restarted.

## C. Existing Dashboard Analysis

Student /dashboard and /learning reuse enrolled-course, practice, insights, notifications, Tutor and catalog APIs. Instructor /studio reuses assigned course/roster and owned AI draft APIs, with browser-only assignments. Legacy /admin exposes current course/user/media/payment/report/config/audit controls. Preserve all three layouts/routes/components; do not replace or relabel Admin as enterprise Super Admin.

[Detailed dashboard impact](EDUNEX_DASHBOARD_IMPACT_ASSESSMENT.md) identifies exact components/API dependencies and proposed role navigation. /saas-admin and /academies/* currently redirect to a legacy workspace rather than implement SaaS dashboards.

## D. Existing Roles and Permissions

Current native users.role values: admin, instructor, student. Foundation membership roles: owner, manager, instructor, assistant, student. Named platformGrants are capability records, not an active Super Admin role; no grant issuer/Approval Center is implemented. Anonymous visitors and Stripe audit actors are not human roles.

[Full role inventory](EDUNEX_EXISTING_ROLE_INVENTORY.md) covers representation/routes/access/limitations. Ordinary role() checks a flat current role, while handlers separately check assignment/ownership/enrollment. Foundation contexts add verified membership, ceilings, expiry/revision and assignment; do not widen global role checks to simulate enterprise security.

## E. Missing Capabilities

No active twelve-role registry/bindings or explicit Owner principal/bootstrap; no governed privileged-role issuance, MFA/step-up, approval-bound execution, immutable decision history, production-complete tenant isolation, course/shared-asset access policy, guardian consent model, scoped support workflow, independent finance DTOs or role dashboards. Existing subscription/provider proposals are documentation, not current SaaS billing. Some staged foundations exist and must be reused; do not describe them as entirely absent.

## F. Security Findings

[Threat assessment](EDUNEX_SECURITY_THREAT_ASSESSMENT.md) records severity, exact source, scope and required tests. High blockers: raw versus decoded route ID mismatch; exclusion-style user projection allowance; students.read returning progress/scores; test-only isolation/global legacy authority; approval metadata not backed by an authoritative approval registry. Medium findings cover write post-state, asset sharing, live/test/refund classification, connection lifecycle, mutable audit, browser preview privacy, demo approval conflict, transaction/cleanup evidence, published/private visibility and async AI reliability.

Positive controls: salted scrypt, token hashing, verified login, session revocation, cookie/origin/header protections, constrained role creation, enrollment/preview access, quiz redaction, verified Stripe order/environment matching, owner-scoped Tutor/AI drafts and immutable issued contexts. No unsupported assertion of authentication bypass or current production exploit is made.

## G. Database Impact

[Database assessment](EDUNEX_DATABASE_IMPACT_ASSESSMENT.md) provides per-entity fields, scope, indexes, impact, migration and rollback. Reuse users, courses, enrollments, orders, audit, tenantMemberships, tenants and platformGrants. Role/Permission/RolePermission may be versioned code registries rather than new collections. UserRole is a logical scope binding, not automatically a duplicate collection. ApprovalRequest/execution/outbox and relationship/resource grants need additive reviewed design. TenantSubscription remains separate from course orders.

IDs stay stable. Tenant fields are added only under a reviewed graph mapping, never by blanket account assignment. Existing personal learning/global identity and shared public video metadata do not become single-academy property. The existing membership unique tenantId/userId index constrains multi-role design; no index changes occur here.

## H. API Impact

[Complete API assessment](EDUNEX_API_IMPACT_ASSESSMENT.md): 137 unique explicit method/path pairs, 138 registration sites across twenty mounted runtime modules. Verify/reset loops and route constants expanded; two POST /api/studio/assets registrations consolidated. Test/example/SPA routes excluded. All current paths have purpose/current access/proposed permission/scope/approval/compatibility/source rows and module collection dependencies. These are static findings, not live API pass results. Historical 124-pair inventories predate the thirteen AI course endpoints.

Keep explicit public identity/catalog/certificate/YouTube DTO, personal, legacy, academy, platform and signed system-callback exceptions. Native aggregates/counts/lookups/upserts, direct fulfillment and background jobs require the same reviewed constraints as HTTP handlers.

## I. Proposed Twelve-Role Architecture

Target: Super Admin, Technical Admin, Organization Admin, Instructor, Student, Course Manager, Teaching Assistant, Support Agent, Finance Manager, Security Auditor, Marketing Manager, Parent/Guardian. [Permission matrix](EDUNEX_12_ROLE_PERMISSION_MATRIX.md) defines scopes and denials, not blanket role inheritance. Platform Owner is separate governance authority. Academy ownership remains a verified relationship, not Platform Owner access.

Keep legacy users.role and add scoped capabilities/bindings. One account may be a student in two academies and staff in another. Course Manager/TA assignment must become policy-driven, not tied only to current instructor/assistant names. Multiple roles cannot bypass separation of duties by simple union.

Naming decision: the target's Super Admin is not the existing Admin. Preserving legacy Admin while adding all target experiences means ten new named entry points, not blindly replacing one of three current dashboards to force “nine additional” pages.

## J. Approval Governance Design

[RBAC/ABAC architecture](EDUNEX_RBAC_ABAC_ARCHITECTURE.md): registry -> trusted context -> resource/field obligations -> authoritative approval -> scoped repository -> atomic execution/outbox/audit. Approvals bind actor/subject/action/tenant/resources, parameter digest, expected revisions, policy version, lane, expiry and one-use idempotency. No requester/privilege recipient self-approval; actual current approver authority must be verified.

Retain rejection reasons and append-only decisions/attempts. Expiry/revocation denies execution; replay or changed parameters requires a new decision. External payment operations use durable approved intent/provider idempotency/reconciliation, not a fictional distributed Mongo transaction. Technical Admin emergency policy is deferred: no standing override. The Independent Review Committee remains paused and is not instantiated or used as a new approval dependency.

Existing D1/L3, D2/A2, D3/V3, D4/P3, D5/R3 and D6/E4 remain approved policy. Preserve 14-calendar-day grace baseline, manual renewal and SaaS/course/demo separation. This audit neither implements subscription enforcement nor changes financial policy.

## K. Backward Compatibility Assessment

[Compatibility plan](EDUNEX_BACKWARD_COMPATIBILITY_PLAN.md): stable IDs/URLs/session contracts; no admin auto-promotion; separate legacy domain; enrollment and certificate invariants; minimum data; additive fields/versioned DTOs. Do not invoke enrollment conversion merely to map ownership: learning.js:28-33 can reset demo progress on conversion. Preserve current demo behavior pending an explicit transition decision. No incomplete P1-C copy/patch is used.

## L. Phase-by-Phase Implementation Plan

[New roadmap](EDUNEX_IMPLEMENTATION_ROADMAP.md): Phase0 audit; Phase1 registry/security remediation; Phase2 approval/audit; Phase3 tenant/role route integration; Phase4 dashboard adaptation; Phase5 User Management/Approval Center; Phase6 native/HTTP/security/regression qualification; Phase7 isolated staging/release preparation. Each has objectives/files/dependencies/complexity/risks/tests/rollback/acceptance. No implementation approval is inferred from this document.

## M. Exact Files Expected to Change (future proposal only)

Authorization foundation: server/tenancy/policy.js, platform-policy.js, context.js, route-context.js, read-services.js, own-reads.js, repository.js, mongo-adapters.js, references.js, legacy-boundary.js and models.js. Identity/application seams: server/auth.js, app.js, db.js, course-models.js. Runtime domains: server/admin.js, courses.js, learning.js, billing.js, demo-payments.js, tutor.js, tutor-context.js, practice.js, insights.js, discovery.js, skill-activity.js, course-videos.js, course-downloads.js, video-recommendations.js, video-library.js, playlists.js, additional-learning.js, video-tutor.js, youtube.js, ai-course-creator.js. Reuse ai-providers.js/openai-tutor.cjs without replacing providers; modify only if approved tenant/cost context requires it.

Frontend integration: src/routes/AppRoutes.jsx, layouts/WorkspaceLayout.jsx, context/AppContext.jsx, utils/routes.js; admin/UsersAdmin.jsx, Reports.jsx, Payments.jsx, PlatformSettings.jsx, LearningProgress.jsx, CertificatesAdmin.jsx, Admin.jsx, CourseVideos.jsx, YouTubeSettings.jsx; instructor/Studio.jsx, InstructorOverview.jsx, Assignments.jsx, AICourseCreator.jsx; student/Overview.jsx, Player.jsx, Tutor.jsx, Profile.jsx, Orders.jsx, Certificates.jsx, Assessments.jsx, Practice.jsx, OfflineLearning.jsx, Messages.jsx, Schedule.jsx. Role-specific pages/modules and tests proposed by name in the roadmap do not exist yet. Existing API/services/offline storage are changed only under the affected approved slice, not as an indiscriminate rewrite. No dependency change is presently justified.

## N. Risks and Dependencies

Actual ownership, deployed DB/indexes/topology, operator identities/MFA, backup restores, guardian evidence, policy retention, support exceptions, financial reporting classes, approval reviewers and emergency recovery are unresolved. P1-B transaction evidence remains skipped; stopped P1-C private work is not a tested production patch. Large existing dirty Git changes require preservation. Provider keys being configured does not imply available quota: preceding implementation history records live OpenAI 429. No live availability was checked here.

## O. Testing and Rollback Strategy

No automated test/build/start/database/provider command was run in this audit. Existing eight test files were inspected statically. Earlier implementation evidence records 107 pass/1 skip; historical results are not a current security certification. Future isolated standalone/replica tests require separate approval, exact edunex_test_* ownership markers, no inherited live DB, actual HTTP/native queries, all twelve-role allow/deny cases, encoded IDs/projection/ABAC/approval races, learning/payment/Tutor/video regressions and responsive browser checks. Mocked/skipped/blocked/live evidence must be separate.

Future rollback is task-specific/hash-checked; preserve later user edits and all audit/financial history. Disable new grants/writes before data recovery; reconcile intervening writes. No destructive Git, collection drops, historical event replay or blanket tenant reset. Production restore/restart/rollout is separately authorized.

## P. Owner Decisions Required and Stop Gate

1. Approve role bundles/scope/ceilings and resolve legacy Admin versus Super Admin coexistence; no automatic promotion.
2. Identify Platform Owner governance principal, named operators, bootstrap/successor and independent approvers; do not infer from email/account role.
3. Approve academic publication/self-approval transition and sensitive finance/security/export thresholds without inventing amounts.
4. Confirm legacy academy/course/asset manifest and actual authoritative source/backup; no guessed tenant owner or live migration.
5. Decide multi-role membership storage and legacy owner/manager/assistant aliases before enum/index changes.
6. Define guardian relationship/consent/revocation/minimum fields and privacy evidence, support-case purpose/access and student personal-data boundaries.
7. Approve retention categories, responsible operators, audit archive/recovery and deletion/backup handling; no invented blanket duration.
8. Resolve exact emergency/step-up/recovery policy. Committee stays paused; no blanket Technical Admin authority.
9. Confirm independent platform SaaS versus academy course finance, live/test/demo/unknown/refund DTOs and current automatic demo versus future manual approval transition.
10. Approve a fresh bounded remediation implementation and exact disposable test/replica/failpoint scope. Do not copy P1-C incomplete work.
11. Separately authorize any data/index migration, account/grant issuance, provider/financial configuration, production service restart/deployment or cleanup.

Verdict: suitable for Owner/security design review; NOT approved or ready for production twelve-role activation. Stop after documentation verification and wait for separate explicit Owner implementation authorization.

## Documentation inventory and evidence limitations

Equivalent existing documents found and preserved: EDUNEX_CURRENT_SYSTEM_AUDIT.md, equivalent role sections in EDUNEX_PHASE_1_SECURITY_DESIGN.md, EDUNEX_SAAS_ARCHITECTURE.md, EDUNEX_FUNCTIONALITY_PRESERVATION_PLAN.md, EDUNEX_PHASE_1_APPROVAL_DECISIONS.md, EDUNEX_PHASE_1_FOUNDATION_IMPLEMENTATION.md, EDUNEX_PHASE_1_P1B_IMPLEMENTATION.md, EDUNEX_PHASE_1_RUNTIME_INTEGRATION_PLAN.md, EDUNEX_TENANT_FOUNDATION_IMPLEMENTATION.md, EDUNEX_IMPLEMENTATION_ROADMAP.md, EDUNEX_SAAS_REMOVAL.md, EDUNEX_AI_COURSE_CREATOR.md and saas-phase-0/saas-phase-0-5 design/policy documents. The exact existing root-level role-inventory filename was not present; equivalent material existed. Historical documentation may contain obsolete implementation/readiness statements; actual current source wins for behavior while explicit approved policies remain governance evidence.

Inspected package/router/auth/current dashboard source, all runtime route registration modules, native/Mongoose models and tenancy policy/context/repository/adapters/boundary/read services; payment/learning/Tutor/media/download/practice handlers and relevant helpers; browser workspace storage and existing test/harness source; prior policy/audit/implementation documentation. This is a static code review plus complete registration inventory, not a claim of line-by-line formal verification of every source function or a physical database audit. No route path constant was left unresolved; deployed middleware/proxy behavior, actual records/ownership and external integrations remain unverified.
