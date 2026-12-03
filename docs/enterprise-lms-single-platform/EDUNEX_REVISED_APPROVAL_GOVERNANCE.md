# EduNex — Revised Approval and Owner Governance

Date: 24 November 2026 (Asia/Karachi). Proposal only for one existing LMS. Historical reports preserved. No implementation, tests, services, integrations or data changes performed.

## Retained safeguards, reduced scope

Keep named least-privilege authority, independent privileged approvals, parameter-bound execution, durable rejection/history/expiry/revocation, personal-data minimization and reviewed retention. Remove SaaS subscription/tenant ownership/onboarding/billing/academy transfer from the action catalogue. Historical 14-day SaaS grace approval is not student entitlement expiry or a new LMS business rule. Platform Owner remains a separate governance principal, never an assignable application role or an automatic consequence of admin login. Independent Review Committee remains paused.

Current evidence: auth.role checks a flat role; admin.js:71-118 executes supported account/access changes with ordinary audit; courses.js:407-429 permits existing admin publication; billing.js:141+ submits admin-approved refunds; db.js:82 inserts mutable audit records. platform-policy.js:16-31 validates named grant metadata but does not establish an actual approval request/approver registry. Current useful checks are not an enterprise Approval Center.

## Action catalogue and authority boundaries (proposed)

| Action | Requester | Independent decision authority | Execution obligations / continuity |
|---|---|---|---|
| Staff role assignment | Authorized account operator or subject request | Reviewed role-administration lane; Owner governance for Super Admin/Technical Admin grants | Verify recipient/current approver, grant ceiling, exact permissions/resource scope/expiry; no requester/recipient self-approval |
| Privileged permission change/revoke | Authorized operator | Owner or explicitly delegated independent governance approver within ceiling | Bind old/new permissions, subject and revision; deny changed payload; revoke stale authority and audit outcome |
| Course publication/rejection | Assigned author/Instructor/Course Manager | Independent authorized academic reviewer; current admin transition explicitly approved | Bind course version and visibility; never auto-publish AI drafts. Existing self-authored admin publication behavior needs reviewed transition, not silent removal |
| Refund execution | Student own request; authorized Finance operator | Independent finance lane with Owner-approved bounds (no invented money thresholds) | Exact order/amount/currency/remaining refundable/provider environment; provider idempotency/reconciliation; preserve learner refund/access rules |
| Financial configuration | Explicit finance/security operator | Owner or separately authorized governance lane; no self-approval | Step-up, secret handling outside ordinary payload/log, reviewed before/after configuration and rollback; no gateway activation here |
| Security policy | Authorized security operator | Owner/independent approved Super Admin lane | Versioned policy, risk/recovery review and step-up; no unilateral weakening by Technical Admin |
| Student export | Minimum-data request with explicit purpose | Independent privacy/data-steward lane under Owner policy | Field/resource list, recipient, expiry, download controls, audit; private Tutor not included by default |
| Student deletion | Verified request/authorized retention operator | Owner/authorized privacy approver after obligations/recovery review | Category-specific manifest, retention/financial/certificate conflicts, backup treatment and irreversible-action approval; no blanket cascade |
| Emergency technical operation | Named Technical Admin with incident/runbook | Independent designated emergency approver under separately approved policy | Time/resource/action bound, strong authentication, approval digest, safe recovery, prompt notification and post-incident review. No standing wildcard |

Super Admin is an application operator, not the Platform Owner by role name. Owner governance may approve bounded operators but does not automatically permit reading student secrets/chats. Finance cannot change its own role or mutate security policy. Auditor reads evidence, not business data without a separate purpose. Support cannot approve its own case-access elevation. Do not model requester, recipient and independent approver as the same actor through different role labels.

## Workflow and binding

State proposal: submitted -> approved/rejected; approved -> executing -> succeeded/failed, with explicit expiry/revoke before execution. Draft request editing does not carry existing approval forward. Rejected requests keep reason; resubmission is a new revision requiring a fresh decision. Decision and execution events append to audit history; do not overwrite an approval to fabricate a different outcome.

Store canonical action, requesting/executing subject, target user/course/order, parameter digest, expected resource revision, policy version, approver lane and identity, reason/ticket, decision timestamp, validity window, maximum uses, idempotency/execution key and required authentication strength. Display the same material to reviewer and executor. Query current approver/grant authority; approvalId and approvedBy strings alone are insufficient.

On execution reauthorize actor, validate approval/not-expired/not-revoked, exact action/payload/resource revision, independent approver and unused claim. Atomic compare-and-set and tested transactions bind claim, internal mutation and audit where needed. A stale course edit, changed refund amount, revoked role or altered resource invalidates execution. Duplicate execution returns a recorded outcome, not another charge/refund/grant. Failed action does not silently restore an already consumed authorization; retry/reconciliation policy is explicit.

Signed Stripe events remain narrow verified system actions. Do not request human approval for every routine webhook or replay historical events. An external refund is not part of a Mongo transaction: approved durable intent + provider idempotency + status reconciliation/outcome evidence are required. A crash after provider acceptance must not cause duplicate refunds or lose payment/access reconciliation.

## Owner bootstrap and emergency decisions still pending

Identify named Owner principal, trusted verification/recovery mechanism, successor/delegation and independent approver availability. No frontend-selected owner flag, fixed email or automatically seeded superuser. Owner-requested privileged changes cannot invent a self-approval exception; define a separately approved recovery/bootstrap runbook. If independent approval is required and unavailable, fail closed. Emergency authority is not approved simply by accepting this document.

Previously approved limits on Technical Admin remain: no hidden bypass, broad student-data export, finance change, permanent privilege, data deletion or deployment without specific authorization. Committee stays inactive; it is not the solution to absent approvers.

## Audit and minimum implementation

Reuse existing audit as application events, add optional actor/grant/policy/request/approval/resource/decision/outcome identifiers, redacted parameters and timestamps. Separate append-only service from read DTOs, restrict database write rights, export to a retention-controlled immutable archive/checkpoint and monitor failures. Hash chains without protected external anchors do not stop privileged rewrite. No passwords/session/API keys, payment secrets or unnecessary private learner text in audit.

Approval requests contain bounded current state; existing audit records supply immutable proposed decision/execution history, avoiding a separate collection unless required by proven volume/retention. Atomic consistency, external archive integrity and database topology require staging evidence. Historical mutable audit entries stay readable and are labelled legacy, not retroactively certified immutable.

Routine authorized reads, study completion, quizzes, notifications, own profile and existing free/verified checkout are not all manual approval gates. Preserve current learning while integrating approved governance one sensitive action family at a time. UI confirmations alone are not approvals. No new Approval Center, role or execution path was implemented here.
