# EduNex Phase 1 — Owner Approval Decisions
Date: 23 November 2026
Status: OWNER POLICIES APPROVED — documentation update only; implementation, migration and rollout NOT APPROVED.
Repository: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms

## Owner Approval Record

**Approval source:** the owner's explicit instruction in this chat, recorded on 23 November 2026. This records policy approval only; it does not identify or grant privileges to any particular account.

| Decision | Approved option | Policy | Status |
|---|---|---|---|
| D1 — Legacy ownership mapping | L3 | Preserve a reviewed legacy cohort for one explicitly identified legacy academy; split only ownership that can be verified. | APPROVED |
| D2 — Platform Super Admin | A2 | Use explicit, named platform-level grants, separate from academy memberships. | APPROVED |
| D3 — Public course visibility | V3 | Separate course lifecycle, audience visibility and marketplace listing. | APPROVED |
| D4 — Student personal-data access | P3 | Apply purpose-based minimum access, private by default. | APPROVED |
| D5 — Retention and deletion | R3 | Use category-based retention, reviewed deletion and backup handling. | APPROVED |
| D6 — Subscription-expiry access | E4 | Restrict academy business growth after the grace period while preserving authorized existing learner access under the approved policy. | APPROVED |

**D6 grace period: 14 calendar days — APPROVED.** This owner-approved duration supersedes the previously illustrative duration throughout this document. It is a policy record, not a configured or implemented timer.

**The following remain NOT APPROVED:**

- Source-code implementation.
- Database schema changes or migrations.
- Live data association or backfill.
- Production deployment or rollout.
- Payment, billing or financial configuration changes.

All other scope restrictions remain: no changes to authentication, middleware, routes, tests, environment, dependencies or production settings are authorized. Only this Markdown document may be updated.

**Deferred details and safeguards remain in force.** Academy identity/owner and mapping manifests, named platform operators and grant/recovery procedures, detailed visibility/privacy rules, retention schedules, grace timing boundaries and action rules, continuity funding, test arrangements, rollback evidence and execution approvals still need the review specified below. Approval of L3/A2/V3/P3/R3/E4 does not invent those details, authorize account grants, or resolve implementation gates.

## 1. Executive summary

EduNex can be extended into a multi-tenant SaaS without replacing its current LMS. The architectural approach is sufficiently documented for an owner implementation-approval review. It is **not yet ready for unconditional Phase 1 implementation approval**: the six policy choices are now approved, but the bounded implementation scope and an isolated testing arrangement still require explicit authorization, and deferred operational details remain unresolved. Live migration and rollout need separate evidence and approval later.

The recommended package preserves global user identity, existing course and enrollment IDs, nested curriculum references, progress, certificates, financial provenance, private conversations and video assignments. It separates platform authority, academy membership, student course entitlements, and SaaS billing. It does not treat an academy's missed subscription payment as proof that its students lost their course entitlements.

**The owner has explicitly approved D1–D6 as recorded above, including a 14-calendar-day grace period for D6.** The option comparisons and reasoning below are retained as design rationale; additional technical details and safeguards remain subject to their stated review gates. Policy approval is not evidence of implemented behavior. Silence or an unanswered execution checkbox is not implementation authorization.

### Review inputs

1. [Current system audit](EDUNEX_CURRENT_SYSTEM_AUDIT.md)
2. [Proposed architecture](EDUNEX_SAAS_ARCHITECTURE.md)
3. [Implementation roadmap](EDUNEX_IMPLEMENTATION_ROADMAP.md)
4. [Functionality preservation plan](EDUNEX_FUNCTIONALITY_PRESERVATION_PLAN.md)
5. [Phase 1 security design](EDUNEX_PHASE_1_SECURITY_DESIGN.md)

The security design contains the existing 124-endpoint route matrix, 27 source-referenced collection classifications, proposed schemas, permission design, and two-academy test specifications. This review uses that inventory; it does not claim a new end-to-end audit or runtime security verification.

### Relevant source checks

| Evidence | Current source behavior relevant to owner decisions |
|---|---|
| server/db.js:6–9 | Demo enrollment excluded outside demo mode; native collections exposed through Mongoose connection |
| server/db.js:13–30 | Global unique email, user/course enrollment uniqueness, certificate code and provider reference indexes |
| server/auth.js:28–41 | Global user/session identity and student/instructor/admin role checks; no tenant membership authority |
| server/admin.js:93–103 | Current admin changes global non-admin user role/status; disabling removes that user's sessions |
| server/learning.js:10–38 | Enrollment helper preserves IDs but non-demo conversion of a demo enrollment resets learning evidence; access uses enrollment or published preview |
| server/learning.js:48–66 | Completion and certificate issuance update enrollment evidence; cannot make student learning entirely read-only without changing behavior |
| server/courses.js:190–207 | Public details/thumbnail require published course; optional own enrollment affects detail response |
| server/billing.js:55–69 | Course payment fulfillment verifies order/session/amount/currency/environment and grants payment-source enrollment |
| server/tutor.js:121–137 | Chat clear removes content and identifying fields while retaining _id/provider/tokens usage rows |
| server/curriculum-templates.js:21–29 | Generated outline cache keyed by title although course description affects generation |
| server/course-downloads.js:51–55 | Prepared download history expires after 90 days under current code |
| server/ai-providers.js:28–33 | Existing AI quota is user-based, not tenant/subscription metering |
| offline-public/offline-store.js:1–26 | Browser files keyed by user/course/resource; local account guard is not a server permission or encryption boundary |

These are source observations, not proof of live records or deployed behavior. Some rows cite ranges for review convenience; no source was changed. Current application source has no academy subscription-expiry enforcement to preserve or activate.

### Scope and verification limits

Only updates to this existing Markdown file are authorized for this approval-recording task. No code, schema, collection, authentication, middleware, API, environment, package, payment integration or other document was changed. No database connection, backup, migration, test suite, server startup, build, live API or financial operation was run. No secrets were read into this document.

Existing dirty Git changes are not audit changes and must not be reset. Historical test results in earlier documents are not new results from this task. Legal/compliance retention requirements, merchant terms, hosting costs, actual learner contracts and operational workload have not been established.

## 2. Six owner decisions

### D1 — Legacy ownership mapping

**Policy status: APPROVED — L3.**

**Why necessary:** courses and dependent records currently belong to one platform using owner/instructor/user/course references, not academies. Assigning tenantId incorrectly either hides legitimate historical access or exposes one owner's private records to another academy.

| Option | Advantages | Disadvantages/security tradeoff |
|---|---|---|
| L1 Automatically infer one academy per current instructor/owner | Quick, few manual decisions | OwnerId may be an admin; instructor assignment differs from ownership; shared assets and users make inference unsafe |
| L2 Manually split every existing course into new academies immediately | Accurate when ownership is proven; supports early separation | Largest review and cutover burden; ambiguous chains and conflicting claims can block users |
| L3 Review a preservation cohort for one explicitly identified legacy academy, then split only proven separate ownership | Smallest initial access change; preserves current operating model and IDs | Still requires real inventory, named owner, reviewed manifest and ambiguity resolution; no automatic blanket assignment |
| L4 Delay all legacy association while enabling new tenants separately | Defers difficult historical decisions | Maintaining parallel legacy access can become a global bypass; unsafe unless strict isolated routing is proven |

**Approved option and rationale:** L3 is the approved mapping strategy, not a default tenant assignment. Owner must identify the actual academy identity and accountable user. Every proposed record association is evidenced in a later manifest. If real records already represent independent businesses, place them into separately reviewed mappings under L2 rather than forcing them into the preservation cohort.

**Database implications:** add academy associations only in a separately approved additive migration. Keep users global. Map courses first, then follow verified course relationships to enrollments, orders, progress, certificates, AI and videos. Assets require independent ownership/reference review. No new IDs, no mass enrollment recreation, no replayed payment events. Global settings, account tokens and truly personal learning are not blanket tenant-owned.

**Existing-user impact:** reviewed mapping should preserve login, old URLs, assigned instructor views, active course access, progress and payment history. Unresolved ownership must not trigger a production cutover that strands users: retain the unchanged legacy application boundary until mappings are ready. In a converted tenant path, unknown ownership fails closed with a support process rather than becoming global.

**Deferred details / separate approval:** L3 is approved. The legacy academy name/slug and owner user ID; named administrator/instructor membership mapping; treatment of shared/ambiguous resources; compatibility endpoint allowlist; a future manifest and migration/rollback separately. No actual user or academy is designated here.

### D2 — Platform Super Admin grants

**Policy status: APPROVED — A2.**

**Why necessary:** existing admin is a single-platform role. Making every current admin a platform operator would grant access to future unrelated academies, global settings, finance and identities.

| Option | Advantages | Disadvantages/security tradeoff |
|---|---|---|
| A1 Promote every existing administrator automatically | Minimal UI change | Unacceptable implicit escalation; violates the preservation/security requirement |
| A2 Explicit named platform grants, separate from academy memberships | Least privilege, clear accountability and revocation | Needs secure bootstrap, step-up verification, recovery and audit design |
| A3 One permanently shared root account | Simple initial operations | Poor attribution, credential sharing and recovery risk; unsuitable for routine work |

**Approved option and rationale:** A2. Existing admins retain specifically approved legacy academy operational capabilities without automatic global authority. Separate global identity administration from academy membership management. Platform support access to private academy data is scoped, reasoned and audited; it is not an unrestricted “skip tenant” switch.

**Database implications:** a separate platform-grant record or strictly server-managed identity extension with capability set, approval reference, grant/revoke/expiry metadata and revision. Store tenant membership independently. No self-service payload can assign platform privileges.

**Existing-user impact:** students/instructors keep identity and access. Existing administrators keep their approved legacy management workflows; platform-only operations, such as global account disable or provider configuration, require an explicitly designated operator. Assign that operator and a support handoff before enforcing the new boundary so needed administration does not disappear.

**Security implications:** named accounts, stronger privileged authentication, fresh verification for sensitive changes, server-side grant checks, audited support scopes, quick revocation and recovery. Existing password sessions are not evidence that MFA/step-up is implemented.

**Deferred details / separate approval:** named initial operator(s), bootstrap approver, allowed platform capabilities, MFA/step-up approach, emergency recovery, support access policy, review/revocation responsibility. Neither an email address nor a user ID supplied by the frontend authorizes a grant.

### D3 — Public course visibility

**Policy status: APPROVED — V3.**

**Why necessary:** current published courses appear in a public catalog. Future academy courses may be private, academy-public, or voluntarily included in the central marketplace. Published does not mean every private learning resource is public.

| Option | Advantages | Disadvantages/security tradeoff |
|---|---|---|
| V1 List every published academy course globally | Maximum discovery and simple catalog | Can reveal academy-only courses and metadata without consent |
| V2 Make every course private by default, including legacy courses | Strong default privacy | Breaks existing public pages, previews, search and sales workflow |
| V3 Separate course lifecycle, audience and marketplace listing | Supports deliberate publication; preserves old visibility | More policy fields/DTO branches and tests; owner must set defaults |
| V4 Academy-public only, no shared marketplace | Simple commercial boundary | Removes intended central discovery/revenue channel |

**Approved option and rationale:** V3. Preserve the currently approved legacy public catalog and preview URLs through reviewed mappings. For future academies, default new courses to draft/private; authorized academy operators explicitly publish the intended audience. Central marketplace listing is a separate academy opt-in plus any agreed platform moderation. “Unlisted” is discoverability, not authorization: it must not serve as private access control.

**Database implications:** proposed audience/listing metadata belongs to the existing course/academy record, alongside status rather than replacing it. Public DTOs expose approved overview/curriculum/preview fields only. All joins, thumbnails, reviews and certificates enforce their own intended visibility and matching tenant relationships.

**Existing-user impact:** public legacy URLs continue as approved; enrolled students retain protected unpublished-course access under current rules. Changing a listing does not revoke existing enrollment or turn full paid content public.

**Security implications:** staff rosters, full lessons, answers, assets, conversations and payment records are never public because a course is listed. Anonymous/public routes use server-resolved PublicResourceContext. Shared YouTube metadata can remain public; private lesson-derived queries/associations cannot.

**Deferred details / separate approval:** legacy course visibility manifest, future academy default audience, marketplace opt-in/moderation, preview/review/certificate fields, publication and takedown permissions. Safety/fraud takedown remains a separate audited exception, not a subscription-expiry side effect.

### D4 — Student personal-data access

**Policy status: APPROVED — P3.**

**Why necessary:** teaching requires some student evidence, while personal notes, AI chats and independent searches should not become visible to every owner or platform operator. One user may study in several academies.

| Option | Advantages | Disadvantages/security tradeoff |
|---|---|---|
| P1 Academy owners see all member data, including private AI/notes | Broad coaching visibility | Excessive access; reveals unrelated learning and sensitive content |
| P2 Student-only access to every record | Strong personal privacy | Prevents legitimate grading, roster support and necessary finance operations |
| P3 Purpose-based minimum access, private content by default | Supports teaching and privacy; clear academy boundary | Requires field-level DTOs, consent/support workflows and audit |
| P4 Cross-academy central student profile visible to all teachers | Unified view | Inappropriate disclosure of other academy relationships and performance |

**Approved option and rationale:** P3. Students can view their own authorized learning records; assigned instructors see only relevant course roster, submitted assessment work and progress; owners/managers receive minimal operational data; finance roles see only required transaction fields. Private AI conversations, video notes and independent searches are not automatically staff-readable. A student's explicit selected-content share, where implemented, does not share all history.

**Database implications:** global identity remains separate from academy learning evidence. Keep personal library/additional-learning IDs and ownership. Optional course associations must be revalidated and may need separate association records because one user/video can relate to more than one academy. Global user directory searches must be replaced by membership/enrollment-derived projections for tenant operators.

**Existing-user impact:** keep students' histories and notes, instructor assigned-roster workflows and approved admin support. Do not import browser-local grades/messages as verified shared records. Restricting newly introduced broad staff access does not mean deleting existing data.

**Security implications:** platform support needs a specific case, purpose, limited scope, expiry and audit; no blanket access to private chats merely because an operator is Super Admin. Aggregate insights should avoid unnecessary identity/content disclosure. Ownership of an academy does not establish access to a student's other academies.

**Deferred details / separate approval:** field-level access table in section 5, private-chat/notes policy, selected-content sharing/consent, support exception workflow, unified-self cross-academy dashboard policy, personal-to-course association model and minor/student privacy responsibilities where applicable.

### D5 — Retention and deletion

**Policy status: APPROVED — R3.**

**Why necessary:** learning continuity, user deletion requests, anonymous AI usage, financial evidence, security logs and backups have different purposes. A blanket TTL or deleting an expired academy can destroy legitimate history.

| Option | Advantages | Disadvantages/security tradeoff |
|---|---|---|
| R1 Retain everything forever | Easy historical access | Unbounded privacy/storage exposure and cost; no purpose limitation |
| R2 Purge all academy data at subscription expiry | Limits storage quickly | Breaks paid learning, certificates, records and recovery; unacceptable default |
| R3 Category-based retention, reviewed deletion and backup handling | Balances evidence, privacy, continuity and cost | Requires retention owner, schedule, holds, restore controls and deletion evidence |
| R4 Apply one short TTL to all collections | Simple automation | Deletes critical payments, progress, subscriptions and audit evidence indiscriminately |

**Approved option and rationale:** R3. Preserve existing meaningful learning/financial records during Phase 1; add no automatic retention purge as part of tenant association. Preserve current operational expiry behavior until explicitly reviewed. Define categories, purposes, access controls, applicable obligations, review dates and deletion triggers before adding automation. Retention is not a promise to keep every record indefinitely.

**Database implications:** explicit retention class/status and approved schedules where needed; no blanket TTL on courses/enrollments/payments/certificates/audits. Separate purpose-limited operational caches/tokens from durable educational/financial evidence. Current Tutor clear retains only _id/provider/tokens, so historical anonymous rows cannot reliably be assigned to an academy. Retain them as platform-only anonymous totals or another approved aggregate treatment; never invent attribution or restore cleared content.

**Existing-user impact:** preserve progress, earned certificates, valid histories and course access during transition. Student requests, academy closure and erasure require reviewed handling of identity versus shared educational/financial references. Export-before-deletion is useful but is not permission to expose other people's records.

**Security implications:** deletion must include live copies, relevant caches/derived search/AI context, and processor handling where supported. Backups expire on an approved cycle, and restores reapply deletion/revocation manifests before serving data. Do not claim downloaded files or provider copies are remotely erased without actual capability.

**Deferred details / separate approval:** category schedule and responsible operator; applicable jurisdictions/obligations after qualified review; request verification, hold/escalation policy, backup cycle, anonymization criteria, anonymous usage handling, closure/export procedure. No legal duration or compliance certification is asserted here.

### D6 — Subscription-expiry access

**Policy status: APPROVED — E4; grace period: 14 calendar days.**

**Why necessary:** a SaaS contract belongs to the academy; a course entitlement belongs to the student. Joining them into one access flag can punish already enrolled students for an instructor billing issue.

| Option | Advantages | Disadvantages/security/billing consequence |
|---|---|---|
| E1 Immediate full academy suspension | Strong payment incentive; stops new platform use | Interrupts legitimate learning/quizzes/support; increases disputes; payment processing delay becomes outage |
| E2 Read-only for everyone | Preserves viewing and limits change | Stops progress, quiz submissions, notes and certificate issuance; “learning preserved” would be misleading |
| E3 Grace period followed by full suspension | Time for payment retry | Only postpones the same learner cutoff; grace alone does not preserve purchased access |
| E4 Restrict business growth/staff changes while existing students retain authorized learning, with a bounded grace period | Best continuity; separates SaaS and course rights | Ongoing hosting cost and more entitlement branches; requires funding and clear renewal/support policy |

**Approved option and rationale:** E4 with an owner-approved **14-calendar-day grace period**, followed by restricted academy business growth while preserving authorized existing learner access. The duration is approved policy, not a hardcoded or implemented setting. Section 6 retains the proposed action details and safeguards for review so learner continuity is real rather than view-only.

**Database implications:** subscription state/effective dates and versioned entitlement policy are separate from enrollment status/source and academy security status. A missed SaaS renewal must not rewrite enrollments as revoked or payments as refunded. Capture a stable existing-enrollment cutoff for restrictions; do not let backdated requests bypass the rule.

**Existing-user impact:** current students continue authorized lessons, progress updates, quizzes and existing-rule certificates. No retroactive learning access term is invented for historical enrollments. Current admin/instructor teaching support needs narrowly preserved grading, correction and billing-recovery actions.

**Security and revenue implications:** platform subscription revenue may stop while baseline hosting continues. Pause new sales/enrollments and costly generation when restricted; set a funded continuity model before enforcement. Do not promise unlimited live sessions or paid AI during delinquency. Fraud/security suspension and valid refunds/revocation can still restrict affected access under explicit audited policies.

**Deferred details / separate approval:** E4 and the 14-calendar-day duration are approved. Grace start/end/timezone, allowed action matrix, learner entitlement term and hosting commitment, treatment of free/admin enrollments, paid AI/live services, new sales cutoff and in-flight payments, renewal/restoration, escalation and closure. Demo access remains local-demo-only and cannot be promoted into production rights.

## 3. Approved policy package and decision record

| ID | Approved option | Principal reason | Owner status |
|---|---|---|---|
| D1 | L3 reviewed legacy preservation cohort; split separately where proven | Minimize disruption without guessing ownership | APPROVED |
| D2 | A2 named explicit platform grants | Prevent automatic privilege escalation | APPROVED |
| D3 | V3 separate lifecycle/audience/marketplace opt-in | Preserve current catalog and protect new private courses | APPROVED |
| D4 | P3 purpose-based minimum access | Keep teaching workflows without exposing private learning | APPROVED |
| D5 | R3 category retention and reviewed deletion | Preserve evidence without indiscriminate retention/purging | APPROVED |
| D6 | E4 continuity-first restrictions and 14-calendar-day grace | Protect already enrolled students while controlling new costs | APPROVED |

All six option selections and the D6 duration are approved in the Owner Approval Record. The approval source and recording date are documented without inventing a signer's legal name or account identity. Accountable operators, detailed policy versions, the affected legacy cohort, unresolved exceptions and execution scope still require their separate records. No implementation approval follows from the policy selections.

## 4. Legacy data protection decisions

The following is a proposed association procedure, not a migration to execute.

### 4.1 Record-by-record protection

| Existing record | Safe future association | Invariants and required evidence |
|---|---|---|
| User accounts | Keep one global user; add approved academy memberships | Preserve _id/email/password/session/reset behavior; no duplicate identity or forced password reset merely to add tenancy |
| Administrators | Approved legacy owner/manager/operational grants plus separately named platform operator if approved | Never auto-promote; preserve legacy administration through an explicit capability map and support handoff |
| Instructors | Verified membership + current course assignments | Preserve user ID and instructorId/ownerId meaning; do not infer independent academy ownership solely from role |
| Courses | Owner-reviewed course-to-academy mapping | Preserve course ID, status, price/currency, section/lesson/question IDs, content, previews and URLs |
| Assets | Verify every referencing course and ownership chain | Person ownership can span academies; unresolved/shared assets require approved association/licensing decision, not automatic reassignment |
| Enrollments | Associate through verified course academy and valid student membership mapping | Keep enrollment ID, source/status and creation/access history; never recreate enrollment to attach metadata |
| Progress/quiz attempts | Follow existing enrollment and parent lesson IDs | Keep completed arrays, answers/scores/limits, last lesson, timestamps and idempotent activity; no percentage reset |
| Certificates | Follow original enrollment/course academy | Preserve verification code, issued snapshot/date and revocation; no reissue or new branding snapshot during association |
| Payment records | Follow proven course/order and provider account/environment references | Preserve order/demo ID, amount minor units, currency, status/refund/provenance; no conversion of USD or demos |
| AI conversations | Associate identifiable user/course threads through proven course mapping | Preserve message/conversation IDs, pagination/clear boundaries; no cross-academy merge or staff-wide access |
| Cleared AI usage | Leave unidentifiable retained totals in restricted global aggregate treatment unless proven otherwise | Do not guess tenant from remaining _id/provider/tokens; do not recover deleted content |
| Video assignments | Follow authorized course/lesson mapping | Keep official/approved/rejected statuses, video/channel IDs, order and timestamps |
| Video discovery jobs | Follow verified parent course and job version | Add trusted tenant to later execution; preserve quota/lease/version; stale job cannot cross scope |
| Saved videos/additional learning | Keep personal user ownership; verify optional course links | Preserve existing composite/hash IDs, notes/resume/history; one video may belong to several academy contexts |
| Notifications/activity/audit | Map only events with trustworthy resource provenance; retain intentional account/platform scope | Preserve read state/event identity; do not send old notifications again or invent tenant audit history |
| Browser/offline data | Versioned local association after approval | Preserve notes/drafts/files; device data is not trusted server evidence; no automatic clearing or grade import |

### 4.2 Safe sequence for a later approved migration

1. Inventory actual records/indexes and build a read-only ownership graph. Report counts, orphans and ambiguity without publishing student data.
2. Owner approves academy identities and mapping evidence. A single “approve all legacy data” shortcut is insufficient where records conflict.
3. Preserve an immutable mapping manifest: existing ID, source relationship, proposed academy, evidence, reviewer, conflicts and expected unchanged fields. Keep it protected, not in public documentation.
4. Prepare and verify an isolated backup restore; define recovery owner and a rollback path that reconciles post-cutover writes.
5. Rehearse additive, idempotent association on an approved copy; retain unique constraints/IDs and validate every parent/child reference.
6. Reconcile exact IDs, attempts/progress/certificates, financial totals by currency/environment/source/status, access rules and current URLs. Counts alone cannot prove relationship preservation.
7. Obtain explicit approval for live changes, cutover and index operations. Do not deploy a half-mapped private tenant system.
8. Keep legacy operation unchanged until an approved cutover can preserve workflows. In the new boundary, unknown associations fail closed; no lazy “default academy” fallback.
9. Run documented regressions and two-academy isolation tests before enabling independent academies.
10. Remove compatibility paths only under a later approved deprecation plan. Rollback must not delete new work, remove tenant filtering or blindly restore an old database over new records.

Critical source warning: server/learning.js enrollment() has business side effects and can reset progress/certificates on demo-to-real conversion. It must not be used as a tenant-association utility. Likewise, do not replay checkout fulfillment, certificate issuance or historical notifications as part of backfill.

## 5. Super Admin security and personal-data policy: approved principles and deferred design

A2 and P3 are approved principles. The operational design and field-level details below remain subject to the stated deferred reviews; this is not a claim of implemented MFA or platform grants.

### 5.1 Role boundaries

| Role | Authority | Explicit exclusions |
|---|---|---|
| Platform Super Admin | Approved global platform operations: plans, academy status, provider configuration, platform security and designated finance | No automatic tenant membership, student impersonation, course editing or private chat browsing; private support access requires scoped audited approval |
| Academy Owner | Own academy governance, team, billing and authorized course operations | Cannot manage platform plans/keys, other academies, global user identity or personal records unrelated to their academy |
| Academy Manager | Delegated own-academy operations within a permission ceiling | Cannot grant owner/platform roles, disable a global user or exceed delegated financial permissions |
| Instructor | Assigned courses, authorized content and relevant learner evidence | No unassigned course/private academy access; no blanket chat/notes access |
| Teaching Assistant | Explicitly assigned support/grading tasks with limited fields | No ownership, platform, billing, unrestricted publishing or privilege grants |
| Student | Own enrolled learning, assessments, certificates, purchases and personal library | No staff operations; enrollment/membership checks apply independently of frontend state |

One identity can hold different memberships in different academies. Current global user.role must not be overwritten each time a user changes academy. Existing student-only endpoints must not become staff-accessible without a deliberate contract change.

### 5.2 Grant, verification, audit, revocation

1. **Bootstrap:** owner explicitly identifies initial named user(s) and a trusted approver. Use a reviewed restricted administrative runbook and non-public grant path; no emailed secret or automatic scan of admin accounts. This document does not execute a bootstrap.
2. **Least privilege:** separate platform security, billing, support and configuration capabilities. Use a separate privileged operating session/profile for sensitive work where feasible; no shared root account.
3. **Authentication:** require reviewed MFA/strong step-up before activating real platform authority; fresh verification for grants, refunds, owner transfer and security changes. Define session expiry, recovery and audit. Existing login alone does not provide these capabilities.
4. **Independent approval:** high-impact grants/recovery require an independent approver where staffing permits. If only one accountable owner exists, approve and document a bootstrap exception with compensating review/recovery controls; do not pretend two-person control exists.
5. **Server verification:** check current active grant/capability on every platform request; academy membership never substitutes. Scope any support session to a tenant, operation, reason, limited duration and case reference.
6. **Audit:** record actor, approver, target, granted capabilities, time, reason, policy version, request/case and result. Redact secrets and private content. Protect the log and monitor privilege changes; append-only application methods alone are not tamper-proof storage.
7. **Revocation:** disable grant, invalidate privileged sessions/tokens and cached authority, cancel unsupported privileged jobs and verify denial. Academy-membership revocation should not globally sign a student out of unrelated academies. Global account compromise may justify broader revocation under explicit platform authority.
8. **Recovery and reviews:** documented emergency access, time-limited activation and post-incident review; scheduled access review and prompt staff offboarding. No permanent hidden bypass account or client-controlled isSuperAdmin flag.

### 5.3 Proposed data access by purpose

| Data | Student | Assigned instructor/TA | Owner/manager | Platform support |
|---|---|---|---|---|
| Global identity credentials/reset/session secrets | Own verified account actions; never raw stored secrets | None | None | Dedicated identity operation only; no raw secrets |
| Course roster/minimal learner profile | Own profile | Assigned course fields needed for teaching | Own academy operation fields | Approved support case/minimal projection |
| Assessment submissions and progress | Own evidence | Assigned course, authorized grading/support | Relevant academy/course oversight | Specific authorized case, no unrelated academy |
| Private AI chats, study/video notes and independent searches | Own content | Only specifically shared content or explicit approved exception | No default access | No blanket access; approved limited purpose/privacy policy |
| Course payment records | Own orders | Minimal summary only if explicitly delegated | Required academy finance fields | Explicit finance/support capability and scope |
| Certificates | Own records; approved public verification DTO | Authorized course oversight | Approved certificate administration | Scoped support/moderation |
| Other academy memberships/performance | Own permitted unified view | None | None | Explicit global operational need, not routine teaching |

Academy ownership is administrative authority, not an unrestricted claim over every learner's identity or personal data. Owner approval must settle consent/support boundaries and any responsibilities involving minors before broad data sharing is enabled.

## 6. Subscription-expiry policy: E4 and 14-calendar-day grace approved

E4 and the **14-calendar-day grace period are APPROVED policy**, not an enabled restriction. Grace timing must use stored UTC instants and clear displayed local dates. Exact start/end boundaries, allowed maintenance, notice wording and the action details below remain deferred for review; the duration itself is settled at 14 calendar days. Pending provider outages/reconciliation need controlled manual review; a frontend success state cannot restore paid SaaS entitlements.

### 6.1 Independent policy dimensions

- SaaS subscription controls academy business entitlements.
- Course enrollment/payment controls student course access.
- Membership/capabilities control who may act for an academy.
- Security suspension controls identified abuse/compromise separately.
- Personal independent learning remains user-owned.
- Local demo mode remains a simulation and does not become real payment or production enrollment.

One boolean such as academy.active must not collapse all these policies. Course refund/revocation still applies to the affected enrollment. Valid global user suspension or academy security containment can override otherwise valid access, with reason, audit and recovery; ordinary delinquency is not a security incident.

### 6.2 Proposed lifecycle

| State | Proposed academy business access | Existing authorized student learning | Billing/security handling |
|---|---|---|---|
| Trial/active | Within verified plan and permissions | Existing enrollment rules | Trial is not verified paid revenue |
| Cancelled at period end | Retain paid-period entitlements until verified effective end | Continue enrollment rules | Do not restrict early because user clicked cancel |
| Past due / grace | Keep current course maintenance, teaching/grading and billing recovery within existing limits; pause new paid sales/new enrollments and new capacity growth | Continue authorized content and normal learning evidence writes | Approved duration: 14 calendar days; exact start/end rules remain deferred. Proposed verified-entitlement-end anchor, retries/notifications and no automatic extension from repeated events remain for review |
| Expired after grace | Restricted staff workspace: billing recovery, scoped records/exports and essential teaching/safety operations; no new academy growth/sales/publishing | Continue valid enrolled learning under existing access terms | Do not revoke enrollment or delete data; host continuation must be funded |
| Security/fraud suspension | Targeted containment according to incident policy | May restrict affected resources/accounts when necessary | Separate reason, authorization, audit and appeal/recovery; not a billing shortcut |
| Renewal verified | Restore authorized plan functions prospectively | Preserve all progress/history | Verify backend/provider state; no new identities/IDs or replayed purchases |

### 6.3 Actions after grace: define “learning continues”

| Action | Proposed operational detail under approved E4; deferred review applies |
|---|---|
| Read enrolled lessons and approved videos | Allow if enrollment/account/resource authorization remains valid |
| Resume, visit and mark complete | Allow; these are necessary writes, not forbidden “read-only” operations |
| Take/submit quizzes and record results | Allow under existing limits/time/anti-cheating rules |
| Issue certificate on earned completion / verify/download existing certificate | Allow under existing course requirements/revocation rules |
| Authorized course materials/downloads | Allow existing resource permissions; no YouTube downloading |
| Personal notes/saved history/independent learning | Preserve ownership and ordinary supported operations |
| Staff grade already assigned work / correct unsafe or broken existing content | Permit narrowly scoped continuity/repair actions, audited; not a hidden route to create/publish new inventory |
| New courses, publication expansion, new seats/team and new paid checkout | Block until verified renewal or explicit audited exception |
| Bulk AI course generation and premium live/storage expansion | Pause; no promise of unfunded consumption |
| Course-reference Tutor/history | Preserve available history/reference mode; provider-dependent generation subject to explicit cost/entitlement policy |
| Paid AI Tutor/practice/video AI | Requires a funded remaining credit balance or approved continuity allowance; never claim unlimited free access |
| Refund/chargeback/reconciliation | Preserve authorized financial dispute and provider processing, independently of sales restrictions |
| Billing recovery, scoped data export and support | Allow necessary owner operations; retention/access safeguards remain |

If monetized AI is unavailable, label it unavailable and offer legitimate existing reference material where supported. Do not claim new practice was generated or code was evaluated when no provider ran. Additional-learning/topic recommendation routes do not all support reference fallback today; implementing graceful restrictions is future work.

### 6.4 Learner terms, costs, and edge cases

- Preserve existing verified active enrollment rules during Phase 1. No automatic learner cutoff is recommended solely because an academy is delinquent.
- Historical records do not establish a purchased access expiry. Do not invent a new 30/90-day cutoff, “lifetime” promise, or entitlement expiration. Actual advertised terms, service funding and closure obligations must be reviewed before setting any new learner access term.
- Distinguish fully verified course payments, free/admin enrollments and demo enrollment. Preserve their current access rules; do not silently convert between sources.
- Define “existing” using server-recorded enrollment/verified checkout timing, not request timestamps. A checkout initiated while eligible but confirmed after cutoff needs deterministic reconciliation: verify/fulfill according to approved grandfathering or handle refund under approved process. Never accept money and silently deny both access and resolution.
- Trials that expire without conversion need explicit treatment; do not assume trial learners have the same commercial promises as historical paid learners.
- No deletion follows nonpayment. Long-term closure/export/transfer is a separately approved continuity plan with notice and retention controls.
- Continuity creates storage/support costs despite lost subscription revenue. Obtain workload/cost estimates and decide who funds baseline delivery before enabling this policy commercially.
- Grace and sales restrictions can improve recovery while protecting learners, but no specific conversion/revenue improvement is claimed. Demo amounts do not offset actual operating costs or count as MRR.
- Refund, legal takedown, fraud, account compromise or explicit enrollment revocation remain separately authorized reasons to restrict affected access.

## 7. Implementation readiness checklist

Status legend: REVIEWED = documented/static evidence exists; PENDING = decision or evidence missing; NOT IMPLEMENTED = future control, not a failed test. Design readiness and production readiness are different gates.

| Area | Current review evidence | Missing information / required gate | Status |
|---|---|---|---|
| Tenant isolation | Context modes/scoped native repositories proposed | Approve selector/error/legacy policy; implement behind disabled onboarding; reject mixed refs/missing scope | REVIEWED design; NOT IMPLEMENTED |
| Route/collection coverage | Security design lists 124 API pairs/27 source-referenced collections | Refresh against future diff; test every reachable private route/lookup/bulk/upsert; actual deployed rows/indexes unverified | REVIEWED inventory; runtime PENDING |
| Permission model | Platform versus tenant capability matrix | Named platform grants, owner/manager ceilings, MFA/step-up/recovery and legacy admin mapping | D2 APPROVED; operational details PENDING |
| Legacy compatibility | IDs/reference invariants and mapping approach | Actual ownership graph, ambiguity resolution, access reconciliation and approved manifest | D1 APPROVED; mapping evidence PENDING |
| Authentication | Existing password/session/token controls source-confirmed | Preserve contracts; define privileged session model and multi-role memberships without rewriting global login | REVIEWED current behavior; future tests PENDING |
| Payment separation | Stripe one-time verification and separate demo records | Approve course/provider account mapping; SaaS billing stays separate; currency/history unchanged | REVIEWED design; external behavior unverified |
| AI conversations | User/course history; cleared usage behavior confirmed | Privacy/retention, tenant retrieval/PDF/usage, title-cache partition and policy for unidentifiable old totals | D4/D5 APPROVED; detailed controls PENDING |
| YouTube/video | Existing generic discovery and assignments | Shared public metadata versus private query cache; scoped assignments/jobs; quota and real playback checks | REVIEWED design; tests PENDING |
| Files/downloads/offline | Owner-checked resources, prepared history, browser key confirmed | Shared asset mapping, tenant byte predicates, storage transition preserving cached files | D1/D4 APPROVED; association details PENDING |
| Background jobs | Discovery leases/timer documented | Trusted system tenant context, suspension/revocation/version checks, shutdown/retry behavior | NOT IMPLEMENTED tenant controls |
| Audit logging | Current audit helper/global views identified | Approval/grant/support/event scope, access and retention; operational integrity/alerts | D2/D5 APPROVED; audit/retention details PENDING |
| Regression testing | Existing suites and two-academy specifications | Approved isolated DB/provider mocks/sandbox; capture actual baseline, execute after authorized implementation | NOT EXECUTED here |
| Rollback | Additive design and reconciliation requirement | Tested restore, post-cutover write handling, rollout/disable plan and named recovery owner | PENDING; no backup/restore run |
| Public visibility | Existing published catalog and previews confirmed | Lifecycle/audience/listing policy and legacy visibility manifest | D3 APPROVED; visibility manifest/details PENDING |
| Subscription expiry | E4 and 14-calendar-day grace approved; detailed continuity actions retained | Timing boundaries, terms, cost funding, notices and in-flight payment handling remain deferred; no enforcement exists | D6/E4 + 14 days APPROVED; enforcement/details NOT APPROVED |
| Deployment assumptions | Modular monolith/shared Mongo design | Real Mongo topology/transaction support, secret management, proxy/CORS/domain assumptions and capacity | Unverified |
| Change authorization | Documentation-only scope honored | Explicit source-edit/test scope approval; no implied migration or production release authorization | PENDING |

### Staged readiness verdict

**Gate A — owner policy selections:** COMPLETE for D1=L3, D2=A2, D3=V3, D4=P3, D5=R3 and D6=E4 with 14 calendar days of grace. Detailed operational requirements and safeguards are not automatically resolved.

**Gate B — bounded Phase 1 implementation approval:** not yet satisfied. Policy selections D1–D6 and the 14-day grace period are approved. Owner must still identify operator responsibilities, resolve or explicitly defer dependent operational details, and separately authorize isolated test setup and the concrete source-change scope. Keep deferred features disabled; do not guess missing details. Source-code implementation remains NOT APPROVED.

**Gate C — real data association/migration:** blocked until actual mapping, backup/restore rehearsal, dry-run/reconciliation and separate approval. Not every Gate C production artifact is required merely to authorize non-production code development; it is required before changing live data.

**Gate D — independent-academy enablement/production:** blocked until complete route/repository guards, two-academy and legacy regressions, operational controls and documented rollout/rollback pass. No security or production-readiness certification is provided.

## 8. Remaining risks and missing information

1. Real course/asset ownership, existing admin responsibilities and independent-business boundaries have not been established from database records.
2. Existing user/course IDs are stable but do not prove authorization. Native query coverage must be enforced in predicates, aggregates, bulk writes and maintenance paths.
3. Global role checks conflict with different membership roles across academies; adapting them can lock users out or over-grant unless legacy workflow tests precede conversion.
4. Anonymous cleared Tutor usage cannot be reliably tenant-attributed; generated outline/query cache partitioning is still needed.
5. Shared personal video IDs/course associations and device-local data cannot safely be forced into a single-tenant schema.
6. V3 public-visibility and P3 minimum-access principles are approved; detailed catalog/certificate/review/sharing rules and historical learner terms remain deferred. No retroactive visibility or access changes are authorized.
7. Current enrollment helper side effects can destroy demo progress if misused during mapping; payment callbacks/refunds need consistent scope and idempotency.
8. MFA/step-up, separate platform grant storage and privileged-session revocation are proposed, not implemented.
9. Retention/deletion responsibilities, applicable obligations, processor/backups behavior and recovery policy need owner/qualified review; no blanket duration is justified.
10. Paid provider usage, hosting cost, delinquent-academy continuity funding and closure arrangements are unknown. No SaaS payment/provider integration was tested.
11. Existing automated tests can seed/write/drop a database. They need a deliberately approved isolated environment, not execution during this documentation task.
12. No backup/restore evidence, migration rehearsal, deployed-index validation, load baseline, security scan or production journey evidence exists from this task.
13. Existing Git changes must be preserved during later work. A dirty checkout is not a release tag or tested rollback artifact.

## 9. Final approval checklist

The six policy-selection boxes below are checked solely because the owner explicitly approved those choices. Deferred requirements and every execution authorization remain unchecked or unapproved; no code, database, financial or rollout approval is implied.

### Owner policy selections

- [x] D1: APPROVED — L3. Preserve a reviewed legacy cohort for one explicitly identified legacy academy; split only ownership that can be verified.
- [x] D2: APPROVED — A2. Use explicit, named platform-level grants, separate from academy memberships.
- [x] D3: APPROVED — V3. Separate course lifecycle, audience visibility and marketplace listing.
- [x] D4: APPROVED — P3. Apply purpose-based minimum access, private by default.
- [x] D5: APPROVED — R3. Use category-based retention, reviewed deletion and backup handling.
- [x] D6: APPROVED — E4. Restrict academy business growth after the grace period while preserving authorized existing learner access under the approved policy. Grace period: 14 calendar days.

### Deferred requirements — not resolved by policy selection

- [ ] Identify the legacy academy, accountable owner user ID, administrator/instructor memberships and reviewed mapping/visibility manifests.
- [ ] Name platform operators/approvers and approve detailed privilege, MFA/step-up, support, recovery and revocation procedures.
- [ ] Resolve detailed audience/public fields, selected-content sharing, personal-data associations and privacy exceptions.
- [ ] Approve category retention schedules, responsible operators, backup handling and deletion/recovery procedures before automation.
- [ ] Resolve D6 timing boundaries, action rules, learner terms, continuity/AI funding, notices and in-flight payment handling. The 14-calendar-day duration is already approved.
- [ ] Provide the isolated test arrangement and mapping/restore/rollback evidence required by the staged gates.

### Separate execution authorizations — NOT APPROVED

- [ ] Approve only a stated incremental Phase 1 source implementation scope, with new academy onboarding disabled and current workflows protected.
- [ ] Approve the isolated regression/security test arrangement and permitted provider mocks/sandbox effects.
- [ ] Require a reviewed actual mapping manifest and tested backup/restore before requesting any live migration approval.
- [ ] Keep production database/index changes, environment/packages, real financial integrations, destructive operations and rollout outside generic design approval.
- [ ] Require implementation results, changed-file report, executed-test evidence, remaining issues and rollback review before production enablement.

Suggested separate execution-authorization format:
“Retain the recorded D1–D6 approvals and the 14-calendar-day grace period. Authorize only [specific next scope]. Resolve [listed details] and keep [deferred items] disabled. No additional migration, financial/configuration change or production rollout is approved unless explicitly named.”
This is a future template, not authorization already given.

**Final status:** D1=L3, D2=A2, D3=V3, D4=P3, D5=R3 and D6=E4 are APPROVED policy decisions; the D6 grace period is 14 calendar days. Source-code implementation, database schema changes/migrations, live association/backfill, production deployment/rollout, and payment/billing/financial configuration changes remain NOT APPROVED. Deferred requirements and safeguards remain in force. No Phase 1 implementation has started. Stop and wait for separate explicit owner authorization before any implementation work.
