# Database Design and Migration Proposal

## P1-B native adapter evidence — 24 November 2026

[Report](../EDUNEX_PHASE_1_P1B_IMPLEMENTATION.md): actual native Mongo queries, unique tenant slug/membership indexes, BSON bytes/dates, cross-tenant/assignment/session guards and exact-marker cleanup were tested on generated disposable DBs. Synthetic authority/course/enrollment/order/Tutor/asset/history rows were created only there.

No existing Course/Enrollment/Review schema, live collection/index, existing record/ID, account/grant or database configuration was changed. No authoritative source was connected/backed up/restored/mapped in this slice. The production schema/migration proposals below remain proposals; multi-document transaction proof is skipped pending a disposable replica set.


## Definition-only implementation status — 24 November 2026

The bounded Phase 1 slice now exports three Mongoose schema definitions in server/tenancy/models.js: tenant, membership and named platform grant. Existing schemas/records are unchanged. These are NOT registered globally, connected, applied or indexed; autoCreate/autoIndex/buffering are disabled. Unique indexes are declared proposals only. All remaining additions and data association below remain proposals.

[Implementation report](../EDUNEX_PHASE_1_FOUNDATION_IMPLEMENTATION.md) details validation and disconnected-import tests. No MongoDB connection, collection creation, actual index enforcement or migration was tested/executed. Authoritative source/backup/restore, reviewed ownership and repeatable reversible staging mapping remain gates.


**Proposal only: no collection, schema, index, record or migration was created/executed.**

## Existing canonical relationships

```mermaid
erDiagram
    USERS ||--o{ ENROLLMENTS : learns
    USERS ||--o{ COURSES : authored_or_assigned
    COURSES ||--o{ ENROLLMENTS : grants_access
    COURSES ||--o{ ORDERS : purchased
    COURSES ||--o{ REVIEWS : rated
    COURSES ||--o{ COURSE_VIDEO_ASSIGNMENTS : topic_videos
    COURSES ||--o{ PRACTICE_ATTEMPTS : practiced
    ENROLLMENTS ||--o| EMBEDDED_CERTIFICATE : completion
```

Courses embed sections, lessons, quiz definitions/questions and completion rules. Enrollments embed completion IDs, quiz attempts and certificate evidence. Do not introduce competing Lesson/Quiz/Question/Certificate collections without a separately justified extraction/migration.

User _id, course _id, enrollment _id, nested section/lesson IDs, certificate codes, order/provider references and personal-library deterministic IDs remain unchanged.

## Classification of all 27 source-referenced collections

| Current collection | Proposed ownership / treatment |
|---|---|
| users | Global identity; keep unique normalized email and IDs; tenant-specific permissions do not replace identity |
| sessions | Global authentication; separate selected context from verified authority; preserve secure-token handling |
| tokens | Global verification/reset; no tenant ownership backfill |
| courses | Tenant-owned after explicit reviewed mapping; retain ownerId/instructorId as authored/assignment evidence |
| assets | Tenant-private resources or reviewed shared storage grants; global ownerId alone is insufficient |
| enrollments | Tenant/course/student entitlement; preserve unique user/course and learning evidence |
| orders | Course purchase financial records; bind new tenant/merchant purpose; never convert into SaaS receipts |
| demoPayments | Separate simulation purpose/environment; never real revenue or production entitlement |
| reviews | Course/tenant-derived ratings; preserve unique user/course; publication is a separate privacy decision |
| practiceAttempts | User/course/tenant evidence; preserve scored vs advisory results |
| tutor | Private user/course conversations; cleared anonymous usage remains explicitly unassigned |
| tutorConversations | User/course/tenant chat metadata; preserve default/deterministic IDs |
| courseVideoAssignments | Course/lesson/tenant associations and approval/order; preserve video references |
| lessonVideoRecommendations | Course/lesson/tenant jobs, version and leases; provider public metadata is not ownership |
| activity | Mixed user/course/system events; classify each event, do not blanket-assign |
| downloadHistory | Own user plus authorized course/tenant context; retain existing operational expiry pending review |
| studentVideos | Global personal library/history/notes; optional verified course relation, no blanket tenant assignment |
| studentAdditionalLearning | Global private independent-learning topics/notes; course association does not grant instructor access |
| videoPlaylists | Personal sharing/ownership model; do not reclassify all playlists as academy content |
| notifications | Typed global/tenant/user audience; recipient scope and purpose required |
| announcements | Explicit platform or academy audience/publication; current records need review |
| audit | Mixed historical records; add explicit scope for new events and preserve old evidence |
| settings | Reuse for platform configuration; structured academy settings may live in tenants; no frontend secret values |
| limits | Internal rate/resource counters; future namespacing includes verified tenant/user/purpose |
| youtubeSearchCache | Shared public API metadata only; tenant-private search/context partitions must not leak |
| youtubeVideoMetadata | Public metadata cache, not an access grant or private course relation |
| youtubeUsage | Platform provider quota and attributable tenant usage where verifiable; not financial truth |

This is a source inventory, not an assertion that all 27 collections currently exist or have data.

## Proposed additions — logical and physical design

Names are design identifiers to reconcile with the implementation review; no duplicate identity/course schemas are proposed.

| Entity | Important fields and relationships | Required indexes / uniqueness | Ownership and retention |
|---|---|---|---|
| tenants | _id, name, slug, ownerUserId, status, structured branding/settings, policy revision, timestamps | unique slug; status/createdAt/_id | Tenant registry; preserve on expiry, reviewed closure/retention |
| tenantMemberships | tenantId, userId, role, status, assignedCourseIds, delegated capabilities, revision, joined/revoked metadata | unique tenantId/userId; userId/status/tenantId; tenantId/status/role | Verify global identity + academy; no automatic global-admin bypass |
| tenantInvitations | tenantId, normalized target, tokenHash, intended role, inviter, expiry, status | unique tokenHash; partial pending tenant/email; tenant/status/createdAt | Private invitation; consumed/revoked proof retained per policy, not raw token |
| platformGrants | named userId, permissions, approval reference/approver, scope, start/end, revocation/revision | user/status/expiry; approval reference where required | Platform authority independent of memberships; grant/revoke audit |
| instructorProfiles | global userId, onboarding/business status, registration date, public profile fields and protected merchant references | unique userId; onboarding state/date | Commercial instructor identity; do not duplicate users or collect unnecessary KYC locally |
| saasPlans | offerKey, version, durationMonths, currency, amountMinor, feature/limit definitions, availability, discount/recommended metadata, policy references | unique offerKey/version; public availability/currency/duration | Immutable published versions; retain purchased references; drafts editable |
| tenantSubscriptions | tenantId, relationship state, current service projection, policy reference, latest renewal attempt | unique intended current relationship per tenant; state/end/time | Relationship/projection, not proof of money or automatic-renewal mandate |
| subscriptionTerms | subscriptionId, tenantId, invoiceId, verifiedPaymentId, start/end, duration, plan/price/entitlement/grace snapshots, grant/revoke reason | unique verified grant source/invoice; tenant/start/end; subscription chronology | Append-only purchased service windows; renewal creates a term, not a destructive overwrite |
| subscriptionPayments | invoiceId, tenantId, payerId, provider, merchantRef, environment, transaction reference, amount/currency, verification/refund state | unique provider/environment/merchant/transaction; tenant/date/state | SaaS financial purpose only; no demo or student order migration |
| invoices | businessPurpose, issuer/customer snapshots, currency, line items/discount/tax, total, quote expiry, term/order references, status/number | unique issuer/environment/number; purpose/tenant/date; quote/idempotency key | Immutable issued invoice; credits/refunds referenced, not history edited |
| paymentEvents | provider, environment, merchant, event identity, minimal payload hash/provenance, verified time, processing state/lease/retry, observed result | unique provider/environment/merchant/event; retry state/time/lease | Durable inbox for both purposes, never use payload tenant/role as authority |
| financialLedger | book/purpose, tenant where applicable, journal/reference, signed minor-unit entries, currency, verified source, timestamps, reversal reference | unique source posting/line; book/currency/time; tenant/purpose | Separate company and instructor books; append correction/reversal, no destructive accounting edits |
| coursePaymentAccounts | tenant, provider/merchant mapping, capabilities/verification, environment, secretReference, effective versions | tenant/provider/environment; unique approved provider merchant mapping | Instructor merchant routing; no raw credential in public/owner DTOs |
| supportTickets | supportScope platform/academy, tenant/course where applicable, requester, assignment, state, SLA timestamps, access purpose | audience/status/updatedAt; tenant/requester; assignee | Distinct student-to-instructor and instructor-to-EduNex audiences |
| supportMessages | ticketId, tenant/scope, author, body/attachment references, timestamps, visibility | ticketId/createdAt/_id | Bounded separate messages avoid unbounded ticket documents |
| emailOutbox | recipientRef, template/version, scope, business dedupe key, delivery state/lease/retry | unique dedupe key; pending/retry time | Durable notification delivery; minimize sensitive body/attachment retention |
| domainMappings | tenantId, canonical hostname, verification challenge/status, TLS state, ownership/revocation/effective dates | unique hostname; tenant/status | Phase 9; no host-based academy authority until verified |

Optional StudentProfile data should reuse minimal global-user fields until a separate privacy/business reason justifies a collection. AcademySettings/Branding should be structured fields of the academy unless a versioned configuration entity becomes necessary. Existing notifications/audit/assets remain reused.

## Important constraints

- Only global user email is globally unique; tenant memberships are unique by tenant/user.
- Existing globally unique course IDs mean existing user/course enrollment and review uniqueness remains valid. Do not drop/recreate those indexes casually.
- Financial uniqueness always includes provider account/environment. A test transaction must not collide with or authorize a live transaction.
- New tenant-owned writes require a canonical verified tenant. A caller cannot supply tenantId, ownerUserId or financial state to bypass the service.
- Every course, nested lesson, asset, attempt, payment and certificate relation must be validated in scope.
- Monetary snapshots store native currency and integer minor units with explicit exponent/bounds; preserve old USD order values. Cross-currency aggregation needs an explicitly approved FX method.
- Potential shared assets need reviewed access associations. Do not clone IDs/bytes or assign a shared asset to one tenant by guessing.
- No subscription expiry TTL should delete learning, payments, invoices or academy records.
- Exact legal retention periods are pending; keep operational session/token/cache expiries distinct from business/legal retention.

## Additive compatibility and migration plan

1. Owner selects the authoritative configured/private MongoDB source; no source merge by assumption.
2. Verify private code snapshot and a supported consistent database backup. Do not copy live raw storage files.
3. Restore to a verified new isolated destination; compare collection counts plus representative course/lesson/enrollment/order/certificate links.
4. Read-only manifest: explicit reviewed course cohort → proposed academy; map canonical course children. Flag unknown users, missing lessons, orphan course references, shared assets and anonymous usage.
5. Preserve global identities and personal learning. Do not call enrollment(), seeders, course regenerators or payment fulfillment during association.
6. Capture each original field's presence/value, association evidence, expected record revision/hash, backup identity and proposed update. No upsert that could recreate an existing historical ID.
7. Validate an additive staging migration twice: first applies intended associations, second changes nothing. Validate all original IDs, URLs, attempts, certificate codes and paid entitlements.
8. Add/verify approved indexes with duplicate/orphan analysis and documented operational impact; validate required new fields only after compatible backfill.
9. Review results/rollback and obtain explicit live-migration approval before any real-data association.

Rollback must compare-and-set only this migration's unchanged additions; preserve concurrent purchases/learning and record conflicts for review. Never restore an old database over live writes or replay historical payment events to “rebuild” associations.

The proposal is not a completed backup, restore, migration script or live-data report.
