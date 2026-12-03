# EduNex Enterprise LMS — Phase 2 Implementation Proposal

Date: 24 November 2026 (Asia/Karachi).
Status: PROPOSAL ONLY — implementation, tests, database operations and deployment are not authorized by this document.
Project: `C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms` — one institutional LMS.

## 1. Approval record and scope

The Owner explicitly approved **conditional Phase 1 closure based on reviewed retained evidence**. This approval is not production security certification or deployment authorization. It authorizes the present Phase 2 planning task only. The Phase 1 closure review and original implementation report remain unchanged.

This proposal designs independent approvals, approval-bound execution and durable evidence for existing sensitive LMS actions. Existing Admin, Instructor and Student workflows, identities, course/lesson IDs, enrollments, sessions, progress, certificates, payments, Tutor and YouTube remain the foundation.

Excluded: SaaS, tenants, memberships, academy activation, subscriptions/billing, organization ownership migration, new live grants or roles, Independent Review Committee activation, emergency override, live provider/configuration changes, deployment and historical event replay. Dormant tenancy code is neither activated nor deleted. No incomplete P1-C code is reused.

Recommendations are explicitly proposals requiring approval. No named Owner account, approver, price, financial threshold, retention duration, authentication method or production topology is invented.

## 2. Verified starting point and inspected evidence

Read-only inspection covered:

- `docs/EDUNEX_ENTERPRISE_LMS_PHASE_1_IMPLEMENTATION.md` and `docs/EDUNEX_PHASE_1_FINAL_CLOSURE_REVIEW.md`.
- Single-platform revised governance, RBAC/ABAC, role matrix, database impact and implementation roadmap under `docs/enterprise-lms-single-platform/`.
- `server/authorization/registry.js`, `authorize.js`, active route/service seams in `server/app.js`, `auth.js`, `admin.js`, `courses.js`, `learning.js`, `billing.js`, `demo-payments.js`, `ai-course-creator.js`, and audit/notification helpers in `db.js`.
- Existing frontend route/layout/context/API seams and Admin/Instructor consumers; existing disposable Mongo harness and transaction-test limitation recorded in closure review.

Verified source facts:

1. Three-role compatibility bundles exist. They are not a named privileged-grant registry. `auth.js:39` remains a legacy role gate; fine-grained checks cover selected reads.
2. Administrative business writes and audit inserts are separate operations. `db.js:82` is an ordinary audit insert; `courses.js:419–423` and `admin.js:101–106` demonstrate the H2 boundary.
3. Course publication remains behind the admin gate (`courses.js:427`), without a separately verified independent approval (H1).
4. Refund submission at `billing.js:141–151` invokes the provider outside MongoDB. Payment webhook paths use upserted audit records (`billing.js:111`); converting the whole existing audit collection directly to insert-only would break that behavior.
5. AI submission already delegates to `setCourseStatus` (`ai-course-creator.js:258`). A new approval gate must cover that shared service and preserve AI draft/review semantics.
6. Instructor components assume complete metrics/roster fields; future restrictions need field-aware rendering.
7. The retained 122 passed / 0 failed / 1 skipped result is historical Phase 1 evidence. No test or build was run for this planning task. The skipped transaction case is an empty placeholder, not implemented commit/abort/retry coverage.

No existing database, account, service, environment value or live provider was inspected or modified. Actual topology, database privilege configuration, available independent approvers and archive infrastructure remain unverified.

## 3. Proposed Phase 2 deliverable and boundaries

Deliver in separately reviewable packages. Approval of this proposal must identify which package is authorized; it must not imply permission to activate real principals, initialize existing MongoDB, change billing or deploy.

- **P2-A: pure governance core, evidence design and isolated test infrastructure.** Code registry, lifecycle, binding, repositories and synthetic principals; disposable replica tests and cleanup hardening. No ordinary LMS route enforcement or real grants.
- **P2-B: selected internal sensitive-action integration in isolated staging.** Start with course publication and existing account-role/status changes, then explicit enrollment-access/certificate/settings families if separately included. Add minimal approval UI inside existing Admin navigation; preserve all routine learning and authoring. No live activation.
- **P2-C: completion of action coverage and field-aware compatibility.** Add approved remaining internal lanes and restricted UI behavior. Financial reporting classification is read-only and separately bounded. Real refunds, financial settings, personal export/deletion and privileged grant issuance remain individually gated work packages, not incidental additions.
- **P2-D: audit anchoring and operational readiness.** Verify independent checkpoint/retention/recovery and a release rehearsal on approved isolated infrastructure. Production credentials, roles, database/index changes, services and rollout need separate authorization.

H1 cannot be marked globally closed while a sensitive legacy route/service bypass remains. H2 cannot be marked closed merely because a hash chain or local outbox exists. Packages can be accepted with explicit residual scope; no blanket enterprise-security claim.

## 4. Platform Owner and authority boundaries

Platform Owner is an institutional governance principal, **not** a value assignable through `users.role` or an ordinary role-management screen. Existing `admin` users do not become Owner or Super Admin.

| Authority | Permitted proposed responsibility | Explicit boundary |
|---|---|---|
| Platform Owner | Approve governance policy, named privileged operator ceilings, independent approvers, recovery/succession, audit retention and release decisions | No automatic right to private Tutor conversations/student secrets; cannot self-approve its own privileged proposal; no bypass of technical prerequisites |
| Super Admin | Bounded institutional operation under an explicit named, expiring/revocable grant; request sensitive actions and perform assigned duties | Cannot grant itself authority, edit Owner identity, redefine policy/retention, approve its own request or treat the role name as unlimited authority |
| Existing LMS Admin | Preserve current institutional course/user operations under the compatibility adapter; become a requester/executor for specifically approved protected actions | No automatic Super Admin grant, approver status or global access expansion. Protected legacy paths eventually require the same approved command contract |
| Technical Admin candidate | Approved routine diagnostics within a defined ceiling | No emergency override, live financial action, broad export/deletion, permanent grant or deployment authority by implication |
| Instructor / Student | Existing assigned teaching and self-learning authority | No approval/grant authority inferred from ownership or paid enrollment |
| Designated approver | One named lane and action/resource ceiling, current validity and authentication strength | Role label alone is insufficient; no requester/recipient/executor conflict, no delegation outside an approved ceiling |
| Auditor | Redacted evidence read/verification under separate authorization | Cannot rewrite events, execute approvals or read unrelated student content |

Recommended bootstrap: Owner supplies a separately reviewed named-principal/independent-approver manifest, identity-verification evidence and recovery/successor procedure. Validate it off the public registration path; record a signed bootstrap event before any authority becomes effective. No fixed-email shortcut, frontend flag, automatic seeder or default superuser. Exact people, evidence storage, key custody and activation procedure require separate approval.

A single Owner who requests a privileged change still needs a different authorized decision-maker. If no independent approver exists, the protected action stays pending/denied. No committee or emergency exception is invented to solve staffing gaps. Current account IDs and `users.role` remain unchanged; later supplemental capabilities must not replace the global identity or revoke student learning by role conversion.

## 5. Independent approval lanes and conflict rules

The following is a recommended policy matrix, not activated permission assignments. No financial thresholds or expiration durations are assumed.

| Lane / action | Requester | Independent decision authority | Execution and exclusions |
|---|---|---|---|
| Governance: named privileged grant or ceiling | Authorized governance operator; target cannot decide | Owner-authorized independent governance principal; an Owner-requested action requires a different eligible principal | Exact subject/capabilities/scope/expiry bound. Issuance/revocation implementation and real grants separately approved |
| Academic: publication / selected certificate revocation | Existing authorized course operator; Instructor can submit its owned AI draft for review | Named academic approver, neither requester nor material course author nor beneficiary | Existing course validation/status transitions and assigned resource access retained; no AI auto-publication |
| Account administration: student/instructor role/status | Existing authorized LMS Admin | Named institutional/security approver, distinct from requester and affected account | No new admin promotion, session algorithm replacement or blanket role backfill |
| Learning access grant/revoke | Authorized institutional operator | Independent academic/access approver | Exact learner/course/source/current-state binding; preserve paid-access and progress rules; no re-enrollment conversion as metadata backfill |
| Finance: refund authorization | Student retains own refund-request flow; assigned finance operator prepares exact intent | Independent finance approver within Owner-approved ceiling | Provider execution, amount/currency and idempotency separately scoped. No live provider call during initial package |
| Financial configuration | Explicit finance/security operator | Owner-authorized independent governance decision | Secrets outside approval payload; no payment credential or routing change in P2-A/B |
| Security policy / privileged configuration | Authorized security operator | Owner/independent named governance approver | Versioned policy, step-up, rollback and current-ceiling checks; no Technical Admin bypass |
| Privacy: student export | Purpose-authorized operator | Independent privacy/data steward within Owner-approved policy | Exact fields, resources, recipient, download lifetime; private Tutor is excluded by default; new export feature deferred |
| Privacy: deletion | Verified subject request or authorized retention operator | Independent approved privacy/governance authority | Category/hold/backup manifest, irreversible-operation approval; deletion execution excluded from initial package |

Mandatory rules:

- Compare stable global user IDs, not role labels; a person with two roles is still one person. Linked-account conflicts require identity evidence review, not a claim that different IDs guarantee different humans.
- Approver must differ from requester, affected privileged-grant recipient and designated executor. For publication also exclude material author/editor on the approved revision. Requester may execute only after independent approval and current execution authority.
- Decisions require current lane permission, scope, ceiling, valid principal/grant revision and step-up. No owner/admin wildcard or union can bypass conflicts or explicit deny.
- Recommend one independent decision for ordinary academic/account actions and a separate Owner-governance decision plus independent lane decision for grant/security/irreversible operations. Required quorum per action is pending Owner decision. The engine must enforce the approved rule, never silently downgrade it.
- No delegated substitute unless explicitly authorized, bounded and independently evidenced. Approver revocation before execution invalidates readiness.
- Rejection requires a safe reason; expiry/revocation are explicit terminal events. Editing/resubmission creates a new revision/request requiring fresh decisions.
- Urgent security restriction/recovery and voluntary self-revocation policy are unresolved. They must not be implemented as a hidden emergency bypass.

## 6. Central registry, data model and authorization

One versioned code registry defines each action: stable action ID, handler version, allowed requester/executor permissions, target type, canonical input schema, reference/ownership predicates, immutable-field and post-state obligations, approved lane/quorum, authentication strength, resource/policy version, expiry/retry rules and audit schema. Unknown action, missing private-route classification or missing obligation fails closed in governed entry points.

Examples proposed: `courses.publish`, `users.role.change`, `users.status.change`, `enrollments.access.change`, `certificates.revoke`, `settings.ai.change`, `refunds.execute`, `roles.assign`, `security.policy.change`. Defining a future action does not register an executable handler or enable it. Each handler is explicitly allowlisted; no arbitrary collection name, Mongo operator, URL, script or function name can be supplied by a request.

Reuse the Phase 1 evaluator and inclusion DTOs. Keep a deliberate compatibility adapter for old workflows; new governed entry points require an issued current context and must not fall back silently to the full legacy bundle. Effective access is constrained by explicit role ceilings, current resource assignment, denials and obligations. Supplemental grants cannot blindly union into authority; define conflicting contexts and strongest authentication/approval requirements before their introduction.

### Proposed logical records — no collection creation authorized

| Record | Minimum fields / indexes | Compatibility and storage decision |
|---|---|---|
| `governancePrincipals` | Stable ID, existing userId, kind (Owner or designated authority), status/revision, bounded delegation/evidence reference, validity; unique active identity/kind subject to approved policy; user/status lookup | Separate governance identity, not `users.role`; no real entries without bootstrap approval |
| `accessGrants` (conditional) | Existing userId, exact capability ceiling/scope, status/revision, validity, approval/evidence IDs; user/status/expiry and approval uniqueness | One single-LMS grant registry only when issuance is authorized; do not activate/reuse SaaS grant semantics or create parallel registries |
| `approvalRequests` | Action/schema/handler/policy version, target ID, canonical redacted payload/reference, digest, expected resource state, requester/beneficiaries/executor, lane/quorum, decisions or event references, state/revision, validity, execution key/result | Additive records; unique scoped request-idempotency key, queue/status/time and requester/target indexes; no TTL deletion of decisions or evidence |
| `governanceEvents` | Stable event/command IDs, stream ID/sequence, actor/action/resource, request/decision/execution IDs, policy versions, safe outcome, previous hash/current hash, event schema version | New append-only evidence store justified by existing mutable/upsert audit callbacks. Unique event ID and stream/sequence; approval/resource/time indexes. Preserve legacy `audit` unmodified and readable |
| `governanceHeads` | Stream ID, last sequence/hash, checkpoint cursor; unique stream ID | Transactional compare-and-set sequencing metadata, never a mutable substitute for evidence; per-stream design avoids one global write bottleneck |
| `governanceOutbox` | Stable delivery/event ID, type, immutable evidence digest/reference, status/lease/attempts/nextAttemptAt, checkpoint receipt; unique destination/event and bounded ready-queue index | Needed for retryable independent archival/notifications, not for making a non-atomic business write atomic. No provider-payment intent type activated initially |

Prefer embedding bounded lane decisions and the single execution claim in `approvalRequests` to avoid redundant decision/execution collections. Bound request size and approver count; immutable events retain history. Execution result contains minimal identifiers, not user secrets. If future grant revocation requires an authority-fence record, justify that minimal addition before implementation rather than silently modifying all user records.

All indexes are proposed only. Existing users, course schema, embedded lessons/quiz attempts/certificate snapshots and order/enrollment uniqueness remain. No tenantId, default organization, subscription model or data association is needed. No backfilled historic approval or rewritten audit chain is permitted.

## 7. Approval registry lifecycle and bound execution

Proposed states: `submitted -> approved | rejected | expired | revoked`; `approved -> executing -> succeeded | failed | reconciliation_required`. Pending multi-decision requests remain submitted. Explicit compare-and-set revisions prevent contradictory transitions. A rejected or payload-edited request does not reuse prior decisions.

### Request and decision

1. Existing identity verifies the current active account; governed context additionally verifies designated authority and step-up requirements. Never accept client `approvedBy`, role, permissions or principal identity.
2. Parse the action-specific input once, validate canonical IDs and references, check requester access/ownership, and produce a preview using current authoritative records.
3. Create a deterministic canonical envelope containing action/target/environment, permitted exact changes, subject/executor IDs, expected resource state, policy/handler version, expiry and lane/quorum. Reject unknown fields, duplicate semantic keys and ambiguous numbers. Normalize dates and use integer currency minor units. Hash versioned canonical bytes; never hash arbitrary JS object order.
4. Persist request plus submission evidence atomically; scoped idempotency returns the same request for identical inputs and rejects a reused key with different digest. No business mutation occurs yet.
5. Reviewer sees exactly the human-readable action, before/after material and digest-bound resource version that execution will use. Reject/redact free text; no password/card/token/provider-key or private chat bodies in review storage.
6. Record each independent decision with current authority/authentication evidence, reason, request revision/digest and validity. Quorum completion changes readiness atomically with its evidence. Requested expiry/threshold overrides from the browser are not policy.

### Internal database execution

1. Resolve current actor, independent approver(s), action policy, resource state/assignment and expiration at execution time; deny revoked/disabled/stale authority.
2. In a tested transaction on one trusted client/session, claim the approved request using expected state/revision, unused execution key and exact digest. Prevent simultaneous consumers.
3. Validate merged post-state and immutable references, then mutate the original target with an expected-state predicate. Do not regenerate original IDs or re-run enrollment/payment fulfillment to add governance metadata.
4. In that same transaction write execution result, ordered evidence event/head and required outbox rows. If evidence/outbox persistence fails, abort business change and claim. Return success only after commit.
5. A duplicate returns the recorded same authorized outcome. A mismatched payload, expired approval, changed target, revoked approver or policy revision requires a new review; never silently refresh approval.

Concurrency requirement: snapshot reads alone do not eliminate a revocation race. All future authority-changing operations must participate in a common revision/fence contract; execution must acquire/check the same authority fence so a concurrent revoke/change conflicts and retries or denies. Specify fence fields and transactional write behavior before P2-B. Out-of-band database writes remain an operational trust boundary and cannot be defeated by application RBAC alone. Resource CAS must handle legacy missing revisions without a blanket backfill: compare the authoritative material fields/updatedAt and add an optional revision only on an approved new mutation.

Transaction callback retries reuse precomputed command/event IDs and deterministic writes. Do not perform email, provider requests, filesystem checkpoints or arbitrary side effects inside retried callbacks. Distinguish an aborted unit (nothing committed) from an unknown commit outcome (look up stable execution key before retry); never reset an uncertain consumed approval blindly. Retry counts/deadlines come from approved bounded operational policy.

### External actions and asynchronous jobs

MongoDB cannot atomically commit an external refund, email or archive write. Persist an approved intent/evidence/outbox atomically first; deliver at least once using a stable idempotency key and verify/reconcile the result. External acceptance does not mean a confirmed refund. A crash after provider acceptance must resume reconciliation rather than issue another refund. Human rejection/revocation after an irreversible external acceptance records the real outcome; it cannot pretend the money movement was rolled back.

Existing signed payment callbacks remain narrowly authenticated system events, not interactive Super Admin actions. Do not demand human approval for each callback or replay old events. Financial adapter changes require their own package and provider fixtures; no real calls/configuration authorized here. Background execution revalidates authority/resource/policy rather than trusting serialized user flags, and never exceeds the approved intent. Notifications are delivered from committed outbox entries and contain minimum recipient-specific details.

## 8. Durable, tamper-evident audit — H2 remediation

### Evidence architecture

Retain legacy `audit` and its existing reader/DTO. New governed commands write `governanceEvents` with an atomic request/action/evidence boundary. Present legacy and governed events through a compatible reader, explicitly labeling assurance provenance. Never claim old mutable records were retroactively immutable.

Reason for a separate store: `billing.js:111` updates/upserts existing audit events; enforcing insert-only on that collection now risks payment compatibility. This is a documented minimal exception to the earlier reuse preference. It creates one governed evidence stream, not duplicate history for every subsystem. The eventual adapter can emit idempotent evidence for legacy events under a separately reviewed integration; cross-store dual writes alone are not H2 closure.

Canonical event hashing includes schema version, stream ID/sequence, prior hash, stable event ID, actor/action/resource, request/decision/result digest and server timestamp. Use per-stream sequence uniqueness and transactional head CAS; the verifier checks continuity and hashes. Periodically create signed checkpoint manifests covering stream heads/event counts/ranges and anchor them in independently administered retention-controlled storage. Signing/export authority must be separate from the application DB writer; no signing secret in application logs, source or frontend.

A database-only hash chain cannot prevent a database operator rewriting both history and head, or deleting the tail. External protected checkpoints detect inconsistency/truncation up to the latest anchored range; post-checkpoint exposure is bounded by the approved maximum anchor age. A compromised application can still submit false-but-well-formed events; authentication evidence, independent approvals and monitoring reduce this risk without eliminating it.

### Durability and failure semantics

- Sensitive governed mutation requires an available transaction-capable store and durable configured write concern. If atomic evidence cannot commit, deny the sensitive mutation. Do not silently fall back to best-effort audit on standalone MongoDB.
- Storage topology/write concern must be verified in disposable staging before rollout. One-node replica tests prove transaction mechanics, not majority durability under node loss or failover.
- Outbox export is retryable/idempotent. Checkpoint receipt includes sequence/digest/version and is independently verifiable. Lost acknowledgments cannot create conflicting anchors.
- Monitor oldest unanchored age, export backlog, invalid signatures/hash gaps and transaction failures. Owner must approve freshness/backlog limits and response policy. Recommendation: pause new governed sensitive actions when approved evidence-health limits are exceeded, while preserving normal learner access and safe reads.
- Unavailable audit storage during rejection/request changes must not report a successful decision without its evidence. Operational diagnostics are redacted and are not a substitute for committed governance evidence.
- Database custom roles should allow evidence insert/read only to the appropriate service; head/outbox update authority is separate and tightly scoped. Reviewer/executor never receive raw evidence delete/update rights. Deployment and database-role changes are separately approved operational work.
- Archive retention/holds, key custody/rotation, restore and independent verifier runbook require approval. No TTL deletion of approval/evidence history. Minimize personal data and use pseudonymous references where useful; retention conflicts must be reviewed before content is persisted permanently.

H2 acceptance requires failure-injection evidence for no partial business/evidence commit, external-anchor verification including tamper/truncation detection, archive recovery and monitored outage behavior. Local unit hashes alone are insufficient.

## 9. Route/service integration and compatibility contracts

All listed current paths are verified existing endpoints. Proposed governance paths below are clearly new and do not exist yet.

| Existing endpoint / seam | Proposed integration | Preservation / gate |
|---|---|---|
| `POST /api/studio/:courseId/status`; `setCourseStatus()` | Register publish/reject/unpublish/archive as distinct policy actions; first bounded handler is publish. All future protected callers must supply a server-issued execution context | Preserve status-transition/content checks, optimistic concurrency, IDs and course queue semantics; do not require publication approval merely to save a draft |
| AI `POST /api/instructor/ai-course/drafts/:id/submit` | Preserve owned draft submission to review; the inspected router base is `/instructor/ai-course`. Do not treat submission as publication or accept a public execution token | Keep original AI generation/YouTube provider logic and review workflow |
| `PATCH /api/admin/users/:id` | Bind exact supported role/status/name changes, current target and independent account lane | Existing account IDs and supported student/instructor transitions retained; no promotion to admin/Super Admin. Disabled-session behavior retained |
| `POST /api/admin/users` | Plan separate staff-provisioning decision. No password in approvals; use a reviewed credential invitation/secret-handling design before enforcement | Initial P2-B must not silently break account creation or store credential-bearing payloads; unresolved scope explicitly blocks this family |
| `PATCH /api/admin/access` | Exact learner/course/access decision; validate entitlement and original record before command | No source conversion, progress/certificate reset, payment replay or new enrollment merely for governance metadata |
| `POST /api/admin/certificates/:code/revoke` | Explicit academic/records action with reason, certificate version and evidence | Original certificate code and public verification semantics preserved |
| `PATCH /api/admin/settings` | Scope actual AI limit/provider/cost fields; do not label as blanket financial configuration authority | Existing UI/functionality retained; permission/privacy review for cost fields; no environment/provider-key edit |
| `POST /api/me/orders/:id/refund-request` | Ordinary student's own request remains; audit assurance upgrade separately designed | No new human gate before submitting own request |
| `POST /api/admin/orders/:id/refund` | Deferred finance package: approved intent then provider-idempotent execution/reconciliation | Existing provider/callback/access logic unchanged in P2-A/B; H1 residual explicitly remains until authorized integration |
| `PATCH /api/admin/demo-payments/:id` | Deferred specific simulated-access decision package; no real revenue classification | Keep demo labels, own record scope and current enrollment behavior; no conflation with live refund/subscription |
| `GET /api/admin/audit` | Backward-compatible redacted legacy reader; new evidence query via separate approved endpoint if needed | Existing array/field contract retained; no private learning content added |
| Identity, Tutor, player, checkout, previews, progress, quizzes, certificates, notifications | Routine existing authorized workflows; no manual approval requirement | Maintain current role/resource checks, paths and DTOs; no frontend role claims as authority |

Proposed new API family (subject to approval): `/api/admin/governance/requests` (POST/GET); `/:id` (GET); `/:id/decision` (POST); `/:id/revoke` (POST); `/:id/execute` (POST); `/api/admin/governance/evidence` (GET). Canonical IDs, pagination, minimum DTOs, purpose/resource permissions, throttling and safe errors are mandatory. A GET must not execute/expire resources through business side effects. No arbitrary command body reaches MongoDB. Status codes proposed: 403 unauthorized, 409 stale/conflict, 422 approval-required with safe request guidance, 503 unavailable durability. Final error contract needs UI/backward-compatibility review; do not repurpose an existing success response as a pending approval silently.

Preservation and intentional behavior change must be distinguished: protected sensitive actions gain an independent step after an explicitly approved cutover. Their abilities/UI remain, but bypassing approval does not remain a compatibility requirement. Routine legacy flows remain unchanged. Do not run mixed-version instances where an old service/helper still permits direct sensitive execution. Staging-only observe/evaluate mode may aid comparison, but it is not enforcement or an H1 fix, and must not be a production bypass toggle.

## 10. H1/H2 and M1–M6 remediation roadmap

| Finding | Proposed package / remediation | Required evidence before finding closure | Residual/dependency |
|---|---|---|---|
| H1 sensitive administration lacks approval | P2-A policy/lifecycle; P2-B selected route + shared service gates; P2-C remaining action-family coverage | Every protected entry/helper denies absent/changed/stale/self-approved authorization; independent decisions and current resource checks verified by HTTP and service tests | Unintegrated finance/provisioning/export/deletion remains explicitly open; no global closure from an Approval Center UI |
| H2 evidence can be lost/tampered | P2-A atomic business/approval/evidence/outbox unit; P2-D independent anchors/recovery and privilege separation | Abort leaves no partial effects; commit returns durable result; tamper/deletion/truncation/anchor outage detected; restored evidence verifies | Legacy audit remains legacy assurance; deployment privileges/archive not assumed |
| M1 partial permission integration | P2-A action catalogue/mandatory context; P2-B route/service ownership obligations; P2-C full manifest | Direct handlers/jobs cannot bypass obligations; unknown action denies; restricted grant cannot inherit full legacy admin bundle | Full route coverage review precedes future roles/grants; no generic permission-union implementation |
| M2 finance classification | P2-C separately approved read-only reporting package | Mixed live/provider-test/demo/unknown/currency/refund fixtures; confirmed gross/refund/net distinct | No source-of-funds backfill or live billing/refund change; old records remain unknown without verifiable evidence |
| M3 restricted UI assumes fields | P2-B approval UX and P2-C permission-aware existing consumers | Restricted directory/progress/assessment screens render without errors, fake zeros or unauthorized fields; three legacy dashboards unchanged | No production restricted grants before UI tests and authorization review |
| M4 IDs/nested/proxy coverage | P2-A per-action schema/reference validation; P2-C authorized compatibility census and proxy fixtures | Canonical resource IDs bind request/decision/execution; encoded/duplicate/nested selectors deny; supported old URLs pass | Existing database census needs separate read-only access approval; no ID rewrite |
| M5 cleanup finalization | P2-A owned-process harness hardening | Missing/wrong marker refuses drop; injected receipt/drop/close failures finalize only owned handles and preserve diagnostics | No old directory cleanup, existing service termination or ambiguous DB deletion |
| M6 transaction/operational evidence | P2-A actual replica tests; P2-B browser checks; P2-D auth/archive/restore/proxy review | Explicit commit/abort/retry/unknown-commit/failure assertions; independently checked evidence; privileged-auth and operational signoff | Single-node fixture is not production HA; no blanket certification from unit tests |

## 11. Exact affected-file proposal

These are proposed paths, not a changed-file inventory. No implementation file is created now. New names may only change through a reviewed plan revision. No dependency/package/configuration change is currently proposed.

### Existing source files, by package

| Exact existing path | Proposed function/seam change | Package |
|---|---|---|
| `server/authorization/registry.js` | Define explicit governed capability vocabulary and ceilings; retain three compatibility bundles | A |
| `server/authorization/authorize.js` | Add strict governed-context requirement/obligations; preserve explicit legacy adapter for untargeted workflows | A/B |
| `server/authorization/identifiers.js` | Reuse canonical IDs; action-specific selectors live in governance validation; modify only for a proven compatible gap | A conditional |
| `server/authorization/projections.js` | Minimum actor/approver/evidence view projections; keep credential selection isolated | A |
| `server/app.js` | Mount approved governance router after actual identity/context; retain raw callback ordering, error and unrelated routers | B |
| `server/auth.js` | Additional governed step-up/session binding seam after method approved; preserve password/session/reset semantics | B conditional on authentication decision |
| `server/admin.js` | Delegate approved account/access/certificate/settings commands; preserve audit/directory DTOs and existing read gates | B/C, action-by-action |
| `server/courses.js` | `setCourseStatus` and status route consume issued command context for approved transitions; post-state/CAS validation and post-commit work | B |
| `server/ai-course-creator.js` | Existing submit-to-review call retains ownership and review semantics; adapt internal service signature only if required | B |
| `server/db.js` | Keep legacy `audit()` contract; expose explicit session-aware adapter seams only where needed. Do not silently change connection/startup behavior | A/B conditional |
| `server/test-support/isolated-mongo.js` | Owned-handle failure-safe finalization; retain standalone behavior for existing tests | A |
| `src/routes/AppRoutes.jsx` | Add permission-protected approval page within existing Admin workspace; keep existing role routes | B |
| `src/layouts/WorkspaceLayout.jsx` | Add minimum Approval Requests navigation for approved capabilities, with no new dashboard | B |
| `src/context/AppContext.jsx` | Read server-issued safe capability/step-up DTO if approved; no frontend authority or user-role rewriting | B |
| `src/services/api.js` | Preserve error status and safe approval-required/request-reference metadata; keep existing API signature | B |
| `src/pages/admin/Admin.jsx` | `Moderation` requests publication and displays approved result/status; preserve course editor and `Audit` legacy display | B |
| `src/pages/admin/UsersAdmin.jsx` | Role/status protected-change request/review state; preserve current directory and untouched account creation until its lane approved | B |
| `src/pages/admin/CertificatesAdmin.jsx` | Revoke via approved exact certificate command, if this family is included | B/C optional |
| `src/pages/admin/PlatformSettings.jsx` | Approval preview for exact approved AI configuration fields only | C optional |
| `src/pages/instructor/InstructorOverview.jsx` | Conditional fields for directory/progress/assessment/sales; no fake zero substitutes | C |
| `src/pages/admin/Reports.jsx` | Separate verified-live/test/demo/unknown and per-currency reporting DTO when approved | C finance-read package |
| `src/styles/workspaces.css` | Reuse existing layout styles; minimal approval states/table affordances only | B if needed |
| `server/billing.js` | Future refund intent/transaction/evidence seam and verified classification metadata reads; preserve callback contract and provider idempotency | Deferred finance package, not A/B |
| `server/demo-payments.js` | Future simulated access-approval evidence integration, if separately authorized | Deferred access/payment package |

`server/learning.js`, `course-models.js`, Tutor/provider/YouTube modules, existing AI generation/media logic, package files, environment/configuration, seeders and launchers are preservation targets, not planned implementation changes. If a shared helper requires changing them, stop and revise the affected package with evidence first. All existing tests remain; additions must not weaken assertions. No `server/tenancy/*` implementation work is proposed.

### Proposed new source/test paths

| Exact proposed path | Responsibility |
|---|---|
| `server/governance/registry.js` | Single-LMS action schemas/policy obligations and handler allowlist |
| `server/governance/authority.js` | Named principal/lane/current revision/auth-strength evaluation; synthetic adapters until issuance approved |
| `server/governance/canonical.js` | Deterministic envelope/event bytes and digest validation |
| `server/governance/models.js` | Proposed additive record validation/index declarations; no implicit collection/index creation |
| `server/governance/repository.js` | Explicit client/session-bound repository; CAS, unique idempotency and projection rules |
| `server/governance/approvals.js` | Request/independent decision/expiry/revocation lifecycle |
| `server/governance/execution.js` | Approved internal transaction orchestration, retry/result reconciliation and obligations |
| `server/governance/handlers.js` | Explicit selected existing-domain command adapters, starting with publication/account changes |
| `server/governance/audit.js` | Immutable event builder and atomic append/head contract; no legacy event rewriting |
| `server/governance/outbox.js` | Durable idempotent notification/archive delivery and evidence-health state |
| `server/governance/checkpoints.js` | Independent signer/archive interfaces and verifier; fixture implementations first |
| `server/governance/routes.js` | Authorized paginated minimum request/decision/execution/evidence APIs |
| `server/test-support/isolated-replica.js` | Newly owned loopback replica fixture, marker/handles/receipts and bounded failpoints |
| `server/lms-governance.test.js` | Pure action/authority/lifecycle/binding/projection/conflict tests |
| `server/lms-governance-mongo.test.js` | Native replica transactions, CAS/retry/revocation/idempotency and cleanup failure tests |
| `server/lms-governance-http.test.js` | Actual Express legacy-route and proposed governance API integration/IDOR tests |
| `server/lms-audit-integrity.test.js` | Evidence hash/checkpoint/tamper/restore/outage/delivery tests |
| `src/pages/admin/ApprovalRequests.jsx` | Minimal request/independent-review/execute UI within existing dashboard |

No new browser test dependency is presumed. Use an already available authorized browser/testing mechanism for later verification; any new framework/dependency requires a separately approved change. Automated server tests can remain Node's current test runner; no tests are run by this proposal.

Documentation for future implementation: create a separate package implementation/evidence report; do not overwrite Phase 1 approval/closure or historical architecture records. Update the current architecture only when an approved implementation actually changes it, with a reviewed documentation diff.

## 12. Package tasks, dependencies, acceptance and rollback

| Package / complexity | Tasks and dependencies | Acceptance evidence | Rollback boundary |
|---|---|---|---|
| P2-A1 governance core — High | Approve authority/action/state schemas, no-self-approval, canonical envelope, session ownership and policy versioning. Pure/synthetic adapters only | Unit matrix all allow/deny obligations; no new current role/grant/route activation; secrets excluded | Reverse only hash-proven package source additions; preserve test/evidence; no DB rollback |
| P2-A2 isolated durability — High | Separate disposable replica/failpoint authorization; trusted repositories, atomic event/claim/outbox writes, cleanup finalization and checkpoint fixtures | Actual native commit/abort/retry/unknown commit/failure, marker refusal, tamper/truncation tests; no standalone downgrade | Stop owned test workers using proved handles; do not delete ambiguous DBs. Retain diagnostics/receipts |
| P2-B selected route/UI integration — High | A1/A2, named lane/step-up design, service-entry manifest, action cutover contract and real HTTP/browser verification approval | Publication and selected account commands cannot bypass approval via old API/helper; unrelated role workflows pass; no real role activation | Quiesce governed writes, reconcile claimed work; disable new entry points without reopening old sensitive bypass; task-diff reversal only after review |
| P2-C remaining policy/compatibility — High | Explicit family scope for access/certificate/settings; M1/M3/M4 expansion; separately approved M2 reporting | Coverage manifest and restricted-field UI; currency/source/refund fixtures; old IDs/learning/payment invariants remain | Preserve requests/events; revert only approved adapters/read DTOs coherently, never learner/payment records |
| P2-D operational evidence — High, infrastructure dependent | Independent archive/signing/retention design, credentials/topology approvals, snapshot/restore/role pilot plan | Protected checkpoints, recovery verification, outage/backlog behavior and staged rollback demonstrated; independent review | Halt new governed writes, retain evidence/pending intents, reconcile external effects. No database restore over intervening learning/payments |

No delivery-date or staffing estimate is invented. Independent reviewer availability, database topology, secret-management/signing/retention facilities and strong authentication are external dependencies; their absence blocks the relevant acceptance gate, not permission to weaken it.

## 13. Proposed security, transaction and regression test matrix

All cases below are planned, **not executed**. Future evidence must state actual passed/failed/skipped/blocked counts, exact commands/environment, source hashes and cleanup receipts. The Phase 1 122/0/1 count cannot be reused as a Phase 2 result.

| Area | Positive case | Negative/failure case and required assertion |
|---|---|---|
| Identity / authority | Current authenticated assigned requester and distinct named approver | Frontend role/approvedBy forgery, missing issued context, unknown action or stale/revoked/disabled identity denies |
| Owner / Super Admin | Named bounded principal under approved ceiling | Existing admin login cannot infer Owner/Super Admin; target cannot approve its grant; same person under two labels fails conflict policy |
| Independent lanes | Eligible academic approver approves exact publication | Finance approver cannot publish without lane; author/requester/executor self-approval and absent quorum deny |
| Canonical binding | Same normalized action/IDs/payload/version produces one digest | Encoded/double IDs, duplicate query keys, nested NoSQL input, unexpected changes, amount/currency/environment/resource swap deny |
| Request lifecycle | Independent valid quorum then one execution | Rejected/expired/revoked/edited request cannot execute; old decision on resubmission invalid |
| Current authorization | Current resource/approver authority at claim and commit fence | Concurrent disable/revoke/reassignment/policy change causes conflict/retry/denial, not stale privileged mutation |
| Context boundaries | Same client/session repository writes approved target | Wrong/ended session or rebound DB rejects before write; no raw generic update/collection API |
| Transactions | Commit mutation + request outcome + event/head + outbox together | Failure at each write aborts everything; no consumed approval without outcome/evidence; no standalone best-effort fallback |
| Concurrency / retry | Two callers with same execution key observe same result | Double spend/execution, duplicate decisions/events, transient errors and unknown commit cannot repeat action; retries bounded |
| Hash/anchors | Valid stream and independent signed checkpoint verifies | Changed/deleted/reordered event, replaced head, missing tail relative to anchor, bad key/signature and anchor rollback detected |
| Durability/outage | Event delivery retries idempotently and checkpoint acknowledgment persists | Export timeout/ack loss/backlog/anchor-age violation triggers approved health policy; no lost evidence or false success |
| Audit privacy | Reviewer sees minimum resource/action/outcome details | Password/session/provider key/card/chat data omitted; unauthorized evidence query/export denied |
| HTTP / legacy bypass | Existing targeted endpoint uses governed service | Direct old status/user endpoint, alternate AI/service/job entry or forged execution context cannot bypass approval |
| Admin compatibility | Directory, course editor, draft save, approved publication and audit remain usable | No automatic privilege promotion; approval error does not appear as success; non-targeted admin DTOs unchanged |
| Instructor compatibility | Assigned studio, AI review submission and optional fields render correctly | Unassigned course IDOR and assessment/progress field leaks deny; no NaN/undefined or fake zero for unavailable data |
| Student compatibility | Login, free/verified paid access, player, quiz/progress/certificate/Tutor/download continue | Foreign course/file/chat denied; governance never resets attempts/certificate or turns routine study into approval |
| Payment regressions | Existing fixture checkout/confirmation/refund callbacks/demo pass unchanged in A/B | No real provider calls; no new financial access or event replay; pending refund is not confirmed refund |
| Finance reporting (separate) | Explicit verified-live gross, confirmed refund and net by currency | Demo/test/unknown separated; mixed currencies never summed; pending/failed/refund-unconfirmed excluded |
| Harness safety | New generated name, marker, owned PID/port/dbpath and receipt agree | Wrong/missing marker/name/port or receipt failure refuses unsafe drop; only owned handles finalized; old artifacts untouched |
| UI/browser (later authorized) | Existing three dashboards plus minimal approval screen desktop/mobile/keyboard | Restricted fields/navigation, loading/empty/rejected/stale/expired states; client-side checks alone never authorize |
| Rollback rehearsal | Stop new claims, reconcile committed results, task-specific source reversal | Later user changes retained; consumed request never reset for replay; audit/payment/learning records never deleted |

Replica strategy: a new dedicated fixture initializes only its owned mongod process/database, awaits writable primary and uses the matching client/session. Controlled failpoints only on explicitly authorized disposable processes; otherwise report the test blocked. A separate multi-node exercise is needed for election/majority-failure claims. Never use the existing development or production MongoDB to satisfy prerequisites. Preserve the old skipped historical test accurately; add actual single-LMS tests rather than pretending its empty callback ran.

Full existing regression suite and frontend production build are future acceptance checks, not planning commands. External AI/YouTube/payment/email are mocked or reference-mode fixtures; live validation needs separate authorization. No package installation, environment edits, application launcher or seeder is necessary for this planning task.

## 14. Compatibility, data impact and rollback procedure

Proposed additions are additive and intentionally do not rewrite users/roles, courses, public URLs, enrollments, progress, attempts, certificates, orders/refunds or private Tutor data. No automatic legacy approval backfill, grant issue or historical immutable-audit claim. Owner decisions and phase approval do not authorize collection/index creation on a real database.

Before any future editing: inventory current dirty-tree hashes, create/verify a private credential-free snapshot, protect all user changes, record an exact package manifest. Use the actual current source; never copy P1-C or restore old HEAD over work. Before any future database/index change: separate scope approval, confirmed target, verified backup/restore, conflict analysis and rehearsal on authorized isolated data. Existing read-only ID census requires a specific access approval.

Rollback must distinguish reversible source from durable decisions/effects:

1. Freeze new governed sensitive claims through an approved safe maintenance procedure; preserve normal student learning/read access. Do not switch to a legacy unrestricted mutation bypass.
2. Identify each executing/unknown-commit/reconciliation intent by stable ID. Recover committed outcomes; do not clear claims/replay actions to force apparent success.
3. Preserve approvals, evidence, checkpoints, outbox and notifications. Reconcile external accepted actions before any adapter rollback; a database rollback cannot undo a provider refund.
4. Compare current files with package after-hashes. Revert only the reviewed task diff; manually merge where later edits exist. No reset/clean/checkout or whole-folder replacement.
5. Retain additive governance records and compatible read access. No collection drop, account reset, role backfill, public URL rewrite, certificate/progress reset or restoration over newer payment records.
6. Run approved isolated security/compatibility/rollback checks and obtain separate operational authorization before restart/deploy. If old code would bypass approved protections, keep sensitive writes unavailable until safe code is ready.

Audit retention, archive key recovery and pending intent reconciliation remain operational requirements after source rollback. Rollback is not a mechanism to erase rejection/decision history or downgrade active safeguards silently.

## 15. Owner decisions and separate approval checklist

All items below remain pending unless already approved explicitly in a later instruction:

- Named Owner principal verification, successor/delegation and bootstrap/recovery evidence; no automatic administrator promotion.
- Exact named independent approvers and action ceilings; per-lane quorum, author/beneficiary conflict criteria, expiry and reconsideration/retry rules. No silent self-approval exception.
- Strong privileged authentication/step-up method, lifetime, session binding and recovery. Preserve existing ordinary login while requiring approved assurance for governed actions.
- Initial P2-B action families and intentional sensitive-workflow cutover; account provisioning's password-free approval design; no partial hidden bypass.
- Tamper-evident evidence-store exception, archive/checkpoint provider or infrastructure, independent signing custody/rotation, retention/holds and maximum evidence-health lag; no invented durations.
- Authority-fence/revocation contract, transaction topology/write concern and operational availability limits; unavailable durability must fail closed for governed writes.
- Scope of M2 financial reporting and separate future refund/configuration execution; no production payment routing or credential change.
- Specific P2-A implementation package plus separately authorized disposable replica/failpoint/browser testing; no assumption that old Phase 1 database-test authorization covers all future work.
- Real collection/index/grant changes, read-only live data census, real principal/grant activation, archive credentials/DB roles, production services or deployment each require distinct explicit authorization when relevant.

## 16. Final readiness verdict and stop

**Ready for Owner review of a bounded P2-A implementation plan. Not ready for automatic Phase 2 implementation, live authority activation or production deployment.** The design addresses H1 through independent, action-bound current authorization and H2 through atomic evidence plus independently anchored tamper detection. Neither finding is remediated by this document; closure requires the specified implementation and evidence. M1–M6 remain tracked to their packages and gates.

Only `docs/EDUNEX_PHASE_2_IMPLEMENTATION_PROPOSAL.md` is created for this task. Existing source/reports/configuration, accounts and data remain unchanged. No tests, services, migrations, providers, new roles/grants, committee or emergency authority were activated. Stop and wait for explicit Owner implementation approval.
