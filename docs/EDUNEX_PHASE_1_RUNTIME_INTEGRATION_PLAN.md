# Next Bounded Phase 1 Plan — Trusted Mongo Adapters and Existing Route Integration

## Conditional approval / implemented result — 24 November 2026

Owner subsequently approved the bounded staging-first P1-B package and guarded isolated testing. [Actual implementation report](EDUNEX_PHASE_1_P1B_IMPLEMENTATION.md) records the applied source delta, 69 passing tests, 1 transaction skip, corrected failures and remaining gates. Production runtime integration, real data association, later phases and rollout remain NOT approved. The audit/planning statements below are retained as the pre-approval history.

Inputs: [existing route inventory](saas-phase-0/Source-Inventory.md), [first-slice implementation evidence](EDUNEX_PHASE_1_FOUNDATION_IMPLEMENTATION.md), [approved policy record](saas-phase-0/Approval-Record.md).

Date: 24 November 2026. **Historical plan; bounded execution was separately authorized under the conditions recorded above.**

The Owner requested an audit and detailed next plan, explicitly prohibiting code changes now, SaaS dashboard work and Phase 2. This review made no application/test/configuration changes and did not connect to MongoDB, run tests, start/restart services, seed, migrate, change accounts or call providers. The prior 23 passing tests are historical first-slice evidence, not real Mongo integration results.

## 1. Executive recommendation and scope

Approve a staging-first **P1-B: trusted native adapters and controlled read-route integration** package. Do not attempt all academy CRUD, enrollment/payment redesign or every private route at once.

The package should:
1. Bind tenant/membership/platform authority loaders to an explicit trusted Mongo connection and implement real native repository adapters.
2. Integrate verified staff and separate enrollment-backed learner authorization into the selected existing read endpoints below.
3. Add a legacy compatibility boundary so unrelated legacy routes cannot expose or mutate the synthetic tenant-owned data being tested. Unsupported tenant operations fail closed, never inherit global-admin bypass.
4. Exercise actual existing Express routers, session authentication and actual MongoDB queries against random isolated A/B/legacy fixtures.
5. Preserve all existing unassociated legacy LMS workflows. Do not associate real data or enable independent academy management.

This is read-route activation plus defensive boundary work, not a new course editor, subscription engine, demo approval service, platform dashboard or migration. Selected download/history and diagnostic/audit side effects are explicitly accounted for; the name read-route does not mean no server write can happen.

No live authority/grant/onboarding endpoints, tenant business writes, production data tagging, default-tenant assignment, package installations, provider configuration or deployment are included. Actual production exposure/restart remains separately approved.

## 2. Verified inspection coverage

Reviewed all 124 unique API method/path pairs from the existing source inventory, checked every registration source location against current files, including both POST /studio/assets registrations. This is 125 API registration references; the SPA fallback is not an API. Verification/reset loop endpoints are expanded. The per-endpoint disposition appendix below covers every pair rather than skipping personal/internal/admin routes.

Deep traces inspected:
- server/app.js middleware/routers/raw Stripe callback/startup; server/db.js native queries/index registration/rate/audit/notification helpers; server/auth.js actual session/login/token flows.
- server/courses.js full public catalog/lookup/facet/metrics/studio/roster/editor/assets/status/delete flows; server/course-models.js embedded definitions and validation behavior; server/discovery.js public/enrolled search.
- server/learning.js enrollment/access, file/range delivery, progress/quiz/certificate and own learning/notification paths.
- server/billing.js checkout/fulfillment/confirmation/refunds/webhook; server/demo-payments.js automatic approval, review and startup reconciliation.
- server/tutor.js all conversation/history/clear/regenerate/feedback routes; server/tutor-context.js retrieval/PDF asset query; server/video-tutor.js optional authorized course material.
- server/practice.js own attempt lifecycle and advisory/scored paths; server/insights.js and skill-activity.js own analytics/aggregations.
- server/course-downloads.js manifest/byte reads/ZIP/history; course-videos.js assignment/bulk/upsert/order operations; video-recommendations.js all queue/lease/cache/job helpers.
- server/youtube.js public metadata/search/config paths and caches; video-library.js, additional-learning.js and playlists.js ownership/public sharing/optional course relations.
- all six server/tenancy modules, the synthetic foundation tests, flows.test.js test setup/cleanup, seed/local launcher and maintenance entry points.

The 27 previously source-referenced runtime collections remain the classification baseline; no physical collection counts, actual ownership or current DB topology were queried. New schema definitions are not an active tenant registry. Current application routers still do not import the foundation modules.

Tool availability: mongod/mongosh/mongodump/mongorestore were not resolved on PATH in this review. This does not prove MongoDB is absent: local.js also searches installed binaries. No executable was launched and database availability/topology remain unverified.

## 3. Source-specific risks and compatibility contracts

| Evidence | Risk / implication | Required contract |
|---|---|---|
| db.js db(name) returns native collection | ORM hooks cannot isolate find/update/count/aggregate/upsert/bulk helpers | Trusted explicit connection and scoped services; never globally monkey-patch collection methods |
| app.js raw callback precedes identity; mutation origin/content checks precede routers | Blanket tenant middleware could break webhooks or CSRF protections | Keep raw signed callback ordering; route/purpose-specific context after identity for normal routes |
| courses.js:227,254,281 global admin bypass and instructorFor assignment | Old owner/instructor links do not prove academy membership; default admin can see every new tenant | Keep legacy assignment rules only in legacy domain; tenant branch requires membership/capability/assignment |
| courses.js:146–207; discovery.js:8; video-library.js:11 | published alone is public; facet/distinct/metrics joins expose private academy metadata | Legacy public catalog restricted to authorized legacy set; new tagged courses private/unlisted by default until V3 implementation |
| learning.js:9–29 enrollment() | Demo-to-other-source conversion resets progress/attempts/certificate | No conversion/backfill calls; protect current helper from new tenant callers until preservation refactor approved |
| learning.js:31; Tutor/download helpers call access() | Replacing learner access with staff-context resolver would deny valid students | Separate own-enrollment/course authorization; no staff membership required for purchased learning |
| learning.js updates by enrollment ID; quiz positional writes/CAS | Scope added only to initial read can leave update/refund paths inconsistent | Keep atomic guards and correct binding; deferred tagged mutations denied before first write |
| tutor.js clear retains only _id/provider/tokens | Anonymous usage cannot be reliably tenant-associated | Keep anonymous rows unassigned; never reidentify/backfill or attach private content |
| tutor-context.js assets authorized by ownerId | Same instructor in two academies can share ownerId but not private bytes | Canonical course/lesson asset pointer + tenant match; legacy owner-only path stays limited to legacy |
| repository.js narrow filters/fields and max60-character identifiers | Not a drop-in for full course docs, actual assets or composite video IDs | Dedicated adapter/DTO contracts, purpose-specific storage-key validation; do not relax all ID validation |
| courses/assets use name/type/bytes/ownerId; assignment stores nested video | Foundation title/fileType/fileSize/videoId surface differs from existing domain | Read actual field shapes; test BSON Binary/date/projections; no destructive normalization |
| composite course:lesson:video and default:user:course keys | Existing IDs may exceed 60 or contain colon; personal learning SHA256 is 64 chars | Preserve exact keys, no recreation; treat course/lesson IDs separately from trusted generated storage keys |
| course-models.js validateRecord validates a temporary model, writes original native object | Unknown native fields are not authorized/validated merely by passing model validation | Trusted adapter validates tenant metadata explicitly; do not rely on cast/strip behavior for scope |
| billing.js courseCheckout builds provider before canonical course lookup | Foreign course rejection after provider setup is too late for future side effects | Canonical preflight before provider operations for unsupported tenant paths; no real provider calls here |
| billing.js fulfill mutates order then calls enrollment; refund updates by user/course | Partial states or foreign tenant grants if only request middleware guarded | Validate immutable order/course/user/environment relations before mutation; webhook uses trusted system authority |
| demo-payments.js auto-approval and syncApprovedDemoPayments | API and startup helper bypass proposed human approval | Preserve legacy demo compatibility; deny/quarantine new tagged demo requests in this slice; no new demo engine |
| admin.js overview/users/access/certificates/settings/audit | Mixed identity, legacy admin, teaching and platform powers; aggregates are unscoped | Legacy-only course-linked scope and deliberate global-service boundary; no platform role auto-grant |
| video-recommendations.js GET-related queueing and worker helpers | Read endpoint can write jobs/call provider; jobs do not carry checked tenant scope | Tagged jobs disabled/quarantined until worker scope is implemented; reject before lease/provider/destructive work |
| local.js/start() connect/index/sync/worker behavior | Inspection or tests can seed/write background data unintentionally | No npm run local/start/seed; dedicated guarded test setup, suppress reconciliation/worker launch |
| existing source and live ownership not mapped | Enforcing a guessed tenant can block users or silently move ownership | No real mapping; distinguish legacy-missing from valid tagged and invalid explicit-null records |

Existing public course URLs, account IDs, nested lesson/quiz IDs, enrollments, certificates, refund history and payment references remain stable. No subscription expiry/grace logic may revoke valid learning; the 14-calendar-day baseline and D1–D6 remain policy requirements, not newly implemented entitlements.

## 4. Trusted Mongo adapter design

### 4.1 Binding and authority loaders

Proposed server/tenancy/mongo-adapters.js creates adapters from a connected, server-selected Mongoose connection/native Db. It must not read a browser database name, accept a client collection handle, call connect(), register global models or create indexes on import.

A trusted loader factory binds physical tenants, tenantMemberships and platformGrants collections to that Db. loadTenant uses canonical _id; membership uses tenantId AND authenticated userId, with active status/revision; named grant uses userId AND grant ID and all existing approval/window checks. Project only required authority fields. Native query/session return shapes must be tested against the installed driver. No grant issuer or operator bootstrap is added.

No process-wide request-tenant variable, connection-per-request, hidden collection fallback or default academy. Keep existing db() for unchanged legacy behavior; new scoped helpers receive explicit server dependencies. Session objects must originate from the same MongoClient; reject foreign-client sessions rather than silently dropping them.

### 4.2 Domain adapters and safe result shapes

Use a fixed resource registry for the approved physical collections, no request-chosen names. Retain framework-native sessions/cursors/BSON values through trusted adapters; safe public/roster DTOs are built above the adapter. Do not return raw user/password/session/order provider fields.

Adapt the existing course-read/staff metadata and enrollment/order/asset read needs without expanding generic write permissions. Existing foundation update/delete/insert methods remain unmounted production primitives; real Mongo tests exercise them only with disposable test records. Financial, enrollment and Tutor writes require their own future services.

Courses/roster metrics need named audited aggregate builders: root tenant/course constraints plus tenant/course-matched joins, every facet/count/distinct branch, bounded course ID batches and scoped user-name hydration. Do not add an arbitrary pipeline escape hatch or simply inject a first $match into arbitrary $lookup/$unionWith/$graphLookup. Keep generic aggregate()/bulkWrite() fail closed; unsupported report pipelines remain legacy-only/blocked for tagged records.

Assets: canonical course points to thumbnail/file; tagged asset must match academy and any explicit course restriction; optional reviewed same-academy sharing is separate. Missing/mismatched/shared-unreviewed ownership fails closed. Legacy assets retain ownerId checks for authorized legacy courses only. No copying bytes, adding ownership metadata or changing file IDs.

### 4.3 Test-only schema/index application

Compile the three schema definitions only on the disposable test connection or use native validators explicitly; do not register duplicate global models. Apply selected unique indexes explicitly ONLY to the checked random test DB, prove duplicate slug/membership constraints and index/session behavior. Do not extend db.js connect() with unconditional new live indexes.

No migration or collection/index creation on any existing database is part of P1-B.

## 5. Context and compatibility boundary

Introduce separate internal contexts; never broaden student membership permissions in the existing staff context just to make the player work.

1. **Global identity context:** unchanged session/token/password reset/profile semantics.
2. **Staff TenantContext:** existing verified membership/capability/assignment context, with canonical owner association. Existing global role alone does not grant tenant access.
3. **LearnerCourseContext:** authenticated own active enrollment + canonical course/tenant + exact lesson relation; no staff membership or whole-academy browse. Tenant metadata on tagged enrollment must match the course. Missing/conflicting metadata in tagged records is a review error, never inferred ownership.
4. **PublicCourseContext:** approved legacy published course/previews/certificate DTO; future explicit academy audience/listing policy is not inferred from status.
5. **LegacyCourseContext:** existing unassociated domain, preserving existing role/assignment/enrollment rules. No tenant membership is fabricated.
6. **SystemPayment/Job purpose:** trusted stored order/job references and verified event/lease, not fake user identity. Unsupported tagged execution stops before mutation/provider calls.

Detect absent tenantId versus explicit invalid/null/empty/unknown tenant IDs. Missing can remain in the legacy compatibility domain; invalid explicit ownership must not fall back. Actual legacy null-field treatment needs reviewed source evidence before rollout; this task did not inspect real records.

For GET /studio list only, a proposed X-EduNex-Academy selector may request an academy, but server membership verification establishes authority. No selector means existing legacy list; do not select the first membership. For course-ID routes, resolve academy from canonical course, rejecting conflicting header/query/body selectors. No custom-domain/Host routing now. Supported selector shape and error contract require approval with this plan.

Resolve context per request, not from cached UI/user role. Revalidate sensitive execution and reference revision as appropriate; no claim of atomic cross-collection authority revocation without a tested transaction design. Business billing expiry must remain separate from security suspension. Ambiguous security-suspension/learner policy blocks real rollout; it must not silently erase purchased learning.

## 6. Selected existing API integration surface

### 6.1 Enable tagged staff reads

GET /api/studio, /api/studio/:courseId and /api/studio/:courseId/roster.

Legacy branch keeps current global-role/assignment behavior. Tagged branch uses verified membership/capabilities, including an eligible global student account that separately owns an academy; do not mutate its global role. List/roster counts, recent enrollments, instructor-name hydration and permitted sales summaries must share the same course set. No private chats, arbitrary global user search or unrelated purchase history.

Current studio response includes sales metrics. Recommended tagged DTO: salesAvailable=false and omit revenue when sales.read is absent; never substitute a fake zero. Preserve the legacy response unchanged. This additive DTO detail requires review. Do not silently reveal all sales to a read-only instructor.

### 6.2 Enable tagged learner reads

GET /api/courses/:courseId/player; GET /api/courses/:courseId/lessons/:lessonId; GET lesson /file; GET downloads and downloads/:id; POST download-package; GET course Tutor history and conversations.

Preserve lesson question-answer redaction, range responses, content types, limits, filenames, ZIP behavior and enrollment checks. Download history writes carry verified user/course/academy provenance; no learner progress or payment state is changed by downloading.

Public legacy preview remains public; tagged courses do not become public merely because status=published and preview=true. Existing own multi-course learner list/history can aggregate eligible own legacy+academy enrollments without giving staff cross-academy access. Read filtering must use canonical enrollment-course relations, not a trusted-looking frontend tenant selector.

Player video counts are named scoped reads only. Tagged recommendations that would queue jobs or invoke providers remain unavailable until their system/job boundary is reviewed. Do not claim full tagged video discovery in this slice.

### 6.3 Protect, do not enable remaining tagged business writes

Existing legacy free enrollment, paid checkout/confirmation/refund, immediate demo flow, completion/quizzes, Tutor create/ask/clear/regenerate/feedback, practice, course CRUD/status/assets and video management keep their established behavior ONLY in the legacy domain.

For new tagged records, unconverted operations reject with a stable actionable error before any business mutation/provider call; do not silently run global helper code. Migration/onboarding is not enabled, so no existing real learner is moved into this temporarily restricted tagged surface. Real legacy association cannot proceed until these learner writes are safely supported.

Keep real user-owned orders/history visible to their owner even if a course is archived/missing; do not destroy financial history merely to establish course access. Actual confirmation/refund side effects still need correct order/course/actor validation. Public certificate verification remains limited code-based disclosure; no new membership requirement may break legacy certificates.

### 6.4 Boundary protection for all other entry points

Audit/admin/export/user/announcement/settings paths cannot be treated as a tenant API. Scope course-linked legacy counts/orders/certificates/practice/audit summaries to their compatibility domain or deny tagged detail operations; never let global admin status bypass tenant authorization.

Public catalog/discovery/options/thumbnail metrics and distinct/facet joins must exclude private tagged courses and their linked data. Personal videos/playlists/additional learning remain globally user-owned; optional private course links validate access and do not become shared academy data.

Background startup sync, direct enrollment()/fulfill()/setCourseStatus(), recommendation jobs, publication queueing and maintenance scripts need matching unsupported-tagged guards. Guarding only req.params misses body IDs, record-derived IDs, worker jobs and signed callbacks.

The per-route appendix assigns every route; no route is assumed safe merely because this is a read-focused slice. Where a boundary cannot be implemented/tested within this package, mark it unresolved and keep tenant exposure OFF. Do not claim complete tenant isolation.

## 7. Proposed file-by-file work after approval

| File / proposed addition | Bounded change | Required preservation |
|---|---|---|
| server/tenancy/mongo-adapters.js (new) | Explicit Db-bound authority/native adapters; no connect/index side effect | Existing native data shapes and IDs |
| server/tenancy/route-context.js (new) | Global/staff/learner/public/legacy resolution and selector conflict checks | Session-auth identity; no client authority |
| server/tenancy/read-services.js (new) | Named staff/learner/course/roster/history projections and scoped aggregate builders | Existing DTOs/redaction and permission minimums |
| server/tenancy/legacy-boundary.js (new) | Canonical legacy predicates and unsupported tagged guards reusable by APIs/helpers/jobs | No default academy or blanket account assignment |
| server/tenancy/*.js existing | Only integration-required contract hardening proven by new native tests | 17 foundation tests; immutable context and denied unsafe operators |
| server/app.js | Correct guard dependency wiring after identity, existing raw webhook/parser order retained; test-safe assembly if strictly needed | Helmet/origin/body/no-store/error behavior; no changed live config |
| server/db.js | Small explicit adapter/index-registry seam only if necessary | Existing default connection behavior; no new automatic live indexes |
| server/courses.js; discovery.js | Selected staff reads and public/legacy boundary, guard unconverted writes/helpers | Course editing/publishing/delete constraints and URLs unchanged for legacy |
| server/learning.js; course-downloads.js | Selected learner reads + scoped asset/history reads/writes; boundary for deferred mutations | Progress/attempt/certificate IDs and range/ZIP semantics |
| server/tutor.js; tutor-context.js; video-tutor.js | Selected own private history read adapter; asset scope; guard unconverted tagged provider/write paths | Legacy languages/history/fallback/quiz lock/clear semantics; anonymous usage stays anonymous |
| server/billing.js; demo-payments.js | Defensive canonical preflight/helper boundary only, no new financial workflow | Legacy order/session/refund/idempotency; no mode/routing/recipient changes |
| server/admin.js | Legacy course-linked aggregate/detail boundary; unresolved global-identity authority explicitly gated | Current legitimate legacy administration; no automatic platform grants |
| server/course-videos.js; video-recommendations.js; youtube.js | Scoped count reads, unsupported tagged worker/management guard; shared public metadata explicit | Legacy assignments/version/leases/quota behavior; no real provider request in tests |
| server/practice.js; insights.js; skill-activity.js | Own-read eligibility and unconverted tagged write boundary | Existing scored/advisory/learning-goal semantics |
| server/video-library.js; additional-learning.js; playlists.js | Safe private course association and public-course option boundary | Personal records/sharing remain personal; no new playlist UI |
| server/test-support/isolated-mongo.js (new) | Fail-closed random DB target/ownership/cleanup guard | No .env/live connection/admin DB/fallback |
| server/tenant-mongo.test.js; server/tenant-routes.test.js (new) | Actual native Mongo and actual-router HTTP A/B/legacy integration | Fixed fixture identities only inside disposable DB; real app session cookies |
| server/flows.test.js | Minimal injectable fake-provider/test harness seams if needed, preserve assertions | Do not delete or weaken existing regressions |
| Relevant docs | Actual executed evidence, changed files, scope/remaining risk and rollback | Historical results stay labeled historical |

This is the maximum reviewed candidate touch set, not permission to rewrite every file. Implementation report must list actual changes; any necessary expansion affecting identity/payment business rules returns for review.

No frontend, dashboard, subscription service, gateway, production environment or dependency change is proposed.

## 8. Real isolated MongoDB test design

### 8.1 Safety guard before first database operation

Future execution requires bounded approval for source/test changes and disposable test DB use. Prior permission allows only isolated random edunex_test_* fixtures; no existing LMS database, payment account or privileges.

- Server endpoint is an explicitly approved local test server, not inherited MONGO_URL/.env or an unreviewed remote TEST_MONGO_URL. Credentials/URIs must never be logged.
- Generate an unpredictable exact database name and run ID; verify target is not admin/local/config/edunex or any existing data source. Disable read/write fallback.
- Check the generated target does not already contain records; if any collision/mismatch exists, stop WITHOUT clearing it. Write a run-owned marker only in the verified new DB.
- Bind every connection/adapter/route/test worker to that exact target. No source DB read/restore/copy; fixtures are synthetic. Do not invoke npm run local, the local launcher or broad seed commands.
- Set test-only process-local configuration before imports, without editing .env or persistent settings. Provider/email keys empty/fakes; outbound transports mocked/blocked.
- Do not call production start() for test assembly because it runs index creation and demo reconciliation. Import app/routers only after guarded connection setup, listen on an ephemeral loopback port, and initialize only reviewed test indexes explicitly. A test-safe assembly seam may be required.
- Cleanup only after checking native databaseName, connection target, exact generated name AND the matching run marker. Never drop by prefix alone. If checks fail, leave the DB and report its sanitized name; no cleanup across shells/processes.
- Close owned server/sockets/connections before owned DB/process cleanup. Never shut down an existing MongoDB service or copy running data files.

No MongoDB was contacted in this planning task. Binary/port/auth/topology are not yet verified. If tooling is unavailable, complete pure code/tests after approval and report an actual blocker; do not auto-install or claim native tests passed.

### 8.2 Fixtures and driver-level cases

Use independent Academy A/B, owners/staff, an ordinary LMS admin with no platform grant, students A/B and one shared student with separate enrollments. Include unassociated legacy users/courses/paid/free/demo enrollments, progress/attempts/certificates, historical orders/refunds, Tutor default/custom/cleared usage, real-shape assets and video composite IDs. All identities/grants/payments are fake fixture data.

Actual native cases:
- Context loaders use the selected DB and exact user/tenant/grant relation; revocation, stale owner, deleted membership, inactive academy, invalid revisions/windows and wrong user fail closed.
- Real find/findOne/count/projection/sort/pagination and assignment predicates; course-dependent child ownership and missing/foreign references.
- Test safe synthetic insert/update/delete, denied upsert/bulk/arbitrary pipelines, ownership mutation, reused IDs and foreign-client sessions.
- Verify actual schema/index uniqueness and duplicate-key behavior in test DB; preserve identity/enrollment uniqueness and composite storage IDs.
- BSON Binary/date/Buffer round trips, missing versus explicit-null metadata, native findOneAndUpdate return shapes and original record IDs.
- Named aggregate: root and join constraints, facet totals/distinct values, foreign/malformed child rows; no leaking B through A metrics.
- Multi-document transaction tests require a verified disposable replica-set topology. Standalone cannot be reported as transaction-pass. Do not reconfigure an existing server; transaction-dependent operations remain gated if topology unavailable.

### 8.3 Actual HTTP routes and preservation cases

Use actual auth/login, hashed password/session cookies, identity, middleware and mounted routers against the isolated DB. Do not repeat the synthetic fixture header as authentication and do not substitute a custom “safe demo server” for the real routers.

Test both A -> B and B -> A for every selected endpoint and selected field: list/detail/roster, own-vs-unassigned course, assets/range/ZIP, Tutor conversation/cursor/message IDs and stored order/course relations. Tamper URL/body/query/header selectors; omit context; use copied context and ordinary admin/global instructor/student identities. Denied requests must cause zero foreign DB mutations and zero provider calls.

Positive legacy regression: login/verification/reset/logout, catalog/search/filter/previews, admin/instructor assignment, free enrollment, mocked verified course checkout/confirmation, failed/duplicate/out-of-order payment and partial/full refunds, existing demo compatibility, progress/quiz idempotency/certificate issue/revoke/verification, downloads/range and Tutor read/ask/fallback/clear/regenerate/feedback. Existing flows.test.js must still run on its separately guarded random DB; do not silently repoint it to shared staging.

Selected tagged positive reads: legitimate staff read/roster, own multi-academy learning, own history and files, no staff membership requirement for purchased learning. Tagged writes not selected must fail before mutation, not show fake success.

Tutor tests assert no B material/bytes/history in A requests, no private data before enrollment, quiz lock retained, fallback has the same scope, clear races preserve anonymity and no unsolicited provider/email calls. Real provider quality/availability remains unverified.

Capture before/after manifests of fixture IDs, sections/lessons, progress, attempts, certificates, orders/refunds and legacy records. Intended fixture changes are explicit; all unrelated/foreign documents must remain unchanged.

No requested test is considered passed if skipped, mocked in place of native Mongo, blocked by unavailable server or executed against the wrong router. Report counts and limitations separately for pure/native/HTTP/full legacy regressions. Build/browser checks are unnecessary for this server-only package unless scope changes.

## 9. Work order and acceptance

| Step | Work item | Evidence required before moving on |
|---|---|---|
| B0 | Confirm bounded approval; private snapshot/hash manifest; isolated source execution if current watcher could restart against real DB | No accidental active-server reload/live writes; dirty tree preserved; no secrets copied |
| B1 | Disposable test target guard and trusted Db/native authority adapters | Wrong target/marker rejection; native uniqueness/BSON/return-shape/session tests |
| B2 | Canonical contexts, legacy predicates and unsupported-tagged boundary | No fallback/default tenant; existing global identity unchanged |
| B3 | Selected staff/learner/Tutor/file reads and scoped named joins | Actual-router positive/negative A/B HTTP; minimum DTOs |
| B4 | Public/list/admin/helper/job/payment defensive coverage from appendix | No indirect B leaks or tagged side effects through unconverted paths; gaps keep exposure OFF |
| B5 | Full isolated legacy regression + native/HTTP suite; source/data manifests | Preserve IDs/access/progress/history; 0 unresolved critical isolation or legacy regression |
| B6 | Report exact changes, API compatibility, index/test data operations, evidence and rollback | Owner reviews next gate; no deployment, migration, dashboard or Phase 2 |

Completion means this bounded slice works in an approved isolated environment. It does not mean all Phase 1 tenant write services, all legacy migration, production security or commercial SaaS are complete.

## 10. Rollback and unresolved approval gates

Source rollback is a reviewed inverse diff limited to this package, preserving other uncommitted changes. If any real tagged records unexpectedly exist, do not roll back to an unscoped legacy app or turn off denial guards; keep fail-closed protection and stop for review. Feature exposure must not be switched on in production as a side effect. Do not reset/clean or restore an old Git snapshot over current work.

Only disposable synthetic test DBs are created/dropped under their exact run guard. No live data rollback is necessary or authorized because no live association occurs. Later real mapping needs authoritative source confirmation, supported backup, verified isolated restore, reviewed manifest, CAS/revision-safe additive staging rehearsal and separate approval. Never replay old payments or call enrollment() as a backfill.

Decisions requiring Owner review:
- Approve P1-B bounded read integration plus defensive gates, not full academy CRUD.
- Retain the previously granted random-test-database restrictions and approve execution of this new test scope; confirm local endpoint/tooling if still unverified, without sharing credentials.
- Approve optional academy selector and explicit unavailable-capability DTO details.
- Confirm global identity-admin powers versus academy/platform authority before real onboarding; platform registry/finance access is not implied.
- Resolve real-source missing/null/unknown ownership classification before live rollout; no guessed legacy owner.
- Define security suspension versus billing restrictions for future tagged learners; ordinary 14-day-grace expiry must not revoke existing purchases.
- Confirm isolation from active watchers before future source edits that could auto-restart app.js against a real DB.
- Keep named real operators, prices/quotas/reviewer policy, migration, live gateways/domains, Phase 2 and deployment pending.

No existing route was found wholly untraceable in source. Actual DB ownership/topology, real external integrations and production routing were not verified. Complicated native operations and shared assets are risks to test, not assumptions already resolved.

## 11. Complete route disposition appendix

Codes:
- G: global identity/health/public provider metadata; retain specific current controls, never generic tenant middleware.
- S: selected tagged staff read integration; legacy behavior preserved.
- L: selected tagged learner read integration, with canonical enrollment context.
- F: selected authorized file/download path, including scoped download-history side effect.
- T: selected own Tutor read; private user/course/tenant scope.
- U: own aggregate/history; validate canonical links, preserve intentional global own view.
- P: public legacy discovery/catalog boundary; no published-implies-public for tagged records.
- D: deferred tagged business/provider/write execution: fail closed before side effects; preserve authorized legacy behavior.
- A: legacy admin/system control boundary; scoped course-linked data and separate global-authority governance.
- V: personal/shared-public library; preserve user ownership and validate optional private course associations.
- W: signed provider callback/system entry; retain raw verification and canonical stored evidence, no staff context requirement.

The module/collection-flow matrix below supplements endpoint registration clues. A disposition is a plan, not proof the route is already secured.


| Method | Existing endpoint | Code | Source registration | Next-slice disposition |
|---|---|---|---|---|
| DELETE | `/api/courses/:courseId/tutor/conversations/:conversationId/messages` | D | `server/tutor.js:121` | Tagged Tutor mutation/provider path deferred; legacy clear/regenerate/privacy intact |
| DELETE | `/api/student/playlists/:id` | V | `server/playlists.js:148` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| DELETE | `/api/student/playlists/:id/videos/:videoId` | V | `server/playlists.js:119` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| DELETE | `/api/studio/:courseId` | D | `server/courses.js:388` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| DELETE | `/api/studio/:courseId/lessons/:lessonId/videos/:videoId` | D | `server/course-videos.js:123` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| GET | `/api/admin/audit` | A | `server/admin.js:138` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/admin/certificates` | A | `server/admin.js:82` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/admin/configuration` | A | `server/admin.js:120` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/admin/demo-payments` | A | `server/demo-payments.js:80` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/admin/learning-progress` | A | `server/admin.js:51` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/admin/orders` | A | `server/billing.js:133` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/admin/overview` | A | `server/admin.js:8` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/admin/users` | A | `server/admin.js:63` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/admin/youtube-api` | A | `server/youtube.js:124` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| GET | `/api/announcements` | U | `server/app.js:68` | Own/global-audience history/notification policy; separate provenance and private-byte access |
| GET | `/api/auth/me` | G | `server/auth.js:57` | Retain global identity/session/verification and safe health response |
| GET | `/api/catalog` | P | `server/courses.js:155` | Legacy public/eligible-own scope in results, facets, joins, thumbnails |
| GET | `/api/catalog-stats` | P | `server/courses.js:146` | Legacy public/eligible-own scope in results, facets, joins, thumbnails |
| GET | `/api/catalog/:courseId` | P | `server/courses.js:190` | Legacy public/eligible-own scope in results, facets, joins, thumbnails |
| GET | `/api/catalog/:courseId/thumbnail` | P | `server/courses.js:203` | Legacy public/eligible-own scope in results, facets, joins, thumbnails |
| GET | `/api/certificates/:code` | P | `server/learning.js:199` | Preserve limited public certificate-code verification; validate canonical evidence |
| GET | `/api/courses/:courseId/downloads` | F | `server/course-downloads.js:57` | Canonical enrollment/course/asset authorization; scoped history; ZIP/range limits retained |
| GET | `/api/courses/:courseId/downloads/:id` | F | `server/course-downloads.js:62` | Canonical enrollment/course/asset authorization; scoped history; ZIP/range limits retained |
| GET | `/api/courses/:courseId/lessons/:lessonId` | L | `server/learning.js:93` | Own canonical enrollment context; preserve legacy approved preview and lesson redaction |
| GET | `/api/courses/:courseId/lessons/:lessonId/file` | F | `server/learning.js:107` | Canonical enrollment/course/asset authorization; scoped history; ZIP/range limits retained |
| GET | `/api/courses/:courseId/lessons/:lessonId/recommendations` | D | `server/learning.js:98` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| GET | `/api/courses/:courseId/lessons/:lessonId/videos` | D | `server/course-videos.js:34` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| GET | `/api/courses/:courseId/player` | L | `server/learning.js:85` | Own canonical enrollment context; preserve legacy approved preview and lesson redaction |
| GET | `/api/courses/:courseId/tutor` | T | `server/tutor.js:140` | Own authorized course/conversation/cursor history; no staff private-chat access |
| GET | `/api/courses/:courseId/tutor/conversations` | T | `server/tutor.js:103` | Own authorized course/conversation/cursor history; no staff private-chat access |
| GET | `/api/demo-payments` | U | `server/demo-payments.js:35` | Own/global-audience history/notification policy; separate provenance and private-byte access |
| GET | `/api/demo-payments/course/:courseId` | U | `server/demo-payments.js:37` | Own/global-audience history/notification policy; separate provenance and private-byte access |
| GET | `/api/discovery` | P | `server/discovery.js:8` | Legacy public/eligible-own scope in results, facets, joins, thumbnails |
| GET | `/api/health` | G | `server/app.js:64` | Retain global identity/session/verification and safe health response |
| GET | `/api/me/ai-activity` | U | `server/skill-activity.js:10` | Own eligible canonical course set; scoped joins and no unrelated tenant projection |
| GET | `/api/me/insights` | U | `server/insights.js:64` | Own eligible canonical course set; scoped joins and no unrelated tenant projection |
| GET | `/api/me/learning` | U | `server/learning.js:170` | Own eligible canonical course set; scoped joins and no unrelated tenant projection |
| GET | `/api/me/notifications` | U | `server/learning.js:204` | Own/global-audience history/notification policy; separate provenance and private-byte access |
| GET | `/api/me/orders` | U | `server/billing.js:111` | Own/global-audience history/notification policy; separate provenance and private-byte access |
| GET | `/api/me/practice` | U | `server/practice.js:73` | Own eligible canonical course set; scoped joins and no unrelated tenant projection |
| GET | `/api/me/practice/:id` | U | `server/practice.js:81` | Own eligible canonical course set; scoped joins and no unrelated tenant projection |
| GET | `/api/student/additional-learning` | V | `server/additional-learning.js:20` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| GET | `/api/student/additional-learning/:id` | V | `server/additional-learning.js:53` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| GET | `/api/student/offline-materials` | U | `server/course-downloads.js:85` | Own/global-audience history/notification policy; separate provenance and private-byte access |
| GET | `/api/student/playlists` | V | `server/playlists.js:64` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| GET | `/api/student/playlists/:id` | V | `server/playlists.js:83` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| GET | `/api/student/playlists/:id/cover` | V | `server/playlists.js:84` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| GET | `/api/student/playlists/:id/share` | V | `server/playlists.js:135` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| GET | `/api/studio` | S | `server/courses.js:227` | Verified staff context; canonical scope, assignment, projections and scoped metric joins |
| GET | `/api/studio/:courseId` | S | `server/courses.js:281` | Verified staff context; canonical scope, assignment, projections and scoped metric joins |
| GET | `/api/studio/:courseId/lessons/:lessonId/recommendations` | D | `server/courses.js:312` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| GET | `/api/studio/:courseId/lessons/:lessonId/videos` | D | `server/course-videos.js:74` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| GET | `/api/studio/:courseId/roster` | S | `server/courses.js:254` | Verified staff context; canonical scope, assignment, projections and scoped metric joins |
| GET | `/api/studio/:courseId/video-overview` | D | `server/course-videos.js:40` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| GET | `/api/studio/instructors` | D | `server/courses.js:276` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| GET | `/api/videos/course-options` | P | `server/video-library.js:11` | Legacy public/eligible-own scope in results, facets, joins, thumbnails |
| GET | `/api/videos/library` | V | `server/video-library.js:21` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| GET | `/api/videos/library/:videoId` | V | `server/video-library.js:37` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| GET | `/api/youtube/channels` | G | `server/youtube.js:186` | Public provider metadata/search; retain authentication/quota/config rules; no private retrieval |
| GET | `/api/youtube/search` | G | `server/youtube.js:321` | Public provider metadata/search; retain authentication/quota/config rules; no private retrieval |
| GET | `/api/youtube/status` | G | `server/youtube.js:120` | Public provider metadata/search; retain authentication/quota/config rules; no private retrieval |
| GET | `/api/youtube/videos/:id` | G | `server/youtube.js:307` | Public provider metadata/search; retain authentication/quota/config rules; no private retrieval |
| PATCH | `/api/admin/access` | A | `server/admin.js:104` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| PATCH | `/api/admin/demo-payments/:id` | A | `server/demo-payments.js:86` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| PATCH | `/api/admin/settings` | A | `server/admin.js:126` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| PATCH | `/api/admin/users/:id` | A | `server/admin.js:93` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| PATCH | `/api/auth/profile` | G | `server/auth.js:116` | Retain global identity/session/verification and safe health response |
| PATCH | `/api/courses/:courseId/tutor/:messageId` | D | `server/tutor.js:186` | Tagged Tutor mutation/provider path deferred; legacy clear/regenerate/privacy intact |
| PATCH | `/api/me/learning-goal` | G | `server/insights.js:92` | Own global learning preference; no academy privilege |
| PATCH | `/api/student/additional-learning/:id` | V | `server/additional-learning.js:62` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| PATCH | `/api/studio/:courseId/catalog` | D | `server/courses.js:267` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| POST | `/api/admin/announcements` | A | `server/admin.js:139` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| POST | `/api/admin/certificates/:code/revoke` | A | `server/admin.js:86` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| POST | `/api/admin/orders/:id/refund` | A | `server/billing.js:134` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| POST | `/api/admin/users` | A | `server/admin.js:70` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| POST | `/api/admin/youtube-api/test` | A | `server/youtube.js:128` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| POST | `/api/auth/login` | G | `server/auth.js:70` | Retain global identity/session/verification and safe health response |
| POST | `/api/auth/logout` | G | `server/auth.js:86` | Retain global identity/session/verification and safe health response |
| POST | `/api/auth/register` | G | `server/auth.js:58` | Retain global identity/session/verification and safe health response |
| POST | `/api/auth/request-reset` | G | `server/auth.js:92` | Retain global identity/session/verification and safe health response |
| POST | `/api/auth/request-verify` | G | `server/auth.js:92` | Retain global identity/session/verification and safe health response |
| POST | `/api/auth/reset` | G | `server/auth.js:100` | Retain global identity/session/verification and safe health response |
| POST | `/api/auth/verify` | G | `server/auth.js:100` | Retain global identity/session/verification and safe health response |
| POST | `/api/courses/:courseId/checkout` | D | `server/billing.js:55` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| POST | `/api/courses/:courseId/download-package` | F | `server/course-downloads.js:71` | Canonical enrollment/course/asset authorization; scoped history; ZIP/range limits retained |
| POST | `/api/courses/:courseId/enroll` | D | `server/learning.js:69` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| POST | `/api/courses/:courseId/lessons/:lessonId/attempts` | D | `server/learning.js:134` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| POST | `/api/courses/:courseId/lessons/:lessonId/attempts/:attemptId` | D | `server/learning.js:147` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| POST | `/api/courses/:courseId/lessons/:lessonId/complete` | D | `server/learning.js:123` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| POST | `/api/courses/:courseId/lessons/:lessonId/visit` | D | `server/learning.js:102` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| POST | `/api/courses/:courseId/tutor` | D | `server/tutor.js:152` | Tagged Tutor mutation/provider path deferred; legacy clear/regenerate/privacy intact |
| POST | `/api/courses/:courseId/tutor/:messageId/regenerate` | D | `server/tutor.js:169` | Tagged Tutor mutation/provider path deferred; legacy clear/regenerate/privacy intact |
| POST | `/api/courses/:courseId/tutor/conversations` | D | `server/tutor.js:111` | Tagged Tutor mutation/provider path deferred; legacy clear/regenerate/privacy intact |
| POST | `/api/demo-payments` | U | `server/demo-payments.js:43` | Own/global-audience history/notification policy; separate provenance and private-byte access |
| POST | `/api/demo/courses/:courseId/enroll` | D | `server/learning.js:77` | Guard unsupported tagged execution before query side effects; preserve legacy learning/payment/video |
| POST | `/api/me/notifications/read` | U | `server/learning.js:205` | Own/global-audience history/notification policy; separate provenance and private-byte access |
| POST | `/api/me/orders/:id/confirm` | D | `server/billing.js:112` | New tagged write deferred; legacy authenticated/owned path preserved |
| POST | `/api/me/orders/:id/refund-request` | D | `server/billing.js:127` | New tagged write deferred; legacy authenticated/owned path preserved |
| POST | `/api/me/practice` | D | `server/practice.js:86` | New tagged write deferred; legacy authenticated/owned path preserved |
| POST | `/api/me/practice/:id/retry` | D | `server/practice.js:108` | New tagged write deferred; legacy authenticated/owned path preserved |
| POST | `/api/me/practice/:id/submit` | D | `server/practice.js:116` | New tagged write deferred; legacy authenticated/owned path preserved |
| POST | `/api/student/additional-learning` | V | `server/additional-learning.js:30` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| POST | `/api/student/additional-learning/:id/recommendations` | V | `server/additional-learning.js:69` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| POST | `/api/student/playlists` | V | `server/playlists.js:78` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| POST | `/api/student/playlists/:id/duplicate` | V | `server/playlists.js:129` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| POST | `/api/student/playlists/:id/play` | V | `server/playlists.js:140` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| POST | `/api/student/playlists/:id/videos` | V | `server/playlists.js:118` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| POST | `/api/studio` | D | `server/courses.js:348` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| POST | `/api/studio/:courseId/lessons/:lessonId/recommendations` | D | `server/courses.js:313` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| POST | `/api/studio/:courseId/status` | D | `server/courses.js:417` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| POST | `/api/studio/assets` | D | `server/app.js:61`, `server/courses.js:286` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| POST | `/api/studio/curriculum-template` | D | `server/courses.js:142` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| POST | `/api/webhooks/stripe` | W | `server/app.js:47` | Signed callback; preflight stored order/course before fulfillment; no tenant client selector |
| POST | `/api/youtube/videos/:id/tutor` | D | `server/video-tutor.js:11` | Private optional course context guarded; tagged provider execution deferred |
| PUT | `/api/admin/youtube-api` | A | `server/youtube.js:134` | Preserve legitimate legacy authority; exclude/deny tagged teaching/finance; global identity governance gate |
| PUT | `/api/catalog/:courseId/reviews` | D | `server/courses.js:209` | Tagged review write deferred; legacy enrolled-review behavior retained |
| PUT | `/api/student/playlists/:id` | V | `server/playlists.js:110` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| PUT | `/api/student/playlists/:id/reorder` | V | `server/playlists.js:120` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
| PUT | `/api/studio/:courseId` | D | `server/courses.js:356` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| PUT | `/api/studio/:courseId/discovery-settings` | D | `server/course-videos.js:58` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| PUT | `/api/studio/:courseId/lessons/:lessonId/video` | D | `server/courses.js:319` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| PUT | `/api/studio/:courseId/lessons/:lessonId/videos` | D | `server/course-videos.js:79` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| PUT | `/api/studio/:courseId/lessons/:lessonId/videos/order` | D | `server/course-videos.js:113` | Unconverted tagged studio/editor/job execution denied; legacy rules retained |
| PUT | `/api/videos/library/:videoId` | V | `server/video-library.js:45` | Own personal/shared-public data; verify optional private course relation; no tenant backfill |
## 12. Route to helper to native collection/operation matrix

| Route/module family | Helper chain and ownership | Native operations/collections | Required treatment |
|---|---|---|---|
| auth / profile / token routes | identity -> session hash -> active global user; deliver/reset consumes token | users/sessions/tokens findOne/insert/update/delete/findOneAndDelete; limits/audit/notifications upserts | Preserve identity controls and reset/session semantics; never attach default academy |
| catalog/detail/stats/thumbnail/reviews | publicMetrics/instructors/summary; enrolled check and review validator | courses find/aggregate/distinct; enrollments/reviews lookup/group/count/upsert; users name projection; assets bytes | Explicit public domain plus scoped joins; no private published leakage; tagged review mutation deferred |
| studio list/detail/roster | instructorFor -> role/assignment -> courses and learner joins | courses find/count; enrollments aggregate/find; orders aggregate; users names | Selected staff adapter, permission-specific sales DTO, actual named scoped aggregate builders |
| course editor/catalog/status/delete | courseData/courseDetails/validateRecord/setCourseStatus -> assets/staff; scheduleVideoDiscovery | courses insert/findOneAndUpdate/update/delete; assets/user find; linked enrollment/order/review/demo lookups; audit/jobs | Legacy behavior only; tagged writes fail before mutation; optimistic concurrency and linked-record deletion protection retained |
| asset upload | forCourseId -> course.ownerId -> media signature/type/size validation | courses find; assets insert Mongo bytes | Body ID preflight too; no arbitrary owner/tenant binding; tagged upload deferred |
| access/player/lesson/quiz/completion | access -> canonical course/enrollment/lesson; complete -> progress/certificate | courses/users find; enrollments find/update/upsert/positional CAS; activity/notifications | Separate learner context; selected reads; tagged progress/quiz grants deferred, legacy evidence untouched |
| own learning/insights/activity | enrolledCourseIds -> eligible own courses -> practice/Tutor/course joins | enrollments distinct/find; courses/users/reviews joins; practice count; activity/Tutor aggregates; own users learningGoal update | Own multi-academy relation validation; no staff blanket authority or private transcript metrics |
| certificate verify/admin revoke | embedded certificate code in enrollment -> public DTO or privileged operation | enrollments find/findOneAndUpdate; audit/notifications | Preserve code/IDs/revocation; restrict legacy admin tagged targets; public disclosure contract stable |
| billing/session/confirm/refund/webhook | signed provider -> stored order -> course/user -> enrollment | orders find/upsert/update; enrollments grant/revoke; audit/notify | Preserve raw signature/idempotency/refund history; guard non-request helpers; no new merchant flow |
| demo payment submission/admin/sync | grantDemoAccess -> enrollment; app startup sync | demoPayments find/count/upsert/review; courses/users/enrollments; notifications/audit | Preserve legacy simulation only; deny/quarantine tagged before auto-approval/grant; do not introduce new approval engine |
| Tutor all routes | access -> resolveConversation/ensureCurrent -> ask -> retrieve/courseMaterials | tutorConversations find/count/upsert/update; tutor find/insert/update/pipeline anonymization/delete; assets/settings/limits | Selected own reads, strict relation/projection; legacy provider/history/clear privacy preserved; deferred tagged mutations fenced |
| practice | owned/studyScope -> access -> courseMaterials/AI -> newAttempt/result CAS/lease | practiceAttempts find/insert/update/findOneAndUpdate; enrollments/assets/settings/limits | Own-read set; legacy scored/advisory and retry semantics; tagged generation/grading deferred |
| video Tutor | optional body course/lesson -> access -> authorized assets -> public video -> provider | enrollments exam check; settings/assets/provider caches/limits | No private material retrieval before canonical authorization; tagged provider context deferred |
| downloads/offline history | access -> manifest -> scoped assets aggregate -> read -> ZIP -> record | assets aggregate/find Binary; downloadHistory insert/find; limits | Selected tagged access; authorized bytes and history provenance; no remote deletion of offline data |
| course video admin/public | studioLesson/access -> assigned/classify -> cached metadata/batch | courseVideoAssignments find/bulkWrite/upsert/delete; lessonVideoRecommendations find; courses updates | Selected player count builders only; tagged management/recommendation execution deferred |
| recommendation jobs | queueLesson/context hash -> claim lease -> discoverLessonJob -> provider | lessonVideoRecommendations upsert/deleteMany/findOneAndUpdate/update; courses read; assignments; public provider caches | Canonical job/course relation and ownership; guard system entry before provider/write; not covered by request-only middleware |
| YouTube public/admin | settings/apiKey -> quota/cache -> official metadata | settings/limits/youtubeUsage/cache/metadata find/upsert/delete/bulk | Public metadata may remain shared; private course query/job data cannot be inferred from shared cache; global config authority distinct |
| personal library/additional learning/playlists | user-owned IDs/read/shaped; optional enrollment/public course link | studentVideos/studentAdditionalLearning/videoPlaylists find/count/upsert/insert/delete; own enrollments; courses; public metadata | Preserve global personal identity, notes, sharing and IDs; validate association only; do not give instructors these libraries |
| global admin overview/users/access/config/audit/announcements | global admin -> mixed teaching, identity and operational services | users/enrollments/courses/orders/activity/Tutor/demo/settings/audit/announcements; broad aggregate/count/update | Classify deliberate global identity vs legacy teaching boundary; actual tenant rollout held until mixed authority solved |
| startup/seed/maintenance | connect indexes -> sync demo -> video worker; local launcher seeds | indexes + broad user/course/enrollment/job operations | Never invoke against source as an inspection/test trick; guarded test assembly, scripts remain outside tenant rollout |

All 27 runtime collection names in the earlier database classification are accounted for across these flows. New authority collections are proposed trusted adapter targets, not collections created by this review. Every direct helper/aggregate/write must receive the appropriate verified purpose; not every collection should receive tenantId.

## 13. Verification for this planning task

No application tests were rerun, and no native MongoDB test was executed. The prior 23 passing tests remain first-slice synthetic evidence only. This task verifies source registration locations and documentation links/hash preservation; future results must be added only after actual approved execution.

The new plan supplements the existing Phase 1 roadmap; it does not replace approved policies, claim all routes protected, authorize migrations or start Phase 2. Stop for Owner approval.

Final documentation verification: SHA-256 comparison against 183 pre-existing files found only the three intended roadmap/index/testing Markdown updates; no application, test, configuration, environment or dependency file changed and no file was missing. One new plan document was created. All 124 endpoint rows and local documentation links were checked. No database connection, test execution, migration, service restart, gateway operation, Phase 2 or dashboard implementation occurred.
