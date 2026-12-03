# SaaS Requirements and Traceability

All requirements below describe the target system, not current delivered functionality. Policy status is centralized in [Approval Record](Approval-Record.md).

## Product and financial boundaries

| ID | Requirement | Existing reuse / missing work | Acceptance gate |
|---|---|---|---|
| BUS-01 | Main website markets EduNex infrastructure to instructors, not one shared academy | Reuse PublicLayout/Header; new SaaS copy/pages | Root site, course-link compatibility and truthful feature availability |
| BUS-02 | Independent academy per subscribed instructor; multiple simultaneous customers | No active registry/foundation | Two-academy isolation and canonical ownership |
| BUS-03 | 1/3/6/12-month offers with manual renewal | New plan/quote/term/payment services | Each term is granted once from verified payment; no automatic charge |
| BUS-04 | Configurable prices/currency/features/quotas/discounts/recommendation/availability | Current course USD pricing is a separate concern | No invented default commercial values; immutable purchased snapshots |
| BUS-05 | Separate SaaS receipts, instructor course receipts and demo simulations | Reuse old course orders/refunds; new SaaS books | No cross-purpose financial sum, grant or refund action |
| BUS-06 | Existing LMS/user/history stays the foundation | Existing modules retained | IDs, links, paid access, progress and certificates preserve under reviewed migration |
| BUS-07 | Pakistan-supported payment options evaluated before selection | Existing Stripe adapter is not merchant eligibility | Provider/merchant capability and commercial approval |

## Public experience

PUB-01: responsive Home/Features/Solutions/Pricing/How It Works/About/Contact/Login/Start Your Academy navigation.  
PUB-02: headline “Launch Your Own Online Academy with EduNex”, clear value proposition, primary start CTA, secondary feature CTA and labeled dashboard-layout preview.  
PUB-03: four pricing cards driven by configured published plan versions; unavailable plans show an honest state, not fake prices or a purchase action that fails silently.  
PUB-04: Instructor Registration reuses global identity/verification, records instructor intent, then verified term purchase activates academy access.  
PUB-05: About, Contact, FAQ, Terms, Privacy, Refund and Subscription pages require real approved content and backend submission/delivery where applicable.  
PUB-06: preserve /explore, /courses/:id, /preview/:id/:lesson and certificate links through the approved legacy academy mapping. No automatic shared marketplace is introduced.  
PUB-07: feature cards cover academy, courses, students, AI, YouTube, assessments, certificates, live classes, analytics, payments, branding and progress. Unbuilt features must be clearly planned or withheld from current-sale claims.

## Platform operations

PLT-01: separate named-grant SaaS Owner/Super Admin interface; no global-LMS-admin promotion.  
PLT-02: Technical Admin gets only reviewed operational permissions; no standing cross-tenant private-data or financial bypass.  
PLT-03: all 21 navigation items have explicit data/actions/permissions/state handling, specified in [Navigation](SaaS-Admin-Navigation-Specification.md).  
PLT-04: academy/instructor lists support search, subscription/payment/academy filters, stable pagination and purpose-limited profiles.  
PLT-05: plans publish new immutable versions; edits/deactivation do not alter paid terms; price/discount/grace/limit changes are authorized and audited.  
PLT-06: active/pending/suspended/expired indicators reflect separate account, entitlement and payment states.  
PLT-07: support, notifications, announcements, reports and audit history use real backend records; export scope equals interactive scope.  
PLT-08: subscription analytics use only their verified ledger. Metrics and comparison graphs must state timezone, currency, recognition basis and manual-renewal interpretation.

## Academy operations

TEN-01: own dashboard, course editor/publish/draft/pricing/thumbnail/video/YouTube, students/enrollments, quizzes, assignments, certificates, authorized progress and sales.  
TEN-02: preserve existing assigned-course rules; the instructor gains academy authority through verified membership, not a client tenantId or global admin role.  
TEN-03: brand name/logo/description/colors/banner/profile/contact/social/catalog appearance are structured and permission controlled.  
TEN-04: academy billing displays term start/end, renewal quote, invoices, verified payment history, failures, grace and restoration notices.  
TEN-05: AI configuration is academy opt-in, limited to approved providers/materials/budgets.  
TEN-06: live classroom, assignments and instructor/student support require authoritative backend services before being sold as current capabilities.  
TEN-07: subscription expiry never deletes content or enrollment history; existing learners retain permitted lessons, progress, quizzes and certificate actions under the approved continuity policy.

## Student experience

STU-01: academy-specific home/catalog/course/instructor pages, sign-in/registration, checkout and learning dashboard.  
STU-02: one global identity may hold valid enrollments at multiple academies; the student can reach both purchases without exposing them to unrelated instructors.  
STU-03: preserve player, notes/resources, quizzes, assignments, certificates, Tutor, downloads, notifications, progress and profile behaviors; browser previews must be migrated deliberately.  
STU-04: student course payment is bound server-side to course, academy and approved merchant; free enrollment and demo remain separately gated.  
STU-05: students have no SaaS business console/navigation/data access. Private instructor data remains protected even by guessed IDs.

## Security and operations

SEC-01: backend authentication, permission, membership/enrollment and resource association checks on every private route and action.  
SEC-02: native read/update/delete/upsert/count/distinct/aggregate/lookup/facet/bulk operations must be covered, including jobs and exports.  
SEC-03: global accounts and personal learning remain distinct from tenant-owned resources.  
SEC-04: payment signatures/current status, idempotency, replay/out-of-order/refund reconciliation and environment/account checks precede grants.  
SEC-05: no frontend secrets, arbitrary uploaded scripts, unverified domain resolution, public private-file URLs or unsafe code execution.  
SEC-06: immutable/durable financial provenance, audit trails, revocable named grants, retained legal holds and reviewed deletion.  
OPS-01: bounded queries/indexes, durable queues/leases, provider timeouts/retries, per-tenant budgets, monitoring and graceful shutdown.  
OPS-02: source backup, consistent DB backup, isolated restore and reversible manifest before data association.  
OPS-03: safe staging, provider sandboxes and synthetic fixtures; no live financial/payout/deployment changes without approval.

## Conflicts requiring explicit treatment

- Manual renewal means recurring-charge automation is not the initial default. “MRR/ARR” must not imply guaranteed automatic renewals.
- New configurable grace must preserve the earlier 14-day numeric baseline until another policy is approved.
- Current instructor writes require LMS admin; new academy permission checks must replace that restriction incrementally without granting platform privileges.
- Current single-merchant Stripe source is not direct instructor settlement support.
- The requested public SaaS first experience changes root presentation; existing student URLs/legacy academy rights still require preservation.
- “Live” schedule labels and browser grade/message screens do not establish current production services.
- All final requested features remain target scope. A smaller pilot requires an explicitly approved phase/feature release definition; this pack does not silently drop menu items.
