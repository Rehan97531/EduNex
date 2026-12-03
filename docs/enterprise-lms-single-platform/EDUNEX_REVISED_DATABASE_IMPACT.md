# EduNex — Minimal Single-LMS Database Impact

Date: 24 November 2026 (Asia/Karachi). Proposal only for one existing LMS. Historical reports preserved. No implementation, tests, services, integrations or data changes performed.

## Existing storage and relationships

Source: server/course-models.js defines Course, Enrollment and Review. Users/sessions/tokens/orders/assets/audit/settings/notifications/practice/Tutor/video records are primarily native MongoDB collections. Course embeds sections/lessons/questions; Enrollment embeds completed lesson IDs, quiz attempts and certificate snapshots. No separate certificate/lesson table is needed. Course ownerId/instructorId and active user/course enrollment already establish useful relationships.

Existing foundation schemas export Tenant/TenantMembership/PlatformGrant shapes without automatic creation/indexing; ordinary application activation is absent/test-only. Their physical existence, records and actual deployed indexes were not inspected. Retain any existing data/code; neither create tenants nor delete dormant collections. A single-platform system requires no tenantId, default tenant, organization entity, subscription or ownership migration.

## Minimum additions/changes (design only)

| Entity | Proposed minimum | Index/constraint proposal | Compatibility / migration / rollback |
|---|---|---|---|
| users | Keep _id, legacy role, password/verified/status; optional authz revision if needed for revocation | Keep normalized email uniqueness; no new organization key | No rewrite to twelve-role enum; existing sessions/login preserved. Optional fields only after approved schema rollout |
| Role/Permission/RolePermission | Versioned code registry and bundles; no default new collections | Stable IDs + published policy checksum/version | Existing permissions retain meaning; role cannot invent capability. Rollback registry version only after evaluating active grants |
| AccessGrant (logical) | Named user, role bundle/capabilities, explicit LMS or assigned course scope, status/revision, approval/approver metadata, validity/revoke | userId/status/expiresAt; resource assignment lookup; approval/execution uniqueness where appropriate | Inspect actual grant deployment before choosing reuse of platformGrants versus one accessGrants collection. Never create both by default; do not import SaaS capability list. Supplemental grants, original users.role unchanged |
| ApprovalRequest | Exact action/subject/resource, bounded parameter digest/version, requester/lane, current decision/validity, execution claim/idempotency/result reference | unique idempotency key under approved scope; status+requestedAt; requester/time; target/type and expiry lookup | Additive new workflow only. No fake approval backfill. Expiry is not automatic TTL deletion of evidence; preserve records on rollback |
| audit | Reuse existing events with optional request/approval/grant/policy IDs, actor/resource/version and redacted outcomes | actor/time and approval/action/resource lookup; restricted append-only writer and archive | Keep legacy records; no fabricated historic immutability. Add fields/queries without rewriting old events |
| Execution/outbox | Prefer bounded execution claim on ApprovalRequest and immutable audit outcome; add outbox only if needed for durable external delivery | unique execution/provider intent; status/nextAttemptAt for optional outbox | Prove internal atomicity and external reconciliation. Rollback stops new execution, preserves pending intents/history |
| Course assignments | Reuse instructorId/ownerId; additional TA/Course Manager resource scope in approved grant | user/status/assignedCourseIds access patterns; no tenant compound indexes | No course or lesson ID recreation. Multiple staff assignments are supplemental, not automatic ownership transfer |
| Assets | Optional explicit course-restricted or approved shared-resource metadata after ownership/sharing review | resource/course access lookup if query justified; retain asset _id/ownerId | Preserve current valid course files. Missing tags cannot silently expand access. Shared-asset manifest and separate additive backfill approval required |
| GuardianRelationship (conditional) | Only after role/privacy approval: guardianId/studentId, verified evidence reference, consented course/data scopes, status/expiry/revoke | unique active relationship under approved scope; guardian/status and student/status | No surname/email/payment inference or duplicate child account. Keep sensitive evidence minimized; no schema unless feature accepted |
| courses/enrollments/orders | Reuse unchanged identifiers and existing source/environment/refund links; optional policy/approval reference on new mutations | Preserve enrollment userId/courseId unique, certificate code unique, pending order and Stripe reference constraints | No tenant association, source conversion, event replay, backdating, or progress reset. Classify old payments as unknown unless verifiable |
| Tutor/practice/videos/offline | Preserve user/course/chat/lesson relationships and personal records | Existing user/course/time/cache indexes; only justified new resource lookups | No blanket staff ownership, tenant assignment or browser wipe. Future DTO/projection changes tested before use |

Two logical additions are the likely core: access grants (if no suitable registry exists) and approval requests; audit is reused. Conditional guardian/outbox models are not core requirements. No new Role/UserRole/Permission join-collection framework is justified without a demonstrated need. No TenantSubscription, SaaSPlan, tenant settings, academy/customer or settlement collection is proposed.

## Data integrity and compatibility

Keep users/course/enrollment/order/section/lesson/attempt IDs, certificate codes/snapshots, public URLs and existing paid/free access. Do not run enrollment() to add approval metadata: learning.js:27-30 intentionally clears demo progress/certificates on non-demo conversion. Approval/role integration must not invoke that conversion or replay payments.

Native DB calls bypass schema hooks; grants/approval/resource checks must constrain every query and merged write. Validate canonical references, model/post-state, expected revisions and current authority. No generic cascade of learner deletion: orders/certificates/retention obligations and backup recovery require explicit reviewed treatment.

Index definitions are proposals, not evidence of deployed indexes. Before any future collection/index/backfill: approved code/data scope, duplicate scan on isolated restored/synthetic data, confirmed backup/restore, expected old/new field manifest, bounded idempotent operations and tested rollback. Existing data is not queried here.

Rollback disables new grants/execution first, retains approval/audit/financial evidence, restores reviewed file/schema readers and reverses only proven approved additive fields with conflict checks. Never drop collections, recreate identifiers, reset roles or restore a DB over intervening payments. Real database changes and production recovery require separate authorization.
