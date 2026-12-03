# EduNex — Proposed SaaS Database Design

Date: 24 November 2026 (Asia/Karachi). Proposal only; existing application/data/configuration and protected P2-A1/evidence are unchanged. No tests, services, database/provider calls, migrations or deployment performed. Each future package needs separate Owner approval.

## Verified storage and minimum-change principle

MongoDB is accessed primarily through native collections on the Mongoose connection (`server/db.js:9`); schemas in course-models.js validate Course/Enrollment/Review. Course embeds sections/lessons/questions; Enrollment embeds completed lesson IDs, quiz attempts and certificate snapshot. Preserve these identifiers/relationships; do not create duplicate Lessons/Certificates collections merely because the target feature list names them.

Current tenantSchema/membershipSchema/platformGrantSchema under tenancy/models.js declare shapes/indexes with autoCreate/autoIndex disabled; they are not proof of deployed collections/indexes. Native queries bypass Mongoose hooks, so tenant fields do not enforce isolation. Existing db.connect() creates legacy indexes and is a write-bearing operation; do not run it for a read-only audit.

## Ownership classes

- Global identity: users, sessions, verification/reset tokens. One verified account can join multiple organizations.
- Organization/course owned: courses, enrollments, course orders, assignments/assessment results, private course video decisions, organization notifications/settings/support/analytics and private course assets.
- Personal: saved videos/playlists, personal notes/offline activity and some study/Tutor history; scope by user plus authorized course/organization where relevant. No blanket tenant assignment.
- Public shared: authorized marketplace metadata, public YouTube metadata cache and approved public certificate DTO. A public cache must not include private query/context/history.
- Platform control: plan versions, subscriptions/invoices, platform settings and approved global audit/governance. Platform role does not imply unrestricted student private data.

## Proposed collection/schema impact

Names below are logical candidates subject to a per-package approved schema/index plan. Reuse current collections before introducing a duplicate. No collection is created now.

| Entity | Proposed fields/relationships | Index and validation proposal | Compatibility/risk |
|---|---|---|---|
| users | Keep _id/email/password/verified/status/legacy role | Retain global normalized email uniqueness; no tenantId on global identity | Do not promote existing admin or duplicate student per academy; add optional authz revision only with justification |
| tenants (organization profile) | Reuse reviewed tenant schema; name/type/slug/status/owner reference, branding/settings versions | Unique normalized slug; status/createdAt; owner is a governance-reviewed designation, not user claim | School/college/etc type is metadata, not a new global role. Ownership bootstrap separate approval |
| tenantMemberships | tenantId/userId/status/role ceiling/explicit bounded capabilities/assigned courses/revision/validity | Unique tenantId+userId; user/status; current tenant/role queries; enforce same tenant for all assignment references | Current membership schema can be extended after review; no public arbitrary grant strings |
| tenantInvitations | Tenant, verified recipient reference/email digest, role ceiling, inviter, token hash, expiry, consumed/revoked state | Unique token hash/idempotent acceptance, tenant/status/expiry; one-use atomic consume | No plaintext token, no self-promotion; email ownership check and seat reservation at acceptance |
| organization settings/branding | Bounded validated configuration, logo/asset references, policy/version | Prefer embedded bounded tenant data; split only for proven needs | No arbitrary HTML/JS/CSS. Asset/domain references verified |
| plans / planVersions | Code/name, audience, duration/interval, environment, price/currency, entitlements, availability/version/effective dates | Stable plan and immutable version IDs; unique plan/version/environment; exact integer monetary/limit types | No numeric prices/limits invented; edits create versions and preserve existing quotes/terms |
| tenantSubscriptions / term events | tenantId, approved plan version, environment, state, start/end/grace dates, renewal intent, immutable quote/payment refs | Tenant/environment/status/end date; unique fulfillment key and term identity; effective order/revision | Separate from course enrollments; never activate from success redirect; explicit manual renewal baseline pending reconciliation |
| subscriptionPayments / invoices | Purpose SaaS, tenant, payer, provider/env, quote/term, amount/currency/status/verified evidence and refund refs | Unique provider/event/transaction/environment; invoice identifiers; tenant/date; no provider secret | Logical records may share a typed payment-event ledger only if separation is enforceable; do not overload course orders silently |
| courses | Add reviewed tenant association; lifecycle remains current enums; new audience/listing metadata | tenantId/status/date and assigned instructor indexes; canonical refs; retain _id uniqueness | Legacy unassociated rows remain explicitly legacy until approved mapping; no dummy tenant or premature required field/backfill |
| enrollments | Keep userId/courseId/source/completed/attempts/certificate; add server-derived approved course tenant association | Retain unique userId+courseId and certificate code; tenant/course/user/status indexes if needed | Do not reset progress or alter source for metadata; proof that referenced course belongs to same tenant |
| orders | Existing course quote/user/course/payment/refund history; add immutable org attribution and explicit payment mode/classification for new approved checkouts | Existing pending order/provider-reference uniqueness retained; tenant/course/date/currency/mode queries | Student course payments separate from SaaS invoices; unknown historical classification not assumed live |
| demoPayments | Preserve simulated course purpose; new subscription demo records need explicit distinct purpose/term/environment model | Tenant/purpose/user/status/idempotency; existing unique constraints reviewed before extension | Do not relabel current records or mix demo amount with revenue; no real course entitlement from arbitrary client status |
| assets | Preserve ID/owner/bytes; explicit tenant/course-restricted or reviewed shared/public metadata for new resources | Tenant/course/sharing access lookup; validate every reference; no ambiguous sharing default | Existing admin-owned files may be shared across courses; map/review, not infer isolated ownership from uploader alone |
| courseVideoAssignments / lessonVideoRecommendations | Tenant/course/lesson/media decision and job/review refs | Tenant/course/lesson/order and job lease; dedup video association under approved rule | Public YouTube IDs reusable, private assignments not. No re-upload/download of streams |
| Tutor/chats/practice/activity | Keep user/course/lesson links; tenant scope for course-owned retrieval/events; environment/usage attribution | Tenant/course/user/time; personal ownership and authorized retrieval checks | Never grant staff/Owner blanket private chat visibility or send whole database to AI |
| personal videos/playlists/additional learning/download history | Existing user ownership; optional course/tenant scope when referenced; explicit share grants | User/status/time and approved sharing indexes | Offline records and cross-course playlists need per-item access; no wholesale reassignment or browser cleanup |
| assignments/exams/submissions | Future persisted tenant/course/author/learner, schema version, deadlines/grading/result/revision | Tenant/course/student/status and stable submission/attempt uniqueness | Browser preview data is not authoritative migration source; existing MCQ engine reused where possible |
| notifications/support/live classes | Tenant recipient/course/case/schedule/attendance/delivery refs with minimum private data | Recipient/tenant/date/status; bounded pagination; idempotent event/delivery key | Support case access purpose-bound; live links/token credentials protected |
| domainMappings | Tenant, canonical host, challenge token hash, verification/status/TLS/expiry and proof refs | Unique normalized host globally; verification-state lookup | No routing based on unverified Host; prevent reassignment/collision and ownership impersonation |
| audit/governance | Preserve legacy audit; durable governed evidence/approvals/grants only under separate ratified governance package | Immutable event/execution keys, sequence/anchor and authorized reader indexes | Protected P2-A1 is not a production model/authority store; H1/H2 OPEN |

## Tenant integrity and monetary rules

Every tenant-owned mutation derives ownership from trusted context/course, not body. Verify all nested parent/child/course/lesson/asset/member references and post-state. Resource tenant IDs are immutable through ordinary updates. Reject replacement updates, uncontrolled upsert, arbitrary aggregation/lookup and collection access. Use reviewed repository predicates and transaction/session ownership; hooks alone do not cover native paths.

For metrics/quotas, distinguish active members from enrollment count, unique students from global identities, storage bytes from record count and AI actual usage from allowance. Atomic reservation/release or conflict-safe counters prevent concurrent seat/publish/storage/AI bypass. Define rollover/timezone/refund/retry semantics; no unconfigured limit silently becomes unlimited.

All money is integer minor units plus currency and purpose/environment. Four main commercial categories remain separate (real SaaS, demo SaaS, real course, demo course), with provider-test/unclassified separately identified. Report verified live gross, confirmed refunds and net per currency. Failed/pending requests or unconfirmed refunds do not become collected revenue. Provider fees, commissions, balances/payouts require separate approved facts/policy.

## Additive migration and rollback proposal

No schema/index operation, data count or migration was performed. Before any real association: identify source, create consistent authorized backup, restore isolated staging, verify collection counts and representative user/course/lesson/enrollment/order/certificate/video/asset links. Generate reviewed course-by-course mapping and flag unknown ownership, shared assets and missing/cross references. Global users/personal data remain global/personal.

Preserve existing IDs/URLs/source/status/payment/refund history; no payment callback replay or enrollment conversion. Existing learning.enrollment() can clear demo progress/certificate on non-demo conversion, so never use it as tenant backfill. Use conditional additive updates with exact before-values and idempotency; compare conflicts on rerun. Index creation requires duplicate analysis and capacity/availability review. Existing applied pricing/terms immutable under new plan versions.

Rollback pauses new scoped writes, reconciles accepted external effects and reverts only exact approved associations with conflict detection. Keep audit/approvals/invoices/history and intervene safely for new learning/payments since rollout; do not drop collections, recreate IDs, reset roles or restore an old database over new transactions. No ownership transfer, default tenant assignment or destructive cascade is authorized.
