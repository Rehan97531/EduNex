# EduNex — Revised Single-LMS Compatibility and Rollback

Date: 24 November 2026 (Asia/Karachi). Single-LMS documentation/proposal only. No source changes, services, tests, accounts, integrations or data operations.

## Preserve the application, not the cancelled SaaS plan

Keep every current user/course/section/lesson/enrollment/order/attempt identifier, certificate code/snapshot, login/session behavior, public course URL/preview and authorized paid/free learner access. No tenant migration or dummy academy is needed. Cancellation is not permission to delete historical reports, dormant tenancy files, tests or possible tagged data; physical data remains unverified and untouched.

| Contract | Preservation and future acceptance |
|---|---|
| Auth/identity | users.role admin/instructor/student remains readable; no automatic Super Admin. Supplemental approved grants rather than account recreation. Existing login/verify/reset/cookie/session and disable/revoke semantics preserved |
| Routes/dashboards | Existing /admin, /studio, /dashboard, /courses, /learn, /tutor and APIs continue. New permission panels added alongside; no frontend replacement or role-based redirect that removes learning access |
| Courses | Original curriculum/lesson IDs, statuses and approved previews unchanged. New approval gate binds expected course version; AI drafts never auto-publish |
| Enrollment/progress | User/course link, source, completion/attempt arrays, last activity and certificate stay intact. Staff grant changes do not alter enrollment. Do not call enrollment conversion merely to add governance metadata |
| Certificates | Keep nested certificate code, holder/course/instructor snapshots, issue/revoke/public verification. No new collection or mass reissue required |
| Payments | Keep price minor units/currency/provider references, environment/idempotency/refund history and enrollment reconciliation. No SaaS bills, new recipients, payout engine or replayed historical events |
| Demo payments | Current non-production server simulation retained; historical SaaS manual-review design does not supersede working LMS behavior. Any change requires explicit decision; simulation never counted as live collections |
| AI Tutor/course generation | Preserve GPT/Groq/Claude adapters, explicit provider selection/fallback, user/course/chat ownership, authorized PDF/text retrieval and existing limits. Provider quota cannot be bypassed by role grants |
| YouTube/media/files | Keep actual IDs/metadata, official/recommended media, approved embeddings, owner/course access and byte ranges. No stream downloads, fake videos or global private-resource sharing |
| Notifications/browser/offline | Keep user inbox/history and authorized materials; version any future storage changes. Preserve labelled local messaging/calendar/assignment previews; no localStorage wipe or silent import as authoritative grading |
| Audit | Preserve legacy records/read compatibility, add optional governance fields on new events. Old mutable events are not retroactively immutable or evidence of an approval that never occurred |

## Authorization transition

First define a compatibility bundle for current LMS behavior and an explicit map from existing admin/instructor/student access to reviewed capabilities. Legacy Admin must not silently receive Super Admin or unrestricted new panels. Conversely, new Support/Finance/TA/Auditor grants must not piggyback on role('admin'). Do not permanently retain a legacy bypass around the approved privileged governance model after cutover.

Keep global identity; supplemental roles may coexist with student learning. Resource constraints use course assignment, self-owned records, enrollment, case and guardian consent, not tenant IDs. Existing code that encounters tagged/dormant data must stay fail closed until a separate assessment; do not remove guards to make it fit the new direction.

The historical 14-day SaaS grace period is inapplicable. Do not invent paid-student expiry, learning suspension, “lifetime” promises or automatic renewal charges. Existing purchase/access/refund terms remain in force.

## Future tests (none run here)

- Auth/register/login/verify/reset/logout, disabled users, old sessions, no registration privilege injection, approved grant expiry/revoke and multiple roles without losing student access.
- Existing Admin manual course CRUD/status/media/users/config/refunds/audit; assigned Instructor reads/rosters and AI draft review/provider/retry/regeneration; preserve all old regression assertions.
- Student catalog/preview/free enrollment/verified checkout/demo path, player/visit/complete, quiz attempt/timing/key redaction, own Tutor/history, downloads/ranges/ZIP/offline and certificates.
- Resource isolation fixtures: Instructor A assigned Course A, Instructor B assigned Course B, Learner 1/2 with distinct/both legitimate enrollments. No unauthorized read/write/count/export/aggregate/file/Tutor access by changing IDs/headers/body. These are course/user isolation tests, not new tenant architecture.
- Role matrix and field omission: students.read independent of progress.read/assessments.read; strict projections, NoSQL/encoded IDs; guardian consent revoke; support purpose/window; finance versus private learning.
- Approval races: self-approval, actor/target/digest/version changes, expiry/revoke/replay, one-use claim, transaction commit/abort/retry/failure, external refund idempotency/reconciliation and audit durability.
- Browser shared panels, direct URL/API denies, responsive/keyboard/loading/empty/stale errors, re-fetch after revocation. No hidden-button-only security.

Existing tests include flows, tenant-foundation, tenant-mongo, tenant-routes, tutor-sdk, video-query, course-price and ai-course suites. Historical prior evidence reports 107 passed/one skipped; not rerun or newly certified here. Keep dormant tenant tests intact; new LMS product features do not depend on new tenant models. Any future test run needs separate authorization for disposable processes/DBs, never existing LMS data.

## Safe staging and rollback

Before approved source work, capture private credential-excluding source snapshot/hashes and preserve uncommitted changes. Do not merge incomplete P1-C patches or use destructive Git. Before any real data/index work, confirm source DB and consistent backup/isolated restore, counts/ID graph, duplicates, reversible expected old/new manifest and named recovery operator. No DB inspection/backup/migration executed here.

Use small route-family cutovers with compatibility tests. No new grants or irreversible changes during design review. Rollback gates new role issuance/execution first, preserves current deny rules and learner continuity, then restores only hash-matching task files or manually merges later edits. Do not reset global roles, drop collections, replay payments or overwrite newer records with a full restore.

Reverse only specifically approved additive data fields with revision/conflict checks; keep approval/audit/financial evidence and reconcile pending external intents. No student data deletion follows a cancelled feature or subscription policy. Production restart/restore/deploy and cleanup are separately approved operations.
