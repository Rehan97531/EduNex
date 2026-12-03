# EduNex — Dashboard Impact Assessment

Date: 24 November 2026 (Asia/Karachi). READ-ONLY SOURCE AUDIT AND PROPOSAL. No dashboards implemented or changed.

## Existing dashboards

| Experience | Routes/components/API dependencies | Current behavior | Preserve and upgrade |
|---|---|---|---|
| Student | /dashboard, /learning, /learn/:courseId/:lessonId?, /tutor/:courseId?, /practice, /orders, /offline-learning; student/{Overview,Player,Tutor,Practice,Assessments,Certificates,Orders,OfflineLearning}.jsx; GET /api/me/learning, /api/me/insights, /api/me/practice, /api/me/ai-activity, /api/announcements, /api/catalog plus course learning/payment/Tutor/download APIs | Enrolled courses/resume/progress, quizzes/certificates, free/verified paid/demo flows, personal videos and AI learning. Calendar/message/deadline/assignment preview data is device-local | Preserve player, URLs, records, access and approved previews. Add trusted academy context and multi-role navigation; keep global identity. Guardian sharing/backend messaging/assignments need new scoped services |
| Instructor | /studio, /studio/courses, /studio/students, /studio/assignments, /studio/:courseId, /studio/ai-course/:courseId?; InstructorOverview, Studio/CourseEditor, Assignments, AICourseCreator; GET /api/studio, /api/studio/:courseId/roster and AI APIs | Assigned-course listing and read-only normal editor; roster progress/scores; browser assignment grading; owned AI drafts with provider selection/edit/media/retry/regeneration/submission | Reuse components and keep assignment/admin review rules. Add tenant scope and field-specific permissions. Course Manager/TA must not inherit finance/private chats or all scores |
| Legacy Admin | /admin and users/students/instructors/courses/curriculum/course-videos/youtube/youtube-api/ai/orders/demo-payments/certificates/reports/learning-progress/audit/settings children; existing admin components; /api/admin/* plus studio/video routes | Legacy global users/course moderation/settings/payments/refunds/media/reports/audit | Preserve legacy workspace; do not relabel as Super Admin. Separate content, finance and security capabilities under approved grants. Correct financial classifications before enterprise reports |

Evidence: src/routes/AppRoutes.jsx:95-181; WorkspaceLayout.jsx; student/Overview.jsx:33-38; instructor/InstructorOverview.jsx:9-34; instructor/Assignments.jsx:22; admin/Reports.jsx:26,44,80. `/saas-admin` and `/academies/*` currently redirect through LegacyWorkspaceRedirect; they are not enterprise dashboards.

## Proposed role experiences

The paths below are proposals, not existing endpoints. Use shared headers/forms/tables/charts/dialogs and role-appropriate navigation; no frontend rebuild.

| Role / proposed entry | Navigation/workflow | Boundary/approval |
|---|---|---|
| Super Admin /platform | Aggregate overview, organizations, named grants, Approval Center, policy/reports | Explicit platform capabilities; no private learning bypass. Privilege/lifecycle/export decisions require authorized approval |
| Technical Admin /operations | Redacted health/jobs, incidents, approved runbooks | No secrets/finance/default tenant browsing. Emergency actions time-bound/step-up/independently approved, pending policy |
| Organization Admin /organization | Academy/team/course overview, minimum roster, scoped reports/settings | Verified membership/ownership, independent student-data permissions; no default private Tutor |
| Course Manager /course-management | Assigned authoring/media and academic review queue | Course assignment; independent publication reviewer, no payment/settings authority |
| Teaching Assistant /teaching | Assigned teaching tasks, permitted progress/assessments/feedback | Delegated permissions per field and course; no implicit publish/finance |
| Support Agent /support | Assigned cases, minimum lookup, scoped response/access requests | Case-purpose/resource/expiry; academy/student support separate from platform SaaS support; no silent impersonation |
| Finance Manager /finance | Explicit finance scope, live/test/demo/unclassified payments, receipts/refunds/reconciliation | SaaS finance separate from academy course finance; per-currency figures, approved execution/export |
| Security Auditor /security-audit | Redacted audit/denial evidence and controlled exports | Read-only scoped evidence, no grants/edits/deletion or standing raw secrets |
| Marketing Manager /marketing | Approved public listing/branding and aggregate acquisition | No private curriculum, grades, contact-list exports or finance by default; listing cannot bypass publication |
| Parent/Guardian /guardian | Verified linked child, consent, permitted progress/certificates | Child+academy+purpose scope; consent/revocation; private Tutor denied by default; privacy decisions pending |

## Role-count ambiguity requiring Owner decision

The target list has twelve roles. Instructor and Student already exist, but legacy Admin is NOT automatically Super Admin. Therefore there are ten new named target role experiences, while legacy Admin is retained separately as compatibility authority. If “nine other dashboards” assumes Admin equals Super Admin, that conflicts with the explicit no-automatic-promotion rule. Decide whether legacy Admin remains a compatibility-only workspace or is later individually re-granted/mapped after review. Do not delete it to force a count. Existing foundation academy owner/manager/assistant aliases must also remain readable during transition.

## UI acceptance

Capability-driven navigation comes from trusted server decisions; hidden buttons are not security. Show explicit current academy/scope, independent learner-data fields, accessible confirmation, stale/denied/loading/empty/error states and responsive pagination. Every visible action must have an authorized implemented backend workflow; no decorative Grant/Approve/Refund buttons.

Scope switching re-fetches private DTOs and clears incompatible caches without deleting records. Existing localStorage previews remain labelled and are not treated as enterprise grading/support evidence. Future migration is explicit/versioned, never a browser wipe. Live classes, subscriptions/custom domains and the new dashboards are not implemented by this report.
