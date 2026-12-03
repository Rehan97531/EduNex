# EduNex SaaS 3.0 — Implementation Roadmap
Date: 23 November 2026 | Current authorization: Phase 0 documentation only
References: [Audit](EDUNEX_CURRENT_SYSTEM_AUDIT.md), [Target architecture](EDUNEX_SAAS_ARCHITECTURE.md).

## Delivery principles
Preserve the current application and data. Implement small reviewable changes with explicit compatibility and rollback paths. Do not enable independent academies until tenant isolation covers every reachable private data path. Existing code is the starting point; target capabilities in this document are not completed features.

Only the three requested Markdown documents belong to this task. No source edits, environment changes, package changes, migrations, database backups, or external financial integrations are included. Phase 1 requires explicit approval. Risky migrations, destructive operations, and external financial integrations need their own concrete approval even after general implementation authorization.

## Phase 0 — Current deliverables
- Repository and active-entry audit.
- Feature/persistence inventory, schema and relationship analysis.
- Security, tenancy, compatibility, and migration risk analysis.
- Proposed architecture and phased acceptance/rollback plan.
- Three documents: EDUNEX_CURRENT_SYSTEM_AUDIT.md, EDUNEX_SAAS_ARCHITECTURE.md, EDUNEX_IMPLEMENTATION_ROADMAP.md.

Verification: 46 server/shared/offline JavaScript files passed node --check with zero failures. The optional JSX parser was unavailable; no dependency was installed. Existing automated test definitions were reviewed but not run. The database-backed flow suite seeds/writes a database, so it is excluded under this task's restrictions. No frontend build, browser acceptance, API calls, live-provider tests, database counts, or vulnerability scans are claimed.

Completion gate: documentation files exist, internal links resolve, and the before/after hash comparison confirms all pre-existing repository files are unchanged. Report the result in the delivery message. Then stop.

## Prioritized work packages

### Phase 1 — Secure tenant foundation
Dependencies: approval of this roadmap, legacy ownership policy, platform authority policy.

Small changes:
1. Build a complete route/service/collection access matrix, including public views, files, reports, jobs, tutor, practice, video associations, notifications, and dormant endpoints.
2. Define Tenant, Membership, permission capabilities, immutable TenantContext, and scoped repositories. Keep academy enablement behind a disabled rollout flag.
3. Preserve global identity/session behavior. Add verified academy selection and membership/status checks; separate Super Admin authority from old admin role.
4. Convert native MongoDB reads/writes/aggregates module by module. Validate every parent/child/reference scope and mutation predicate.
5. Define additive legacy compatibility and a dry-run migration report. Do not backfill until backup/restore and mapping approval gates pass.
6. Add two-academy fixtures and security tests before onboarding is reachable.

Likely affected existing areas: server/db.js, server/auth.js, server/app.js, server/course-models.js, and every tenant-owned service identified by the matrix. Add focused tenant/permission/repository modules without duplicating business services.

Proposed API: authenticated academy list/context endpoints and explicit tenant routing. Final paths belong in the API contract before coding; existing endpoints remain supported through a bounded legacy adapter.

Data work: proposed tenant/membership records, additive tenant fields and compound indexes; no ID replacement. Backfill is a separately approved operation.

Tests: anonymous and revoked users; inactive academy; forged tenant selector; tenant A IDs in tenant B requests; mixed parent/child IDs; list/detail/create/update/delete/count/export/aggregate/file routes; jobs and AI retrieval; explicit platform access; legacy login/course/payment/progress regressions.

Acceptance: complete query matrix with no private global fallback, all isolation tests pass in an isolated environment, and original IDs/access behavior remain intact. No multi-academy production rollout while coverage is partial.

Rollback: disable tenant onboarding and return only through the approved legacy compatibility path. Never remove tenant filters as a quick rollback. Reconcile writes before reverting schema/application versions.

### Phase 2 — Academy onboarding and team membership
Dependencies: Phase 1 isolation gate.

Deliver: academy creation, unique slug, owner membership, academy switcher, onboarding status, instructor application persistence/approval policy, invitations, manager/instructor/TA roles, and course assignments. Existing student identities remain reusable.

Reuse: auth flows, Instructor Studio, shared forms/dialogs/layouts. Replace browser teaching-application preview with an authorized backend workflow; do not silently import arbitrary local drafts as approved applications.

API/data: academy creation/profile, membership and invite endpoints; hashed one-use expiring invite tokens; audited role changes. Schema validation prevents mass assignment of ownership or platform roles.

Tests: duplicate requests/slugs, invite replay/expiry, cross-academy invites, role escalation, owner transfer safeguards, suspended memberships, one user with multiple academies, responsive onboarding.

Acceptance: two independent owners create academies and manage only their own data. No paid subscription is claimed merely because onboarding completed.

Rollback: disable new onboarding while retaining created data and read access under approved policy.

### Phase 3 — Subscription management and billing
Dependencies: entitlement policy, plan/currency design, merchant/provider approval.

Deliver in order:
1. Dynamic/versioned plans and server entitlement evaluation.
2. Usage reservations/counters and a truthful usage page.
3. Trial and non-financial lifecycle logic.
4. Approved sandbox subscription checkout/webhooks, event inbox, retries and reconciliation.
5. Upgrade/downgrade/cancellation/grace/read-only rules.
6. Live integration only after independent review and explicit authorization.

Reuse course-payment adapter patterns but keep SaaS subscriptions separate from student orders. API examples are plan catalog, tenant billing status/usage, subscription checkout/change/cancel, and a dedicated signed webhook handler.

Data: plans, subscriptions, usage reservations, billing events, provider account/environment identifiers. No demo subscription counts toward actual MRR/ARR.

Tests: duplicate/out-of-order callbacks, failed/late payment, annual renewal, period-end cancellation, upgrades, grace expiry, quota concurrency, false success page, missing provider config, unchanged student course checkout.

Acceptance: paid entitlements only from verified server state; expired subscription never deletes course/student history. Subscription-expiry student access policy is agreed and tested.

Rollback: disable new checkout/plan changes while continuing webhook reconciliation and preserving paid customer entitlements according to verified state.

### Phase 4 — Instructor and platform dashboards
Dependencies: scoped data and subscription services.

Deliver: academy overview, course/student/earning summaries, subscription usage, team navigation; platform academy/subscription administration and scoped support controls. Keep existing UI tokens, charts, loading and empty states.

Reuse: WorkspaceLayout, InstructorOverview/Studio, admin pages, existing chart/common components. Do not show menu items before their underlying workflow is implemented.

API/data: bounded tenant analytics and separate platform analytics; no browser-derived business totals. MRR/ARR must use subscription definitions, not current course revenue.

Tests: empty academy, date filters, permission-based navigation, denied backend actions, currency separation, mobile overflow, keyboard/focus, slow/error states, dashboard count isolation.

Acceptance: every displayed metric traces to a documented database calculation; no generated sample assignments/statistics are presented as actual business records.

Rollback: route to prior scoped views and preserve records.

### Phase 5 — AI Course Builder and universal video discovery
Dependencies: tenant context, AI quotas/reservations, durable worker foundation.

Deliver: structured editable drafts, per-section regeneration, saved checkpoints, validation, draft preview, explicit publishing review. Build on curriculum templates, course validation, current provider adapters, and existing YouTube services.

Add durable job lifecycle, leases/recovery, cancellation, retries and monitoring. Enforce tenant/provider concurrency and global YouTube quota protections. Separate official video assignments from personal discoveries. Allow manual video references with validation.

Proposed API: generation job create/status/cancel and draft review/apply endpoints; extend existing video discovery endpoints rather than create competing search engines.

Tests: provider timeout/unavailability, malformed/oversized AI response, quota race, cross-tenant job access, stale edit version, regeneration preserving manual edits, retry/idempotency, English/Urdu/Roman Urdu where supported, arbitrary future course title, actual channel ID, empty channel matches, quota cooldown, manual video validation.

Acceptance: generated content remains draft until an authorized instructor explicitly publishes; no fake videos or availability counts; actual provider and cost status reported accurately.

External provider playback/generation tests require configured approved test credentials. Offline mocks can test contracts but do not prove live availability.

Rollback: stop new generation jobs; safely finish/cancel leased work, preserve drafts and release unused reservations.

### Phase 6 — Multi-academy student learning
Dependencies: scoped courses/enrollment and publication.

Deliver: academy-aware course discovery, enrollment, learning workspace, progress, quizzes, certificates, tutor, authorized downloads, and multi-academy switching. Preserve existing completion evidence and payment-source distinctions.

Persist assignments/submissions/grades and scheduling/messages only in scoped increments; their browser-preview implementation is not a completed multi-user backend. Keep independent learning separate from official course progress. Do not restore playlist navigation removed at the user's request without new authorization.

Data/API: extend existing learning endpoints and scope. Add only missing assignment/notes APIs after inventory; migrate local storage with a versioned namespace and explicit validation policy.

Tests: preview versus paid lessons; free/demo/real enrollment; unpublished enrolled access; revoked access; two academies with the same user; quiz correctness and attempts; certificate verification privacy; download permissions; offline key isolation; progress unchanged after custom video searches.

Acceptance: existing learning journey works in the legacy academy and two isolated new academies, with IDs and evidence preserved.

Rollback: disable new student academy joins; preserve historical access and stored attempts.

### Phase 7 — Secure live classroom
Dependencies: course membership, provider selection, cost/privacy/recording policy.

Deliver: class scheduling, invitations/notifications, short-lived join tokens, role-aware controls, attendance, and recording authorization when supported.

API/data: tenant/course/batch live class records; schedule/update/cancel/join and provider callback handling. Use provider adapter rather than permanent public room links.

Tests: expired/replayed tokens, unauthorized class/course/recording IDs, suspended academy, host/attendee distinction, provider failure, cancellation/timezone behavior, callback signature, actual media joining and mobile usability.

Acceptance: only authorized participants receive valid session access; real provider joining is demonstrated in staging. A schedule page alone does not satisfy this phase.

Rollback: stop new provisioning, maintain scheduled-class communications, retain attendance/recordings under policy.

### Phase 8 — Course payments and instructor settlements
Dependencies: merchant/legal eligibility, approved collection model, reconciliation and ledger design.

Deliver: gateway interface, verified direct-payment workflow, platform collection, immutable financial journal, fees/commission/refunds, instructor payable, settlement review and audited export. PKR-first configuration applies to new prices; historical USD records remain USD.

Reuse existing verified Stripe one-time fulfillment. Keep demo activity labeled and excluded from actual revenue/payables. Do not activate automatic payouts in an ordinary code rollout.

Tests: double submission, webhook replay/order, amount/currency mismatch, partial/full refund, gateway failure, rounding, commission version, multi-currency reporting, settlement retry, ledger balance, account/tenant isolation, duplicate payout prevention.

Acceptance: each payable reconciles to verified transactions and balanced journal entries. Approve sandbox integration and any real financial action separately. No merchant capability is assumed.

Rollback: pause checkout or settlement creation as needed while preserving callback ingestion and reconciliation; never erase financial events.

### Phase 9 — White-label branding and domains
Dependencies: academy routing, safe theme assets, hosting/DNS/TLS design.

Deliver path-based branded academy first, then optional subdomains and verified custom domains. Add certificate branding snapshots and permission-checked settings.

Data/API: branding allowlists, academy public catalog, domain verification registry. External DNS/certificate changes require their own approval and prepared rollback.

Tests: HTML/JS/style injection, invalid/remote assets, SSRF where fetch is supported, forged host headers, domain collision/takeover, redirects, TLS failure, cross-domain authentication, theme contrast/mobile layout.

Acceptance: only verified domains map to an academy; branding cannot execute code or expose private content.

Rollback: disable a domain mapping and route to the stable academy path without deleting branding/course data.

### Phase 10 — Analytics, intelligence, and release hardening
Dependencies: accurate event, financial, assessment, and usage records.

Deliver: documented MRR/ARR/churn/conversion definitions, course analytics, skill-evidence recommendations, bounded exports, operational dashboards, backups/restore procedure, deployment runbook and release checklist.

Add measured indexing/cache improvements, pagination, load testing, dependency review, accessibility checks, error monitoring and worker drain/recovery. Do not convert watch completion or AI opinion into verified mastery.

Tests: full regression suite, cross-tenant security matrix, provider sandbox journeys, accessible desktop/mobile flows, query plans, concurrent load, outage recovery, backup restoration and migration rehearsal.

Acceptance: measured targets and known limitations are reviewed; all critical security/financial/learning journeys pass. “Production-ready” remains blocked by any unverified critical external integration or unresolved isolation defect.

Rollback: documented per-service rollback, stable database compatibility, event replay/reconciliation, and recovery rehearsal.

## Migration safety plan — requires later approval
No step below was executed in Phase 0.

1. Inventory real collections, indexes, counts, ID/reference integrity, financial amounts by currency/source, and curriculum/progress/certificate relationships using read-only reports.
2. Produce an ownership mapping for the legacy academy. Mark ambiguous records for review, including shared assets and optional course-linked personal learning.
3. Create a protected backup/snapshot and restore it into an isolated environment. Record evidence and recovery procedure without exposing credentials.
4. Add compatible fields/models behind disabled feature flags. Stage index creation after duplicate/cardinality checks.
5. Run deterministic, idempotent backfill batches with checkpoints and a manifest of modified IDs. Do not delete records or change core identifiers.
6. Validate before/after counts, sums, source/currency, quiz attempts, completion IDs, certificate codes, and all referenced resources. No orphaned or mixed-tenant relationships may remain.
7. Rehearse all critical journeys against the migrated copy, including old API clients.
8. Obtain explicit approval for the concrete production migration and maintenance/rollback plan.
9. Cut over gradually with fail-closed guards, monitoring, and bounded legacy compatibility. Never use a missing tenant field as an authorization bypass.
10. Keep rollback compatibility until stable; reconcile new writes/events before restoration. Remove obsolete schema paths only in a separately approved later change.

Backup creation and successful restoration must be evidenced, not assumed. Subscription expiry must not be implemented as a data-deletion migration.

## Test and review matrix
| Layer | Required future evidence |
|---|---|
| Unit | Permission matrix, entitlement transitions, pricing/commission/currency rules, quota reservation and query scoping |
| Database integration | Two isolated academies, mixed IDs, aggregates, upserts, indexes, concurrent writes and migration idempotency |
| Identity | Existing auth/reset/verification, multiple memberships, revocation, secure invites, explicit platform grants |
| Learning | Legacy curriculum/enrollment/progress/quiz/certificate continuity and protected assets |
| Financial | Signed callbacks, replay/out-of-order events, reconciliation, balanced ledger, demo separation |
| AI/video | Tenant context, structured validation, quota failures, provider attribution, channel IDs, real embeds |
| Frontend | Actual journeys, empty/loading/error/offline states, keyboard and screen reader checks, mobile overflow |
| Operations | Backup restore, worker lease recovery, graceful shutdown, redacted logs, bounded exports and load baseline |

Existing tests remain in place. New tests must run against a dedicated isolated database and approved provider sandbox. Record command, environment class, pass/fail counts, failures, and unverified live integrations per phase. Never reuse production credentials or run seeding against production.

Performance targets must be set from measured baseline and agreed workload; no throughput/SLO claim is supported by Phase 0.

## Documentation maintenance
The user's broader document set belongs to implementation phases, not additional Phase 0 file creation:
- PRD.md: product policies, academy/public visibility, subscription expiry, payment models.
- Architecture.md: approved decisions from this architecture proposal.
- Database.md and Migration-Plan.md: scoped schema/index/reference contract and rehearsed mapping.
- API.md: route permissions, tenant resolution, DTOs, errors and compatibility.
- Implementation-Plan.md: accepted work packages and release gates.
- Security-Plan.md and Testing-Plan.md: threat model, permission/isolation matrix and execution evidence.
- Deployment.md and README.md: actual runtime, worker, backup/restore, environment names only, and verified setup.

Update the relevant files with each implemented change. Do not rewrite current documentation to claim unbuilt functionality.

## Phase report template
For every future phase report:
- Files inspected, created, modified.
- Schema/index/data changes and compatibility impact.
- API and UI changes with permission boundaries.
- Tests executed, passed, failed, and commands.
- External integrations not verified.
- Known issues, rollback instructions, and next approval boundary.

## Approval boundary and release status
Phase 0: audit/design/roadmap documentation delivered once file verification completes.
Phases 1–10: not implemented by this task; all acceptance gates remain pending.
Commercial release: not certified.

The next decision is whether to authorize Phase 1's scoped source implementation and tests. That authorization does not implicitly approve a production backfill, destructive operation, live merchant integration, payout, DNS change, or removal of existing functionality.

Stop after Phase 0 and wait for the user's explicit approval.
