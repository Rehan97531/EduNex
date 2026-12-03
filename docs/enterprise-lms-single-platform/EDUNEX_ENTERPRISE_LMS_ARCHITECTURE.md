# EduNex Enterprise AI-Powered LMS — Revised Architecture

Date: 24 November 2026 (Asia/Karachi). Status: documentation/proposal only. Single EduNex LMS; no SaaS conversion. Current source facts are distinguished from recommendations. No source, existing reports, configuration, accounts or database records changed; no tests, services or integrations run.

## Executive decision

Use the existing React/Vite, Express ESM and MongoDB/Mongoose modular monolith as one LMS platform. Improve resource authorization, roles, approvals and audit evidence. Do not add tenant resolution, academy onboarding, subscriptions, tenant billing, ownership transfer, customer isolation, subdomains or a SaaS control plane. Department, cohort or multi-organization requirements are not assumed. Do not create a dummy/default tenant to satisfy obsolete middleware.

The ten reports in this new directory replace the previous SaaS-oriented recommendations for future planning only. Historical files remain untouched as evidence. This proposal is not implementation authorization.

## Current source-verified architecture

| Area | Existing implementation | Preserve / minimum change proposal |
|---|---|---|
| Frontend | src/main.jsx, context/AppContext.jsx, routes/AppRoutes.jsx; React 19/Vite 8; PublicLayout/WorkspaceLayout and lazy pages | Keep routes/components/style system. Add capability-aware navigation and scoped panels, not twelve separate applications |
| Identity | server/auth.js:29-42 and58-119; native users/sessions/tokens, student-only registration, verified login, hashed tokens, scrypt passwords | Keep IDs/cookies/login/reset. Supplemental approved grants, not replacement of users.role with twelve global values |
| Roles | Runtime admin/instructor/student. Test-only foundation owner/manager/instructor/assistant/student and named-grant primitives | Preserve current roles. Reuse generic permission/expiry/issued-context concepts; do not activate tenant contexts or academy schemas |
| Course/content | courses.js and course-models.js; sections/lessons/quiz embedded; ownerId/instructorId; studio reads assigned, ordinary writes admin-only | Resource-based course assignments and approved academic review; original IDs/URLs/status semantics preserved until reviewed change |
| Learning | learning.js enrollment/source/progress/attempt/certificate records; Player/Quiz/LessonReading | Existing user-course access remains authoritative. Staff role or account grant never replaces paid/free enrollment |
| AI and video | tutor.js/tutor-context.js, ai-providers.js/openai-tutor.cjs; AI course drafts/provider selection; YouTube/cache/recommendations/media | Reuse adapters and authorized retrieval. Own chats/private course content stay private. Quotas remain provider constraints; no SaaS entitlements |
| Payments | billing.js/payment-config.js course orders, signature/amount/environment verification, refunds; separate demoPayments | Existing course payments only. No instructor subscriptions, new settlement routing or SaaS revenue calculations |
| Practice/assignments | practice.js server-backed practice/quiz and advisory AI feedback; instructor Assignments browser preview | Preserve both, label previews. Do not claim coding execution or enterprise grading backend that does not exist |
| Certificates/downloads | Nested enrollment certificates; learning/course-downloads; authorized file/ZIP/offline support | Keep code/snapshots/download access/byte ranges. Explicit resource sharing policy before broader staff roles |
| Notifications/audit | user inbox, global announcements, ordinary Mongo audit log | Preserve current data; add minimal approval-linked events and stronger integrity only after approval |

Evidence: package.json; app.js:50-75,90-95; auth.js; courses.js:230-294,357-429; course-models.js:54-104; learning.js:15-43; src/routes/AppRoutes.jsx:62-181. Data/schema deployment, physical collections and live provider availability were not inspected. Native Mongo operations are common; Mongoose middleware alone cannot enforce policy.

## Minimal target modules

Existing Identity + centralized LMS Permission Registry + resource/field policy adapters + Approval Service + scoped execution/audit + existing domain services/UI. Permissions evaluate current account, approved grant, action, course assignment, enrollment, subject ownership, consent/case and resource revision. “Single LMS” does not mean every staff member can read every student record.

New logical storage is limited to access grants if no suitable existing grant registry is deployed, approval request/execution evidence and optional guardian relationships when approved. Role bundles and permissions start as versioned code definitions. No tenantId on users/courses/enrollments; no organization collection or commercial subscription model.

## Governance decisions after cancellation of SaaS

| Prior policy/requirement | Revised applicability |
|---|---|
| D1/L3 reviewed legacy academy cohort | Academy mapping/ownership assignment is no longer required. Keep the underlying preserve-IDs/no-guessed-ownership safeguard. No mapping/backfill/tenant removal is performed |
| D2/A2 explicit named grants | Retain named, approved, least-privilege LMS administrative grants and no automatic admin-to-Super-Admin promotion; drop academy-membership dependency |
| D3/V3 lifecycle/audience/listing | Retain lifecycle versus access visibility distinction where justified. Marketplace listing is not needed; preserve current public catalog/approved previews. No automatic privacy changes |
| D4/P3 minimum personal-data access | Retain independent directory/progress/assessment/finance permissions; private Tutor/notes default private |
| D5/R3 category retention | Retain reviewed retention/deletion/backups, no invented durations or purge automation |
| D6/E4 + approved 14-calendar-day grace | Historical SaaS expiry policy is inapplicable to the new non-subscription platform. Do not transfer it to students, purchases, account suspension or a new LMS license. Keep historical approval unchanged; no 7-day replacement or enforcement |
| 1/3/6/12 month plans, manual SaaS renewal, academy quotas | Out of scope; do not implement. Existing AI rate limits remain operational controls, not commercial plans |
| Platform SaaS versus academy sales/settlements | SaaS revenue/merchant/customer architecture cancelled. Existing student course orders, real/test/demo separation and refund reconciliation remain |
| Technical Admin emergency governance | Named/limited/audited authority retained; detailed emergency policy still requires explicit Owner decisions. No broad override was approved |
| Independent Review Committee | Remains paused; not created, activated or made a required approver |

Cancellation of SaaS changes the design scope; it is not permission to delete existing dormant tenancy files, tagged records, tests or reports. Their existence/usage must be assessed separately before any future retirement.

## Role and dashboard recommendations

Evaluate all twelve roles, keeping Organization Admin visibly proposed as optional “LMS Operations Admin” (same candidate role slot) rather than a tenant owner. Owner may retain the name, adopt the alias or defer it. Prefer shared Admin panels for Super/Technical/Operations/Finance/Audit/Marketing/Support; reuse Studio for Instructor/Course Manager/TA; keep Student; optional Guardian view only after verified relationships. Platform Owner is a separately verified governance principal, not role thirteen or a selectable registration role.

## Reports and implementation gate

- [Revised role matrix](EDUNEX_REVISED_ROLE_PERMISSION_MATRIX.md)
- [Central RBAC/ABAC](EDUNEX_REVISED_RBAC_ABAC_ARCHITECTURE.md)
- [Approval governance](EDUNEX_REVISED_APPROVAL_GOVERNANCE.md)
- [Database impact](EDUNEX_REVISED_DATABASE_IMPACT.md)
- [Existing API impact](EDUNEX_REVISED_API_IMPACT.md)
- [Security assessment](EDUNEX_REVISED_SECURITY_ASSESSMENT.md)
- [Dashboard plan](EDUNEX_REVISED_DASHBOARD_PLAN.md)
- [Compatibility and rollback](EDUNEX_BACKWARD_COMPATIBILITY_PLAN.md)
- [Phase 0–7 roadmap](EDUNEX_ENTERPRISE_LMS_IMPLEMENTATION_ROADMAP.md)

Source-review findings include current LMS governance gaps and separate dormant-foundation defects. Do not claim that cancelled tenant activation risks are active single-LMS exploits. Production enterprise-role enablement requires specific remediation/testing; existing LMS authorization is not certified by a documentation audit. No tests or external API calls were run here.

Owner decisions: role bundles/Operations Admin naming; legacy admin coexistence; named Owner/bootstrap/successor/independent reviewers; academic publication and refund approval lanes; guardian consent and minimum fields; support case boundaries; retention/audit funding; emergency/step-up/recovery. Source implementation, grant issuance, DB/index work, isolated tests, deployment and external integration remain separate approvals.
