# EduNex Phase 0.5 — Demo Payment Architecture

Date: 23 November 2026. **Proposed architecture; documentation only.** The owner requires demo payments for development/testing. No code, database, configuration, subscription or enrollment was changed. Implementation requires separate explicit Owner approval.

## 1. Scope and governing decisions

Support both academy SaaS subscriptions and student course purchases without connecting a real gateway. Demo Mode simulates transactions, never moves money, never requests card/bank credentials and never generates a real tax invoice or financial receipt. Live Payment Mode is a future independently approved adapter. Every checkout, confirmation, notification, detail page, export and simulated receipt must prominently say **DEMO PAYMENT — NO REAL MONEY**.

Terms remain 1, 3, 6 and 12 calendar months, with **manual renewal only**. No automatic recurring deduction, saved-card mandate or unattended renewal. Previously approved D1/L3, D2/A2, D3/V3, D4/P3, D5/R3 and D6/E4 safeguards remain. The last approved numeric grace is **14 calendar days**; configurable policy bounds and effective dates remain deferred. Demo approval does not approve real financial operations or production access.

## 2. Verified current code versus requested future behavior

| Source | Current source behavior | Required future change; not implemented |
|---|---|---|
| server/demo-payments.js | Student paid-course submission automatically writes approved/completion=automatic, grants demo enrollment and notifies global LMS admins | Pending request; authorized academy approver; no submission-time access; separate SaaS purpose |
| server/demo-payments.js | pending/approved/rejected listing; global-admin review; startup sync for previously approved records | Failed simulation outcomes, scoped review, durable grant reconciliation and non-retroactive compatibility plan |
| server/db.js | demo() requires non-production NODE_ENV and DEMO_MODE=true; native collection queries; user/course unique demo index | Payment-specific trusted environment/purpose policy; repository scopes; invoice/attempt uniqueness compatible with renewals |
| server/payment-config.js | Real Stripe configuration validation and seeded-student simulation helper are separate existing controls | Demo adapter must not depend on gateway credentials or broaden auth-demo/seed privileges |
| server/learning.js | Demo access excluded outside demo mode; converting demo enrollment to another source currently resets completed/attempts/certificate fields | Preserve real access and learning IDs; separately reviewed progress-preserving conversion, never blindly call this branch |
| server/admin.js | Real order and demo aggregates are separate response fields | Four-category report contract and unambiguous demo-only UI labels |
| server/flows.test.js | Definitions assert current immediate demo unlocking/backfill | Future approved implementation must update affected expectations while preserving unrelated regressions; no tests run here |

These findings are static inspection, not runtime verification. There is no current SaaS subscription demo implementation or verified academy approver model. Do not relabel the current automatic flow as compliant. Preserve historical IDs/statuses; do not replay startup sync or old approvals as new SaaS authority.

## 3. Configuration and environment boundaries

Use a server-owned payment policy, conceptually keyed by deployment, environment and purpose. Expose only a safe capability DTO to the client. Proposed fields: enabledAdapters, demoEnabled, liveEnabled, allowedPurposes, policyVersion, effectiveAt and authorizedEnvironmentId. These are design fields, not new environment variables/configuration.

Development/test is intended to expose Demo Payment only. A missing policy fails closed, with an actionable message, not a fallback to live checkout. Live credentials are unnecessary. Choosing mode in request JSON cannot override deployment policy. Mixed-mode test environments require explicit configuration, immutable mode on each transaction and mode-bound grants.

Production denies demo submission, approval and demo-derived access by default. A future explicit exception requires Owner approval of environment/audience, duration, visibility and isolated demo academy boundaries; never silently enable fake purchases for real customer courses. Production operational approval is deferred.

Do not conflate payment mode with existing account demo mode: enabling simulated checkout must not seed users, bypass email verification, permit demo-account login in production or change session security.

## 4. Demo SaaS subscription workflow

1. Authenticated, eligible instructor selects a configured 1/3/6/12-month offer for their verified academy or server-bound onboarding academy intent.
2. Server validates identity, academy relationship, offer availability, amount/currency and policy; creates immutable demo quote, request and unique reference. Missing configured prices block submission; never invent prices.
3. Request starts pending. No management activation from submission, browser success URL, notification or client status.
4. Durable outbox notifies explicitly granted SaaS Admin payment reviewers. Applicant sees DEMO pending status and own history.
5. SaaS Admin opens scoped detail, verifies simulated quote/intent and eligibility, then approves or rejects with an audited reason. This is administrative simulation verification, not bank/provider verification.
6. Only successful server-side approval creates the demo service term and eligible academy access. The term, membership provenance and payment carry mode=demo. The approval grants no platform privilege or automatic global role change.
7. Transaction, service grant, audit and outbox are committed atomically where supported, or through a reviewed recoverable saga. Partial failure displays processing/reconciliation pending; UI must not announce active until the grant exists.
8. Applicant receives the result notification; admin history reflects actor, decision and grant outcome. Academy activation remains subject to separate security suspension and eligibility controls.
9. Renewal is a fresh user-requested quote/request/approval, never a timer debit. One request cannot extend a term twice. Apply reviewed calendar arithmetic and term/grace snapshots; term-end/date/overlap details still require approval.

Pending or failed renewal must not shorten a valid current term. Demo service access is valid only within the authorized demo environment; real production academy activation later needs separate live verified entitlement, not conversion of a demo approval.

## 5. Demo student course workflow

1. Student selects a published, available paid course in the correct academy; free enrollment retains its existing independent path.
2. Server resolves academy/course/instructor from canonical course and reviewed ownership, never trusts client teacher/tenant IDs. Existing unassigned legacy ownership blocks new academy routing until reviewed; do not guess.
3. Bind student, course, academy, configured price/currency and demo policy to a pending request. Student sees own request, reference and status.
4. Outbox notifies authorized course-payment reviewers for that academy, not every global admin or every academy instructor.
5. Authorized assigned instructor/academy reviewer verifies the pending request and approves or rejects. Membership, permission and course assignment are rechecked at action time.
6. Approval grants demo course access exactly once to that student/course/academy with payment reference and provenance. Preserve existing enrollment ID, progress, attempts and certificates; do not downgrade an existing paid/free authorized enrollment.
7. Notify student and authorized instructor of final decision and actual grant state. Use the existing player/learning APIs after access checks; do not add a client-only unlock.
8. Pending, rejected and failed attempts grant no new access. A rejected request must not revoke access obtained from another legitimate purchase or free enrollment.

A demo purchase is not actual instructor revenue, a verified real sale, a settlement liability or a payout. Store the verified instructor/academy attribution snapshot while keeping current approved ownership checks authoritative.

## 6. States and transition rules

Keep three axes: payment-request outcome, fulfillment/grant status and notification-delivery status.

| Canonical request state | Display | Meaning and permitted transition |
|---|---|---|
| pending | DEMO Pending | Submitted, no access from this request; authorized review may approve/reject; system can mark failed before approval |
| approved | DEMO Successful / Approved | Authorized server approval recorded; grant status must separately be applied before displaying access active |
| rejected | DEMO Rejected | Reviewer decision with reason; terminal for this attempt |
| failed | DEMO Failed | Validated simulation failure/technical inability before approval; terminal attempt with safe error code |
| cancelled | DEMO Cancelled | Request withdrawn before approval; terminal for this attempt, no new access |

Fulfillment: not_applicable, awaiting_approval, processing, applied, retryable_error, quarantined. Delivery: queued, sent, retryable_error, exhausted. These are proposed fields, not new payment outcome states. Failed delivery does not reverse approval. A failed grant after approval is an approved request requiring reconciliation, not a second payment.

Submission may simulate failure only through a server-allowlisted testing scenario available in authorized environments. Browser-supplied successful/approved is always ignored/rejected. No auto-success path substitutes for review. Retrying a terminal rejected/failed request creates a linked new attempt; transport retry with the same idempotency key returns the same request. Approve/reject races use compare-and-set on pending + revision. Same decision replay returns current result; opposing terminal decisions conflict. No re-approval or retroactive status editing; corrective access revocation requires a separate authorized/audited action.

## 7. Database design proposal

Reuse existing payment/history patterns where suitable. Proposed logical entities below are not instructions to create duplicate collections. Design review must choose extending demoPayments versus dedicated simulation requests after examining legacy unique indexes and renewal history.

| Entity | Important proposed fields | Constraints and relationships |
|---|---|---|
| DemoPaymentRequest | _id, reference, mode=demo, purpose=saas_term/course_purchase, environmentId, payerUserId, academyId or onboardingIntentId, courseId?, instructorAttributionId?, quoteId, amountMinor, currency, durationMonths?, state, revision, submittedAt, reviewedAt/by, reviewReason, failureCode, retryOf?, grantStatus, grantId, policyVersion | Server-derived relations; positive safe minor units and configured supported currency; term durations restricted to four choices; course required only for course purpose; no card data |
| Immutable quote | offer/price version or course snapshot, amount/currency, academy/intent/payer/purpose/environment, validity, entitlement and grace-policy snapshots | Cannot approve stale/mismatched quote; submitted pending quote validity/repricing policy needs review |
| Demo grant / service term | paymentRequestId, mode, environment, purpose, academy, subject user/course, startsAt/endsAt?, entitlement/policy snapshot, appliedAt | One grant per request; course grant compatible with existing enrollment; SaaS grant cannot grant student course access |
| Decision/audit events | requestId, prior/new state, actor, verified scope, reason, timestamp, correlationId, policyVersion | Append-only, bounded privileged read; no secret payload |
| Notification outbox | requestId, eventType, recipientUserId, scope, templateVersion, delivery state/attempts, dedupe key | Atomic intent with state; delivery retries cannot create grants |

Proposed indexes: unique (environmentId, reference); unique (environmentId, payerUserId, purpose, idempotencyKey); unique grant(paymentRequestId); academy+purpose+state+submittedAt+_id for scoped paginated review; payer+submittedAt+_id for own history; request+event identity for decision/outbox dedupe. An active-invoice/grant uniqueness rule prevents two approved attempts granting the same invoice twice. Idempotency TTL/retention must outlast approved retry windows; never expire grant uniqueness.

Current unique (userId, courseId) cannot model repeated SaaS terms or arbitrary attempts. Do not remove/change it or backfill live data here. Prepare additive, repeatable migration and compatibility tests only in a separately approved phase. Preserve old IDs, enrollment relationships, historical automatic approvals and personal records. Uncertain academy ownership is quarantined for mapping review. No blanket tenant assignment of users.

## 8. Notification contracts

| Event | Authorized recipient | Required detail payload |
|---|---|---|
| SaaS submitted | Explicit SaaS Admin demo-review permission | Instructor name/email; academy name or clearly labeled pending academy intent; selected plan; duration; demo amount/currency; reference; submitted date/time; pending status; DEMO label |
| Course submitted | Eligible academy payment reviewer with course assignment where required | Student name/email; academy; instructor; course; price/currency; demo reference; payment submission date/time; status; DEMO label |
| Decision / fulfillment | Requesting payer; authorized reviewer history | Decision, safe reason, reference, actual access/term state, timing and DEMO label |
| Failure / operational recovery | Requester with safe error; scoped operators if action required | Safe status/reference and retry instructions; private server detail only in restricted logs |

Use a unique request+event+recipient outbox key; retries recheck recipient access. Never send stale student detail to a revoked staff member. In-app notification summary may be minimal; authorized detail page contains required name/email fields. Email delivery is future opt-in/configured transport, not a claimed current feature or a condition of successful approval. No secrets, raw internal errors or cross-academy recipient lists. Retention/minors/contact handling follows D4/D5; notification records must not become permanent alternative student profiles.

## 9. Administrative interface specification

Separate SaaS Admin subscription-demo inbox from academy instructor course-demo inbox. Include search by reference/course/plan/authorized buyer, filters for pending/approved/rejected/failed/cancelled, date, academy (platform SaaS only), type and currency; paginated history; pending counts; details with quote snapshot, decision timeline and fulfillment/delivery status.

SaaS Admin demo subscription authority is not implicit permission to browse private academy course purchasers. Platform oversight of course demos, if needed, requires a separate approved support capability. Instructor never accesses another academy or SaaS billing inbox.

Review action: accessible confirmation panel states DEMO/no money, amount/currency, subject, proposed access and approve/reject reason. Disable concurrent submission visually; enforce on server. No self-approval by purchasing instructor is recommended; reviewer delegation/fallback when no independent reviewer exists requires Owner decision. Provide loading, empty, permission-denied, stale-review/conflict and recoverable-error states. Mobile tables become readable detail cards. No card input, bank proof upload or real payment instructions.

## 10. Four reporting categories

| Mode / purpose | Report | May affect real cash, SaaS MRR/ARR, earnings or settlement? |
|---|---|---|
| live / saas_term | Verified real EduNex receipts and appropriate service accounting | Only verified eligible live records under approved accounting definitions |
| demo / saas_term | DEMO subscription simulated amount/count by state/currency/term | Never |
| live / course_purchase | Verified real academy course sales/refunds | Course book only; not SaaS revenue or automatic payout balance |
| demo / course_purchase | DEMO course simulated amount/count by state/currency/academy | Never |

Provider test/sandbox records are also non-real and separate from provider-live records; a test gateway success must not enter real totals. Aggregate by immutable mode, purpose, environment and currency; never infer mode from display label, amount, actor role or existing enrollment. Exports, charts, invoices, notifications and reconciliation preserve these predicates. Display pending simulated amounts as pending, not successful. Never sum currencies without an approved FX policy. Suggested labels: DEMO Approved Amount, DEMO Pending Requests; no unlabeled Paid Revenue.

## 11. Future coexistence and migration to live

Adapter boundary: createAttempt, verifyOutcome, reconcile and permitted refund/reversal operation, with normalized mode/purpose/account/environment identity. Demo verifyOutcome requires an authorized administrative decision; future live verifyOutcome requires authenticated provider evidence (signed webhook plus authoritative lookup as appropriate). A browser return is never authority in either mode.

Live SaaS receipts go to an approved EduNex merchant; course receipts go to the relevant approved instructor arrangement. Signed webhooks, refunds, duplicate/out-of-order event handling and reconciliation need separate implementation/testing approvals. Current Pakistan feasibility research remains background, not a mandate to connect any gateway now.

Keep demo history forever distinguishable under retention policy. Never reclassify demo receipts into live receipts, issue fake live invoices or replay demo approvals into production grants. A later real purchase creates independent live evidence. Whether authorized demo learning progress may be retained into that enrollment requires an approved mapping and regression checks; preserve original IDs/evidence and avoid current destructive conversion behavior. Demo-only academy activation never becomes proof of live subscription payment.

## 12. Acceptance plan and unresolved gates

Future isolated tests must prove: both pending flows; explicit approval/rejection; failed simulation; pending cancellation and approve/cancel races; no card/gateway calls; unique references; quote tampering; missing configuration; client approved spoof; instructor A/B isolation across list/detail/review/export/notifications; ordinary admin denied platform authority; revoked reviewer; self-review rule; concurrent approve/reject; request/grant/outbox replay; failed grant recovery; no duplicate extension; manual renewal for all four terms; 14-day policy snapshot; existing learners preserved; mode changes grant no production access; four-book totals/currency isolation; legacy IDs/progress/certificates retained.

No tests were executed in this documentation task. Future test DB creation/seeding, application changes and migrations require separately bounded approval.

Owner review still needed: exact reviewer roles/fallback and self-review policy; approved environment/exception mechanism; numeric demo offer amounts/currencies/quotas; request expiry/repricing; duplicate-approval correction and simulated reversal behavior; retention schedules; term calendar/overlap rules; legacy mapping/source backup; rollback evidence. Requirement inclusion is confirmed; this detailed design and implementation remain pending approval.

## Latest master requirement — 24 November 2026

Cancelled is now an explicitly requested fifth demo-request status. Recommended rule: authenticated payer can cancel only their own pending request using compare-and-set revision/scope checks; audit and notification outbox record it. An approval/cancellation race has one winner; approved requests cannot be cancelled as if no grant existed. Cancelling a pending renewal/course request must not revoke a pre-existing legitimate term/enrollment. Retry creates a new linked request; transport replay remains idempotent. Delegated reviewer cancellation and post-approval correction/reversal rules remain Owner-review decisions. This is not a real refund or SaaS relationship cancellation.

Owner requested the final implementation plan first; detailed design/source/database changes remain unapproved. See [final plan](../saas-phase-0/Implementation-Roadmap.md).
