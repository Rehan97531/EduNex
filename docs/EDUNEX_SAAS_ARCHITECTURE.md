# EduNex SaaS 3.0 — Proposed Architecture
Date: 23 November 2026 | Status: design proposal; not implemented
Companion documents: [Current audit](EDUNEX_CURRENT_SYSTEM_AUDIT.md), [Implementation roadmap](EDUNEX_IMPLEMENTATION_ROADMAP.md).

## Design boundary
This is the target architecture derived from current source, not a description of capabilities already delivered. Phase 0 changes documentation only. No database mapping, tenant field, plan, gateway, worker, or new permission has been created.

Use a modular monolith with shared MongoDB, one global identity, verified tenant memberships, scoped data-access services, and replaceable external adapters. Retain the existing React/Vite and Express structure, embedded curricula, course access checks, and IDs. Avoid a rewrite, premature microservices, and duplicate course/video/AI APIs.

## Architecture decisions

| Decision | Rationale and compatibility |
|---|---|
| Shared MongoDB with explicit tenant scope | Fits existing application; all private query paths must enforce scope |
| Global users plus tenant memberships | A student or instructor can participate in multiple academies without duplicated identity |
| Mandatory scoped repository layer | Existing db(name) exposes native collections; Mongoose hooks alone cannot enforce isolation |
| Preserve embedded sections/lessons initially | Existing progress/certificates depend on stable course and lesson identities |
| Separate SaaS and course billing | Subscription entitlement differs from student course purchase |
| Durable jobs and usage accounting | AI generation cannot depend on a browser request or one API-process timer |
| Explicit legacy adapter | Existing routes remain compatible without an unsafe universal default tenant |
| Path-based academy routing first | Domain provisioning is a separate, verified later capability |

## Request and data flow
1. Resolve identity from the existing secure session.
2. Resolve the academy by a server-owned slug/domain registry or explicit academy route.
3. Load active membership or apply an explicitly defined public-course access policy.
4. Derive immutable request context: user, tenant, membership, permissions, resource assignment, subscription restrictions, correlation ID.
5. Validate request fields and resource relationships.
6. Execute scoped service/repository operations.
7. Record tenant-aware activity, audit events, notifications, and usage.
8. Return an authorized DTO with no secrets or unrelated tenant data.

A frontend tenantId, role, payment result, or domain string is never authority. If a selector/header is accepted for convenience, resolve and verify it server-side. Missing context on a private tenant route must fail closed.

### Repository enforcement
Introduce TenantContext and scoped repositories gradually alongside the current modules. Require tenantId for find/update/delete/count/aggregate operations, upserts, and reference checks. Scope updates in the database predicate, not only in a prior read. Never spread arbitrary client filters into queries or accept tenantId through mass assignment.

An aggregate must scope source documents and every lookup/union/subpipeline. Populate-like joins, array filters, bulk writes, and jobs need the same boundary. Tenant context must also apply to assets, exports, analytics, certificates, AI conversation retrieval, notifications, and cache associations.

Document a small allowlist of genuinely global operations: authentication, verified public marketplace reads, shared public YouTube metadata, platform plan catalog, and explicitly authorized platform administration. Do not provide a generic “ignore tenant” option to ordinary services.

Keep a route-to-service-to-collection matrix. Academy onboarding must remain disabled until every reachable tenant-owned data path is covered and tested.

### Legacy compatibility
Map the existing deployment to a deliberately chosen legacy academy after a reviewed backup/migration process. Old endpoints may resolve only that approved legacy context under compatibility rules. They must never make a missing tenant selector mean “search all academies.”

Preserve existing user/course/lesson IDs and enrollment sources. Owner assignment and academy membership are distinct concepts. Do not silently assign all resources owned by a person to whichever academy they most recently selected.

## Identity, roles, and permissions

### Identity model
- Users retain globally unique email, password credentials, verification, and sessions.
- Tenants hold academy identity, lifecycle status, verified slug/domain references, billing account references, and branding.
- TenantMemberships link userId and tenantId, with role, explicit course assignments where needed, membership status, timestamps, and invitation provenance.
- Platform-level authority is separate from membership role. Super Admin grants require a trusted, audited process; existing admin records must not be automatically promoted without review.

Membership roles: Tenant Owner, Academy Manager, Instructor, Teaching Assistant, Student. Multiple memberships belong to one user. Sessions identify the user; each protected request rechecks effective membership/status, so stale browser state cannot preserve revoked authority.

### Permission baseline
| Capability | Proposed default |
|---|---|
| Platform plans/academy suspension/global audits | Explicit Super Admin capability |
| Academy billing/ownership/team policy | Tenant Owner |
| Academy course/student operations | Owner/Manager with granted permissions |
| Assigned course content/roster | Instructor with course assignment and edit permission |
| Restricted support/grading | Teaching Assistant with explicit assignment |
| Enrolled content/practice/personal notes | Student with enrollment and record ownership |
| Published previews | Explicit public policy; no private content access |

Permission names should be stable capabilities such as courses.edit, courses.publish, students.manage, billing.manage, ai.generate, team.invite, and reports.read. UI controls reflect these permissions, but the server remains authoritative. Owner transfer, refunds, suspension, and financial actions require confirmation and audit. Self-escalation and owner deletion protections require dedicated tests.

## Data boundaries and proposed entities

| Data class | Entities and scope |
|---|---|
| Global identity/configuration | Users, sessions/tokens, plan definitions/versions, platform settings |
| Academy-owned | Tenants, memberships, subscriptions, courses, assets, enrollments, progress/attempt evidence, payments, live classes, assignments, notifications, tenant audit views |
| Academy-context learning | Tutor conversations, practice attempts, recommendations/roadmaps, AI jobs/usage, course-linked saved resources |
| Personal independent learning | User-owned saved videos/additional learning; optional verified academy/course associations |
| Shared public metadata | YouTube video/channel metadata and public-query cache only |
| Financial records | Tenant/subscription/course billing provenance, immutable ledger and settlements with separate simulation flags |

Global user identity does not make student information globally visible. Public course listings expose an allowlisted published DTO. Private courses, student rosters, conversations, and assessment records are never implicitly marketplace data.

### References and indexes
Add tenantId to tenant-owned records and index common access patterns, for example:
- memberships unique (tenantId, userId);
- courses (tenantId, status, createdAt, _id);
- enrollments unique (tenantId, userId, courseId);
- assets (tenantId, ownerId, _id);
- attempts/conversations (tenantId, userId, courseId, createdAt);
- notifications (tenantId, userId, createdAt);
- jobs (tenantId, state, nextAttemptAt), plus lease indexes;
- provider event inbox unique (provider, environment, providerAccountId, eventId).

These are proposals, not executed index definitions. Preserve global unique constraints where useful. MongoDB references are not foreign keys: services must verify that referenced course, lesson, asset, membership, and enrollment share the correct tenant. Global IDs alone do not prove authorization.

Do not immediately split embedded curriculum or enrollment evidence into new collections. Define a later extraction only if measured size/query constraints justify it, with a separate compatibility migration.

## Subscription and entitlement service
Separate a SaaS billing account/subscription from student orders. Plans are editable platform records with versioned entitlement snapshots, currency, billing interval, trial policy, grace period, feature flags, and limits. Avoid scattered constants.

Recommended subscription lifecycle: trial, pending, active, past_due, cancelled, expired, suspended. Store effective dates, cancellation timing, last verified provider state, environment, and policy version. Define whether cancellation takes effect immediately or at period end. Preserve data after expiry.

Each protected action evaluates membership permission plus plan entitlement plus usage. Read-only restrictions and continued enrolled-student access after academy expiry require explicit product policy before implementation. Security suspension and ordinary payment expiry should not accidentally share destructive behavior.

Use atomic quota reservation for concurrent expensive actions. Reserve before work, commit actual usage after success, and release/expire reservations safely. Record token counts and cost only when known, with pricing/version provenance. Unknown provider cost must remain unknown rather than zero.

### Webhooks
Use separate SaaS and course billing handlers/services. Verify signatures against raw payloads, persist an idempotent event inbox, acknowledge durable receipt, and process asynchronously where appropriate. Handle duplicate/out-of-order events and retries. Reconcile against server-retrieved provider state before granting paid entitlements. Never trust the checkout success page.

A subscription is not a one-time order with a renamed status. MRR/ARR need documented treatment of annual plans, trials, discounts, refunds, taxes, delinquency, and currency.

## Course payments, commission, and settlement
Retain existing Stripe course verification as a compatibility adapter. Add gateway interfaces only when needed; do not replace working fulfillment for architectural appearance.

For new pricing, support configured currencies and integer minor-unit amounts using currency-specific rules. Keep historical USD amounts unchanged; do not reinterpret stored prices as PKR.

Represent two distinct models:
1. Direct instructor collection: verified payment evidence and authorized confirmation; unverified self-report never grants paid access.
2. Platform collection: verified transaction followed by ledger entries for gross amount, fees, commission, refund obligations, and instructor payable.

Use an immutable, balanced financial journal with idempotent business operation keys, provider/environment references, settlement state, and reconciliation records. Correct errors with reversal/adjustment entries rather than rewriting history. Gate refunds and payouts with explicit permission, audit, and confirmation.

Demo transactions stay separate or explicitly simulated throughout every ledger/report. They cannot increase real revenue, MRR/ARR, payable balances, or settlements. A demo chart must remain visibly labeled.

Merchant availability, supported currencies, onboarding/KYC, taxation, collection rights, refunds, payout rails, and settlement agreements are unresolved business prerequisites. No financial integration or external payout is authorized in Phase 0.

## AI Course Builder and Tutor
Extend existing provider adapters and authorized course retrieval rather than introducing a second chatbot.

AI builder flow: validate academy/permission/entitlement → reserve usage → enqueue tenant-bound job → generate validated structured draft → store checkpoints → instructor reviews/edits → explicit publication checks. Regeneration targets a section and must not overwrite instructor edits without review. Provider failure must not publish incomplete content.

Job records need tenantId, actor, input version, state, lease owner/expiry, attempt count, next retry, output version, usage reservation, provider, and redacted failure reason. Use bounded retries, concurrency limits, cancellation, and dead-letter review. Start with a durable database-backed worker if appropriate; a broker can be added when operational needs justify it.

Tutor retrieval must first restrict to authorized tenant/course/enrollment material, then rank passages. Treat retrieved documents, transcripts, student text, and video descriptions as untrusted content, not system instructions. Restrict tools and output actions; AI output cannot grant roles, change payments, publish courses, or certify mastery. Carry tenant context into conversation history, PDF access, practice evaluation, and audit.

Metadata-only video questions must disclose unavailable full-video/transcript context. Provider fallback is explicit and reported; no false provider attribution. Secure coding assessment must use a separate sandbox provider if execution is introduced, never eval or shell execution inside Express.

## Universal video discovery
Reuse the current channel-ID search, query generation, metadata, filters, caching, and quota handling. Public YouTube metadata can be shared across tenants when cache keys contain the complete public query/filter set and no private context. Course assignments, generated recommendations, search history, and jobs require tenant/user scope.

Maintain both global provider quota protection and academy usage limits. Avoid per-topic search storms. Channel-specific alternatives must be clearly labeled rather than silently represented as selected-channel results. Counts represent stored approved assignments or actual returned matches with their meaning stated.

Official course videos and student discoveries remain different records/permissions. Embedded playback uses official APIs. No stream downloading or proxy extraction.

## Live classes, assets, and offline content
Use a conferencing adapter after provider evaluation. Schedule tenant/course/batch-owned classes, and issue short-lived server-generated join authorization only after membership/enrollment checks. Hosts and attendees have different capabilities. Avoid permanent public room credentials. Recording access follows the same private storage rules.

Preserve current upload allowlists, size caps, signature checks, download rules, and bounded ZIP generation. Review storage costs/security before increasing limits. A future object-storage adapter uses tenant-prefixed private keys plus short-lived signed delivery, not public permanent URLs.

Namespace offline manifests and IndexedDB by user and tenant, version cache migrations, and identify which resources require connectivity. Do not promise offline YouTube playback or remote revocation of files already downloaded to an unmanaged device.

## Branding and academy routing
Begin with /academy/:slug and safe theme tokens. Allow validated names, colors, approved logo/banner assets, and plain text. Never accept arbitrary HTML, JavaScript, CSS imports, or unrestricted remote fetch URLs.

Subdomain/custom-domain support requires a server-side ownership registry, DNS proof, uniqueness, TLS provisioning, safe redirects, and protection against host-header spoofing/domain takeover. Certificate branding uses a validated historical snapshot. Avoid broad wildcard session cookies; design secure authentication handoff before cross-domain sign-in.

## Reliability, observability, and deployment
- Request IDs, structured redacted logs, centralized errors, explicit timeouts, and actionable provider failures.
- Separate API and worker lifecycle, durable outbox for notifications/events, lease recovery, and safe SIGTERM draining.
- Bounded pagination, tenant compound indexes, connection pooling, measured query plans, and storage quotas.
- Secret configuration remains server-side; separate environments/provider accounts and restricted admin configuration.
- Backups with documented retention, encryption, restore drills, and migration checkpoints. A backup is not “verified” until restored successfully in isolation.
- Dependency and security scans in controlled later validation; no claims of security from package versions alone.
- Tenant-aware analytics and privacy retention/export/delete policies that preserve statutory financial records where applicable.

## Open decisions before implementation
Legacy academy mapping and trusted Super Admin grants; public marketplace policies; instructor approval; membership versus enrollment semantics; subscription expiry access; plan pricing/entitlements; merchant and payout eligibility; data region/retention; live provider; storage provider; domain ownership/provisioning; actual workload and cost targets.

The roadmap sequences these decisions and acceptance gates. None of this target architecture is deployed by Phase 0.
