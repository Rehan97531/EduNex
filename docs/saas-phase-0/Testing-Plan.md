# Testing and Verification Plan

## Executed P1-B validation — 24 November 2026

Actual command: node --test server/*.test.js, in the private source-snapshot working copy. Result: **70 tests, 69 passed, 0 failed, 1 skipped**. Breakdown: 30 existing Mongo/Express LMS regressions; 17 original foundation tests; 5 fake-transport Tutor SDK contracts; 1 video query; 7 native Mongo tests passed plus 1 transaction skip; 9 actual app/router HTTP tests passed. Existing regression test bodies are unchanged after newline normalization.

Native tests use new dedicated local Mongo9.0 servers and exact random test DB/marker cleanup. Actual-router tests use current app/identity/password/session cookies, not fixture headers. Signed Stripe callbacks use fixture secrets and real verification; external transport is blocked. Existing provider scenarios use mocks, not real money or AI services.

[Implementation report](../EDUNEX_PHASE_1_P1B_IMPLEMENTATION.md) records two setup/practice regressions found/reported/fixed, final evidence, test-only index/data operations and retained aborted test artifacts. No existing LMS DB, source migration, frontend build/browser or live provider test occurred. Transaction evidence remains skipped on standalone topology.


## Proposed next native/HTTP test slice — 24 November 2026

[P1-B plan](../EDUNEX_PHASE_1_RUNTIME_INTEGRATION_PLAN.md) specifies actual MongoDB A/B/legacy fixtures, actual existing Express routers and session cookies, guarded random edunex_test_* target/marker cleanup, schema/index/BSON/session checks, typed scoped aggregates and legacy regression. No seed/local launcher or inherited source DB is allowed. Transaction evidence requires a separately verified disposable replica-set topology.

These native tests were NOT run in this planning task. The previous 23 passing first-slice checks remain synthetic/transport-mocked evidence. No code, test, DB, environment or provider operation was changed or executed in preparing this plan. See the plan's exact execution prerequisites, deferred paths and failure/rollback gates.


## Executed bounded foundation checks — 24 November 2026

Command: node --test server/tenant-foundation.test.js server/video-query.test.js server/tutor-sdk.test.js

Final result: **23 passed / 0 failed / 0 cancelled / 0 skipped**: 17 new synthetic foundation tests, 1 existing video-query test and 5 existing Tutor provider-contract tests using fake transports. A/B repository and loopback HTTP fixtures verify scoped denials, forgery/revocation/owner/reference checks, mutation constraints and disconnected schema imports.

No MongoDB/native transaction/index integration, full flows.test.js regression, frontend build/browser checks, real external providers, migration/restore or current live-route isolation test was run. The fixture uses fixed synthetic identities; its header is not production authentication. Existing tests were preserved unchanged. See [implementation report](../EDUNEX_PHASE_1_FOUNDATION_IMPLEMENTATION.md) for exact evidence and limits.


## Phase 0.5 demo-payment test additions — planned only

No tests were executed for this documentation update. Future approved isolated tests must cover pending/approved/rejected/failed outcomes for both purposes; no gateway/card interaction; unique references; quote tampering; client-success spoof; unauthorized/foreign-tenant list/detail/review/export; revoked reviewer and notification privacy; same/opposing review races; duplicate request/event/grant/outbox retries; crash recovery; all four manual term durations and grace; no duplicate extension; four-book financial exclusion; production default denial; and legacy enrollment/progress/attempt/certificate preservation.

Current flows.test.js definitions asserting immediate demo unlocking reflect current code, not the proposed human-approval workflow. They require deliberate revision only during authorized implementation, with unrelated regressions retained. No tests, source or database records are changed now. See [Demo architecture acceptance plan](../saas-phase-0-5/DEMO-PAYMENT-ARCHITECTURE.md) and [Security Plan](../saas-phase-0-5/Security-Plan.md).


## Current review evidence

- Read-only syntax checks: 40 server JS/CJS files passed on Node v24.22.3.
- No integration tests, builds, database operations, provider payments or UI mutations were run in this Phase 0.
- Historical removal report: 36 backend tests passed and build succeeded after SaaS removal. This is prior evidence, not new execution or current production certification.
- Existing definitions: flows.test.js (30 flow tests), tutor-sdk.test.js and video-query.test.js (remaining adapter/query tests).
- Existing flow harness imports seed.js, starts the app, creates fixture state and drops its guarded disposable DB. Therefore it must not be mistaken for a read-only command.

## Future test environment and evidence

Obtain explicit bounded test permission. Use random isolated edunex_test_* databases, loopback/sandbox-only endpoints, no inherited live provider settings, guarded cleanup and a manifest proving destination differs from every LMS source. Use a verified restore only after source/backup approval.

Record exact command, code revision/hash, destination identity, fixture/mock versus actual sandbox provider, passed/failed/skipped counts, failures, screenshots where UI was tested, cleanup and unverified dependencies. Never infer pass from test existence.

## Test suites

| Suite | Required cases |
|---|---|
| Unit/policy | Context authenticity, permission ceilings, assignment rules, public DTOs, plan/quote validation, money/currency units, manual-term calendar arithmetic, versioned grace |
| Native repository | find/findOne/count/distinct, aggregate joins/facets, update/delete/replace/upsert, foreign-ID collisions, bulk operations, immutable ownership, session propagation |
| Existing auth | Register/verify/login/logout/reset, disabled/demo/production rules, session rotation, safe redirects, no arbitrary global/platform role input |
| Instructor onboarding | New and existing global identity, verification, intent/profile, pending academy, selected 1/3/6/12 offer, failed/abandoned/retried checkout |
| Manual subscriptions | Verified receipt only, one grant per invoice, calendar/month-end/early/late renewal, failed renewal preserving active term, expiry/grace/restoration and policy changes |
| Provider contracts | Correct callback encoding/signature, server lookup, merchant/account/environment, native minor units, timeouts, duplicate/out-of-order/conflicting events, partial/full refunds and reconciliation |
| Course teaching | Existing create/edit/publish/unpublish/archive/unused-delete, embedded IDs, assets/video approval, teacher assignments, plan acquisition restrictions |
| Student learning | Free/paid access, preview/unpublished-course rules, lessons/resources/ZIP, progress, quizzes/retries, certificates/revocation and multi-academy own access |
| AI | GPT/Claude/Groq/reference contracts, tenant/course/material/history/PDF scope, follow-up/regenerate/clear, safe errors/budgets, no reidentification of cleared usage |
| Video | Real channel IDs, topic/channel/language/duration/sort/page, quota/cache failures, approved playback and restricted embeds, scoped jobs/assignments |
| Evidence | Scored MCQ vs advisory written/coding feedback; no arbitrary Express execution or invented mastery |
| Collaboration/support | Server-backed assignments/submission/grade, ticket audiences/replies/attachments/assignment/status, notification/email outbox dedupe/retry |
| Financial analytics | SaaS/course/demo exclusion, gross/refunds/net/recognized basis, manual normalized metrics, native currencies, time boundaries and exports |
| UI/accessibility | All five experiences, 21 console items, every real action, long/empty/error/loading/offline/disabled cases, keyboard/focus/screen-reader/contrast/reduced motion |
| Domains/SSO | Verified/unverified/unknown/ambiguous hosts, spoofed proxy headers, token audience/expiry/replay, allowlisted return, no custom-domain session leak |
| Operations | Connection loss, worker crash/lease expiry, event retry, concurrency, bounded query/index performance, storage/quota reservations, graceful shutdown |
| Migration | Read-only manifest, missing/shared/unknown refs, original IDs/URLs/evidence hashes, double-run idempotency and guarded rollback without losing concurrent activity |

## Two-academy acceptance matrix

Fixtures: Academy A/Owner A/assigned Instructor A, Academy B/Owner B/assigned Instructor B, a global Student enrolled in both, an ordinary Student with A only, a legacy LMS admin without a platform grant, a named Platform Owner, and a scoped Technical Admin.

For every relevant API test GET/HEAD and mutations, direct URL plus body/query/header selector changes. A legitimate same-scope control must pass.

| Test | Expected |
|---|---|
| A reads/edits/publishes B private course or nested lesson | Denied without foreign content/title disclosure |
| A lists/exports B students/progress/contacts | Denied; A teaching projection limited to A |
| A reads B orders/invoices/refunds/analytics | Denied; own permitted records work |
| A accesses B AI/PDF/conversation or regeneration cursor | Denied; own authorized course history works |
| A attaches same-global-owner B file to A course | Denied unless an explicit reviewed shared grant exists |
| A changes B membership/assignment/role | Denied; cannot self-grant owner/platform role |
| A schedules/reads B private video jobs or selections | Denied; shared public YouTube metadata remains usable |
| Student calls owner/instructor/platform functions | Denied server-side |
| Legacy LMS admin enters SaaS business API | Denied without explicit grant |
| Technical Admin views private student chat or refunds by default | Denied; only approved scoped exceptional workflow may proceed |
| Missing/inactive/conflicting tenant context | Private request fails closed |
| Student with purchases in A and B accesses own courses | Both work; neither teacher sees the other relationship |
| Anonymous visits deliberate public academy/course preview | Safe public projection only; draft/private material denied |

## Payment and expiry fault matrix

1. Return URL says success but provider says unpaid: no term/enrollment.
2. Valid test receipt presented to live account: no grant.
3. Correct receipt with wrong amount/currency/purpose/merchant/course/academy: quarantine/deny.
4. Same event twice/concurrently and provider timeout after success: one posting and grant.
5. Different successful attempts for one invoice: no double extension; reconciliation/refund review.
6. Refund before delayed paid event: no access resurrection.
7. Partial/full course refund: correct recorded remainder and existing access policy; no SaaS term change.
8. Subscription refund: correct service policy/ledger; unrelated course enrollment unchanged.
9. Failed early manual renewal: existing term stays active to its legitimate end.
10. Grace start/end boundary and a new policy version: snapshot/effective-date behavior matches reviewed policy.
11. Restriction after grace: new growth denied; existing lesson/progress/quiz/certificate workflows preserved.
12. Verified renewal: eligible management restored; IDs/history unchanged.
13. Manual default: no unattended debit job/recurring mandate is created.

## Required end-to-end journeys

- Instructor A and B independently register/reuse accounts, purchase a manual term and enter own academies.
- Each creates/publishes a course with media/quiz, enrolls relevant students and sees only own sales/progress.
- Student buys A and B courses through one account, reaches player/Tutor, submits assessment and obtains eligible certificate.
- SaaS Owner sees both business histories; ordinary instructors cannot open the console/API.
- Failed renewal, cancellation, expiry/grace and verified restoration display correct state without silently stopping purchased learning.
- Platform and academy support conversations stay distinct.
- Main SaaS marketing, legal/contact/pricing/account pages and verified academy routes work on desktop/tablet/mobile.
- Legacy login/catalog/free/paid/progress/certificate/video/download regressions remain intact.

## Performance and production gates

Benchmark actual staging query plans, API latency, concurrent publishing/checkout/quota reservations and worker throughput; agree numeric targets with infrastructure/owner instead of inventing them. Financial/tenant correctness is mandatory under concurrency, not just happy-path throughput.

A release needs real sandbox-provider evidence, restored-data compatibility rehearsal, no unresolved critical security/payment defects, accessibility/user-journey checks, backup/rollback drills and explicit phase/deployment approvals.
