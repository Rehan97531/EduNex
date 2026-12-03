# EduNex — Existing Role Inventory

Date: 24 November 2026 (Asia/Karachi). Status: READ-ONLY SOURCE AUDIT AND PROPOSAL; no implementation or data operation authorized. Owner separately authorized this new documentation-only folder. Current behavior, proposals and unverified runtime assumptions are distinguished below.

## Verified current roles

| Identity/role | Database representation | Dashboard and frontend | Backend access and limitations | Preservation/security requirement |
|---|---|---|---|---|
| Legacy LMS Admin | Native `users.role: admin`; active status, verified login; no User Mongoose model | `/admin`, `/admin/*`; `src/pages/admin/{Reports,Admin,UsersAdmin,Payments,PlatformSettings,LearningProgress,CertificatesAdmin,CourseVideos,YouTubeSettings}.jsx`; shared WorkspaceLayout | `admin.use(role('admin'))`; legacy global course CRUD/status, users, orders/refunds, settings, audit, videos; AI Course Creator. It is not a platform SaaS grant | Keep existing legacy-domain workflows. Never automatically translate to Super Admin, Technical Admin, academy owner or platform-wide grant |
| Instructor | Native `users.role: instructor`; course assignment through `instructorId`, otherwise `ownerId` fallback | `/studio`, `/studio/courses`, `/studio/students`, `/studio/assignments`, `/studio/:courseId`, `/studio/ai-course`; InstructorOverview, Studio, Assignments, AICourseCreator | Assigned-course reads/rosters; normal manual builder remains admin-only; own new AI drafts editable and submit for review; assignments/grading UI is browser preview | Preserve instructorFor assignment and AI draft ownership. Adding enterprise roles must not broaden access to all courses or student records |
| Student | Native `users.role: student`; registration hardcodes this role | `/dashboard`, `/learning`, `/learn/:courseId/:lessonId?`, `/practice`, `/tutor/:courseId?`, `/orders` etc.; existing student components | Own profile, enrolled lessons/quizzes/downloads, own Tutor/history, practice, payments, certificates, saved/personal videos | Keep global account identity and all existing enrollment IDs, progress and purchases. A staff membership must not remove student capabilities in another context |
| Academy owner (foundation) | `tenantMemberships.role: owner`; `tenants.ownerUserId` must match user; schema exported, deployment unverified | No active owner SaaS dashboard. `/academies/*` currently redirects | Broad academy capabilities in foundation policy, not platform permissions. P1-B route integration is test-only | Preserve explicit academy ownership relationship; it is not the separate Platform Owner governance principal |
| Academy manager (foundation) | `tenantMemberships.role: manager`; active membership/revision/expiry | No dedicated production route | Default only academy.read; delegation ceiling excludes membership and billing read | Do not infer full organization authority from this name; explicit grants and owner review required |
| Academy instructor (foundation) | `tenantMemberships.role: instructor`, assignedCourseIds | Test integration into selected studio reads | Default assigned teaching reads including students/progress/assessments; optional bounded teaching delegations | Separate from global users.role. No membership means no academy authority |
| Academy assistant (foundation) | `tenantMemberships.role: assistant`, assignedCourseIds | No dedicated production workspace | Default academy/course/asset/video read; delegated roster/progress/assessment access within ceiling | Possible future Teaching Assistant alias; no automatic conversion or grading authority |
| Academy student (foundation) | `tenantMemberships.role: student`; enrollment independently governs learning | Global student views; staged learner integration | Default academy.read only; active matching enrollment required on scoped learning reads | Membership alone never proves purchased course access |

Evidence: `server/auth.js:28-42,58-83`; `server/admin.js:8,64-102`; `server/courses.js:230-294`; `server/tenancy/policy.js:13-49`; `server/tenancy/context.js:7-35`; `server/tenancy/models.js:12-52`; `src/routes/AppRoutes.jsx:58-181`; `src/utils/routes.js:1`.

## Not ordinary roles

- Anonymous visitor is an unauthenticated access state, not a database role.
- The string `stripe` in audit events denotes a system actor, not a human role or sign-in identity.
- `platformGrants` contains explicit capabilities and approval metadata; it has no twelve-role enum and does not automatically create a Super Admin. `resolvePlatformContext` verifies a trusted supplied grant; it is not a grant issuer or Approval Center.
- Platform Owner is a separate governance principal, not a selectable thirteenth role and not inferred from `users.role: admin` or `tenantMemberships.role: owner`.
- Labels in historical SaaS specifications describe future experiences, not active role assignments.

## Current controls and gaps

Session identity is loaded from active users for each request. Login checks verified status; `role()` itself checks current identity and a flat role string, not MFA, role scope or a general permission registry. Frontend Require and dashboardFor also depend on one global role string. Registration cannot choose a privileged role. Existing admin create/update APIs permit only student/instructor and protect existing admin targets from ordinary role updates. These are useful safeguards, but there is no multi-role enterprise grant lifecycle, guardian relationship, scoped support access, approval-bound role assignment or owner bootstrap workflow.

Foundation capability ceilings, immutable issued contexts, named platform grants and assigned-course restrictions are reusable. They must remain inactive outside their approved staging boundary until missing security controls are remediated. Instructors and assistants are currently the only roles that receive automatic assignmentRestricted behavior; future Course Manager/TA restrictions must become policy-driven rather than depend on those two exact names.

## Expansion without breaking current users

Keep the existing users.role value and authentication/session contract while introducing supplemental scope-specific bindings. An existing student can hold a staff membership without being globally rewritten to Instructor. Academy roles belong to verified memberships; platform roles are approved capability bundles on separately governed named grants. Legacy admin authority remains a distinct compatibility domain, never a fallback for new tenant data.

Proposed aliases require a reviewed mapping manifest: academy manager -> Organization Admin, assistant -> Teaching Assistant. The old stored role values remain valid during transition. Do not replace the membership enum or its unique tenantId/userId index before deciding whether multiple simultaneous academy roles use role bindings or versioned membership role bundles. No user or membership conversion was run.
