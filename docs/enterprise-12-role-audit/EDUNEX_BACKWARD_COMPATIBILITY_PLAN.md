# EduNex — Backward Compatibility and Regression Plan

Date: 24 November 2026 (Asia/Karachi). Proposal only. No tests, source changes or data operations executed.

## Invariants

Preserve user/course/section/lesson/enrollment/order/attempt IDs, certificate codes/snapshots, course URLs, public previews, active paid/free access, progress/history and auth/session contracts. No ownership follows automatically from creator/instructor ID. Existing records are not inspected or modified by this audit.

| Area | Preserve | Incremental strategy and regression |
|---|---|---|
| Accounts/auth | users._id, legacy role, verification/password/session/reset behavior | Supplemental scoped grants first; keep old roles valid; verify login/logout/reset/profile, disabled users, old sessions and multi-role switching. Sensitive grants may require step-up without logging unrelated learners out |
| Routes/payloads | /admin, /studio, /dashboard, /courses, /learn, /tutor and existing API contracts | Add enterprise paths beside current ones; optional capability DTOs and explicit versioning for breaking field changes; direct-link/role/scope regression |
| Courses | Embedded section/lesson IDs and current edit/status rules | Add approved audience/listing fields; preserve published curriculum relationships; never auto-publish AI drafts |
| Enrollment/progress | user/course unique relationship, source, completed IDs, attempts/timing/results, last activity/finish | Approved course-ownership graph only; no enrollment recreation or source conversion helper; staff memberships must not erase learning access |
| Certificates | Nested code/holder/course/instructor/issue/revoke snapshots and public verification | Do not reissue certificates to attach tenants; preserve old DTO and scope future private certificates under approved visibility rules |
| Payments | Amount/minor unit/currency, provider IDs/environment, timestamps/refunds/idempotency/access | No replay/routing changes; classify unknown as unknown. Keep SaaS/course and real/test/demo separate |
| Tutor | User/course/chat ownership, provider choice/fallback and history-clear semantics | Tenant retrieval/cache facts added without replacing providers; preserve English/Urdu/Roman Urdu and private history |
| AI Course Creator | Owned draft jobs, provider selection, five-course/day rule and admin review | Preserve validation/media/lease/retry logic; tagged authoring still disabled; no incomplete P1-C merge |
| YouTube/media | Real IDs, verified public metadata/cache, official/recommended decisions and quotas | Shared public metadata global; private preferences/assignments/jobs scoped; no fake availability or stream downloads |
| Files/offline | Owner/course access, byte ranges, eligible material rules, filenames/history | Explicit course/shared asset scopes; versioned browser partitions with legacy reads; no file/localStorage wipe |
| Notifications/audit | User inbox, legacy evidence | Optional scope/purpose/approval metadata with old rows readable; never fabricate historical approvals |

## Compatibility model

Explicit legacy, personal, public, academy, platform and signed-system modes. Do not add twelve strings to role('admin') or blindly union all grants. A reviewed legacy policy preserves existing decisions in the old domain without granting tagged tenant access. Public marketplace DTOs, approved previews and personal unified learning intentionally do not require a staff membership; their independent access conditions remain enforced.

Supplemental roles never rewrite users.role. Server verifies each scope; no mutable global tenant. Additive optional fields and versioned readers precede backfill. No guessed default academy. D1/L3 reviewed cohort, named ownership and mapping manifest remain mandatory gates. Existing global admin is not automatically Super Admin.

## Future regression matrix (not run here)

1. Auth: registration ignores requested privilege, verified/unverified/disabled login, logout/reset/revocation, rate limits, legacy cookie contract and multi-role routing.
2. Student: catalog/preview, free/verified paid/demo enrollment, own lesson/player/files/ranges, visit/complete, quiz timing/attempt limits/answer redaction, progress and certificate issuance/verification/revocation.
3. Staff: existing manual authoring restrictions, assigned rosters, AI draft edit/provider/retry/regeneration/media/submission, reject/resubmit/publication, settings/users/audit.
4. Academies A/B: no foreign read/update/delete/count/export/lookup/aggregate for course, learner, progress, assessments, assets, orders or Tutor; same global learner may own legitimate enrollments in both.
5. Twelve-role contracts: each allow/deny cell, scope conflicts, expiry/revocation, field omission, malformed/encoded IDs, projections/NoSQL inputs and no client-supplied approval authority.
6. Approvals: independent approver, no requester/recipient self-approval, immutable rejection/history, expiry/revoke, parameter digest/version, single-use races, transaction abort/retry and external reconciliation.
7. Privacy/finance: minimum directory separate from progress/scores, guardian consent/revoke, private chats; verified live/test/demo/unclassified and gross/confirmed refunds/net per currency.
8. Operations: disposable replica set, fail-closed rebind/session lifecycle, revoked background authority, exact cleanup ownership, unavailable provider/webhook retry and storage recovery.
9. UI: production build, actual responsive/browser/keyboard checks, new/old direct links, cache isolation on scope change, meaningful error/denied states and no frontend-only permissions.

Existing test sources: server/flows.test.js, tenant-foundation.test.js, tenant-mongo.test.js, tenant-routes.test.js, tutor-sdk.test.js, video-query.test.js, course-price.test.js, ai-course.test.js. Prior task evidence records 107 passed and one skipped after GPT selection; those historical results were not rerun or certified here. npm test writes/seeds/drops disposable databases, so it is outside the present non-mutating inspection scope. No tests passed/failed claims are made for this audit.

## Backup and rollout gates

Private credential-excluding source snapshot and hashes before code changes; preserve dirty Git work. Code snapshot is not a database backup. Confirm actual source DB; take consistent backup and exact isolated restore; compare counts and graph links. Do not copy running raw data files. Mapping is additive/idempotent, logs old/new values and conflicts, and needs separate approval.

The enrollment helper at server/learning.js:28-33 deliberately resets demo completion/attempt/certificate state on conversion to a non-demo source. Never invoke it merely to map tenant ownership. Keep original IDs and original payment events; no replay.

Pilot reads before any new-role writes. Check all native queries, helpers/jobs/callbacks and public/personal exceptions, not only Mongoose hooks or UI. No automatic rollout based on flags or successful build.

## Rollback

Disable new role issuance/execution and tenant activation first; preserve existing security denies and learner continuity. Restore task-specific files only after hash comparison or manual merge of later user edits; never Git reset/clean/checkout. Reverse only proven approved mapping field changes with old/new expectations and reconciliation of intervening writes. Keep financial intents, audit/approvals and history. Never delete academy learning data on subscription expiry or restore the whole DB over newer payments. Production rollback/restart requires separate operator authorization and tested recovery evidence.
