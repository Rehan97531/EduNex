# EduNex — Shared Enterprise LMS Dashboard Plan

Date: 24 November 2026 (Asia/Karachi). Single-LMS documentation/proposal only. No source changes, services, tests, accounts, integrations or data operations.

## Preserve three existing experiences

| Workspace | Existing routes/components | Existing APIs and functionality | Minimum upgrade |
|---|---|---|---|
| Admin | /admin; /admin/users, students, instructors, courses*, curriculum, course-videos, youtube, youtube-api, ai, orders, demo-payments, certificates, reports, learning-progress, audit, settings. src/pages/admin/{Reports,Admin,UsersAdmin,Payments,PlatformSettings,LearningProgress,CertificatesAdmin,CourseVideos,YouTubeSettings}.jsx | /api/admin/*, /api/studio and studio/media APIs; course/user/configuration/review/refund/report/audit controls | Same workspace with permission-based panels; separate learner/finance/security fields and sensitive approval workflows. No SaaS business dashboard |
| Instructor | /studio, /studio/courses, /studio/students, /studio/assignments, /studio/:courseId, /studio/ai-course/:courseId?; InstructorOverview, Studio, Assignments, AICourseCreator | /api/studio, /api/studio/:courseId/roster and AI course routes; assigned course reads, owned AI draft workflow; browser assignment preview | Reuse Studio for Course Manager/TA with exact assigned permissions; keep admin review. No academy switcher/onboarding/billing |
| Student | /dashboard, /learning, /learn/:courseId/:lessonId?, /practice, /assessments, /student/certificates, /tutor/:courseId?, /orders, /offline-learning and personal videos | /api/me/learning, insights/practice/AI-activity, course learning/Tutor/payment/download APIs | Preserve learning/player/routes/progress/purchases; add no artificial organization context or staff role requirement |

Evidence: AppRoutes.jsx:62-181; WorkspaceLayout.jsx; instructor/InstructorOverview.jsx:9-34 and Assignments.jsx:22; student/Overview.jsx:33-38; admin/Reports.jsx. /saas-admin and /academies/* are compatibility redirects, not features to activate. Removing them is not necessary or authorized here.

## Shared navigation, not twelve cloned dashboards

| Candidate role | Reuse | Proposed authorized panels | Denied by default |
|---|---|---|---|
| Super Admin | Existing Admin layout | LMS overview, governed user access, Approval Center, approved configuration | Standing private Tutor/secret access; self-grants/self-approval |
| Technical Admin | Admin layout, operations section | Redacted health/jobs/incidents and approved runbooks | Finance, user privilege edits, arbitrary student export or uncontrolled emergency actions |
| Organization Admin (optional Operations Admin alias) | Admin operations panels | Course/student operational oversight within delegated capabilities | Organization/tenant management, platform governance, unrestricted finance/private chats |
| Instructor | Existing Studio | Assigned courses/rosters, owned AI drafts, permitted assessment work | Unassigned private course/student/finance records |
| Student | Existing Student dashboard | Own enrolled learning, practice, Tutor, payments/certificates | Any staff/other learner access |
| Course Manager | Studio/content panels | Assigned course authoring/media, review queue if independently authorized | Global users, financial/security settings, approval of own publication |
| Teaching Assistant | Studio/teaching panels | Assigned minimum roster and delegated progress/assessment/feedback | Publishing, finance or all scores merely by role name |
| Support Agent | Admin support panel | Assigned purpose/time/resource-limited cases and minimum lookups | Passwords/private chats/refund or role execution without separate approval |
| Finance Manager | Existing Payments/Reports shell | Live/test/demo/unknown course payments, receipts/refunds/reconciliation per currency | SaaS revenue/settlements, private learning data, changing own grant |
| Security Auditor | Existing Audit/Reports shell | Read-only redacted evidence and approved exports | Audit edits, permission grants, financial execution |
| Marketing Manager | Catalog/branding panels | Approved public listing copy and aggregate engagement | Publishing curriculum through listing edits, private student contact exports, grades |
| Parent/Guardian | Optional small student-style view | Verified linked child and consent-selected progress/certificates | Private Tutor/notes, unrelated children/courses or account role inferred from payer |

No separate Owner dashboard is required for a normal assignable role: Owner governance can use an explicitly authenticated approval surface under the approved principal model. Exact routes for new panels, e.g. /admin/approvals or /admin/access, are proposals only. Reuse existing tables/forms/dialogs and layouts. No new role UI is activated merely by writing navigation configuration.

## Required UX behavior

Server capability DTOs drive navigation and button availability; backend policy remains authoritative. Direct URL/API requests must deny even if menus are hidden. Different roles can share the same route while seeing only authorized fields/actions. Preserve existing loading/empty/error states, keyboard/mobile support, confirmation dialogs and current branding.

Approval panels show exact target/payload/version, independent reviewer, reason, expiry and execution status; no ambiguous Approve button that performs unreviewed extra work. Current user should understand when they are requesting versus executing. No fake counts, decorative controls or unimplemented claims.

When a grant/assignment/case is revoked, re-fetch/clear inappropriate private UI state without erasing database history. Shared browser previews remain labelled: messages/calendar/assignments/grading are device-local, not a production Support/TA backend. New server support/guardian features require separate approved scope before exposing such menus. Organization Admin can be deferred or renamed only after Owner acceptance; no organization model is introduced.
