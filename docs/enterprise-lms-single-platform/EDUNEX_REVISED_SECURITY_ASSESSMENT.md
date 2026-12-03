# EduNex — Revised Single-LMS Security Assessment

Date: 24 November 2026 (Asia/Karachi). Proposal only for one existing LMS. Historical reports preserved. No implementation, tests, services, integrations or data changes performed.

## Scope and evidence standard

Re-scoped from the earlier tenant audit. No runtime penetration tests, database access, services, providers, packages or tests were run. No Critical compromise or unauthenticated current-LMS exploit is demonstrated. Source-confirmed governance/control gaps and reuse hazards are distinguished from active exploit evidence. This list is not a guarantee that every production vulnerability has been discovered.

Removing SaaS does not remove IDOR, unassigned-course access, private learner-data exposure, unsafe grants, financial misuse or audit tampering. It does remove tenant activation as a required deliverable. Existing dormant-foundation defects are not automatically current single-LMS production vulnerabilities.

## High production-readiness findings for the enterprise-role upgrade

| ID | Evidence and current applicability | Required before enabling the relevant enterprise capability |
|---|---|---|
| LMS-H1 Privileged authority too coarse / no approval-bound execution | auth.js:37-42 flat role checks; admin.js:8,71-118 role/access changes; billing.js:141+ admin refunds; courses.js:407-429 publication. These are existing supported admin powers, not a proved unauthorized-user bypass | Central action permissions, named grants, current approver validation, no self-approval and exact action/version binding. Keep legacy behavior until an Owner-approved transition; do not expand it to new roles |
| LMS-H2 Learner-data permissions not independently enforced for delegated roles | courses.js:259-272 returns assigned instructor roster/progress/scores together. tenancy/read-services.js:8-22,37-44 has explicit students.read only while returning progress and quiz scores | Before new minimum-directory roles, separate students.read/progress.read/assessments.read; unauthorized fields omitted. Existing assigned instructors' teaching view is currently intentional, not automatically a data leak |
| LMS-H3 Approval evidence is metadata, not an authoritative approval registry | tenancy/platform-policy.js:16-31 verifies approvalId/approvedBy syntax/time and no recipient self-approval, but does not load the actual decision or current approver authority. Primitive is not active privileged-role issuance | Real request/approval/subject/action/policy/version/expiry check, independent reviewer, replay protection and trusted Owner bootstrap before introducing grant issuance |
| LMS-H4 Sensitive audit evidence mutable / weak execution linkage | db.js:82 audit insert; admin.js:139 read; financial/academic events are ordinary Mongo records. Current logging is not immutable governance history | Append-only service, restricted writers/read DTOs, atomic approval/execution event evidence and protected external archive/checkpoints; test loss/tampering/recovery. Not a claimed public audit-edit endpoint |
| LMS-H5 Unsafe projection pattern if reused | tenancy/own-reads.js:33-38 allows 0-valued user projections; {name:0} can exclude that field and include sensitive fields. Current unsafe primitive is test-integration scoped; no reachable unauthenticated exploit established | Strict positive inclusion DTOs with only optional _id exclusion. Do not copy this helper into new single-LMS user/grant/support services before remediation and caller tests |

These are enterprise-release gates under the proposed authority model, not a declaration that the existing application is currently compromised. Existing Super Admin/Technical Admin/Support/Guardian issuance is not implemented.

## Earlier findings reclassified rather than copied blindly

| Earlier finding | Single-LMS disposition |
|---|---|
| Raw req.path versus decoded IDs (old SEC-01) | route-context.js:87-103 is dormant/test-only tenant boundary. Not a SaaS activation task now. Canonical selectors remain mandatory for new LMS authorization and every existing handler/resource check; do not copy the inconsistent parser. Test active IDOR paths before release |
| Tenant isolation/legacy boundary (old SEC-04) | Cross-tenant activation blocker no longer defines production scope. Do not enable tenancy, create a dummy tenant or remove guards. Replace future tests with assigned/unassigned-course and self/other-user isolation, preserving historical tests |
| Post-state writes (old SEC-06) | tenancy/repository.js:130-140 checks pre-state but not full merged model/lifecycle; not an enabled LMS write API. Required remediation before any reuse. Existing courses.js has explicit validation/optimistic revisions that should be retained |
| Asset sharing (old SEC-07) | learning.js:114-117/course-downloads/tutor-context.js:24-29 use file/owner/course context. Explicit course restriction versus shared intent remains ambiguous; verify approved old sharing before altering it. No demonstrated current file-byte IDOR |
| Finance classification (old SEC-08) | Active courses.js:247-252/admin.js:17,38-39 aggregate paid records without explicit live-only/refund-net predicates. Reporting integrity gap remains; no claim of incorrect real charging. Live/test/demo/unknown and confirmed partial/full refunds must be separated per currency |
| Connection lifecycle (old SEC-09) | trustedMongo creation readiness/session-client checks are useful but incomplete on disconnect/rebinding. No new tenant adapter required; any reused native authorization repository needs fail-closed lifecycle tests |
| Demo approval conflict (old SEC-12) | demo-payments.js:46-80 auto-completes local simulation; old SaaS manual-review design is no longer a mandate. Preserve existing non-production demo behavior; any LMS manual review change requires explicit decision |
| Published visibility (old SEC-14) | Existing published public catalog is intentional. Private single-LMS audiences may justify additive visibility later, not tenant marketplace models or automatic privatization |
| Replica/cleanup (old SEC-13) | Transactions and exact-owned test cleanup remain engineering risks for approval/execution tests. No cleanup or replica initialization authorized now |

## Medium/Low risks still relevant

- Private chats, personal notes, student export, grading and guardian access require purpose-specific data scopes and consent/case review; staff titles alone do not grant them.
- Browser localStorage workspace is shared between demo roles (AppContext.jsx:6,20,51-55; instructor/Assignments.jsx:22). Messaging/scheduling/grading are labelled previews, not secure server workflows. Preserve labels and avoid treating preview records as evidence.
- AI course writes span course/job/media/audit records without a global transaction; validation/ownership/lease/recovery checks exist. Do not claim full atomicity or bypass admin review. Existing provider quotas/429 remain operational constraints.
- Privileged MFA/step-up and recovery are not implemented. SameSite/origin/JSON/sec-fetch checks exist (app.js:51-61); deployment/browser/proxy assumptions need approved tests. No authentication bypass is demonstrated.
- Retention/deletion/export and external audit integrity are not solved by a code role list; no blanket purge duration, parent authority or emergency access is assumed.

## Positive controls and verification needed

Retain scrypt, hashed session/reset tokens, verified login, disabled-user checks, session revocation, registration role restrictions, profile allowlist, assignment/enrollment/preview checks, quiz-key redaction, conditional certificates, authorized byte ranges and Stripe signature/order/amount/currency/environment matching. AI/YouTube credentials stay backend-side; existing adapter/private-context controls are reused.

Before enterprise production enablement, run separately authorized actual HTTP/native Mongo tests of active LMS routes, minimum DTOs, malicious IDs/projections, self/foreign courses/learners, grants/approval expiry and replay, finance/races, files/Tutor, background callbacks and old workflows. Use fresh disposable standalone/replica instances only; never use current LMS data. Do not activate or merge incomplete P1-C work. No committee or emergency bypass is activated. No tests were run in this audit.
