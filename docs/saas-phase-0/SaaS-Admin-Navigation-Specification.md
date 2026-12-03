# SaaS Admin Navigation and Functional Contracts

No screens below are implemented by this document. Every final-release menu item requires a real backend/data/action contract; do not create 20 placeholder pages.

## Shell and authority

Group the sidebar into Overview, Customers, Billing, Operations and Governance, with Profile/Logout at the bottom. Retain all requested items; use collapse/tooltips/keyboard access rather than one overwhelming list.

Every API checks an explicit named platform capability. Existing global LMS admin status, an academy owner membership or a UI-selected role does not grant platform access. Technical Admin only sees its approved subset.

Proposed capabilities below are design names requiring a reviewed permission catalog.

| # | Menu / proposed UI route | Data and meaningful functionality | Required purpose/capability | Acceptance / important states |
|---|---|---|---|---|
| 1 | Dashboard /saas-admin | Real instructor/academy/subscription/payment metrics and trend/action panels | platform.overview.read | Correct definitions/currency; zero-data and stale-reconciliation state; no course/demo sums |
| 2 | Instructors /saas-admin/instructors | Search/filter account+academy/payment/term status; profile/registration/term/support/audit views; scoped activate/suspend decisions | platform.instructors.read/manage | Show suspension scope; never implicitly disable unrelated global learning |
| 3 | Academies/Tenants /saas-admin/academies | Owner, created date, status, URL, course/student count, measured storage/usage; reasoned suspend/reactivate | platform.academies.read/manage | Canonical ownership; technical limit vs paid entitlement distinguished; activity/finance projections consistent |
| 4 | Subscription Plans /saas-admin/plans | Draft/edit/publish/deactivate versions, duration/currency/prices, features/limits/discount/recommendation and renewal settings | platform.plans.manage | Four durations; manual default; immutable purchased snapshots; no invented quotas |
| 5 | Subscriptions /saas-admin/subscriptions | Current/historical terms, expiry/grace/failures, manual renewal, reviewed upgrade/downgrade/cancel history | platform.subscriptions.read/manage | Payment failure versus still-active paid term; no success-redirect activation |
| 6 | Subscription Payments /saas-admin/payments | Filter verified transactions/failures, reconciliation, refund review and status lookup | platform.finance.read/refund | Confirm account/environment/purpose, refundable remainder, audit/step-up; no fabricated completion |
| 7 | Demo Payments /saas-admin/demo-payments | Subscription-demo request queue, pending/approved/rejected/failed/cancelled filters, safe detail, authorized approve/reject and audit/grant status; no academy-private buyer directory | platform.demo-payments.read/review | No client activation; compare-and-set decision; environment/mode/purpose isolation; approved amounts remain DEMO |
| 8 | Revenue Overview /saas-admin/revenue | Date/currency/basis filters; required separate comparison graphs; gross/refunds/net/normalized values | platform.finance.analytics | Subscription-only ledger, no mixed currency, qualified manual MRR/ARR equivalents |
| 9 | Invoices /saas-admin/invoices | Issuer/customer/term snapshots, due/paid/void/credit history, permitted download/resend | platform.invoices.read/manage | Number uniqueness, native currency, no destructive edits to issued documents |
| 10 | Platform Analytics /saas-admin/analytics | Registration/conversion/renewal/failure/growth and operational usage from scoped definitions | platform.analytics.read | Distinct users vs memberships, published time basis, real denominator/zero states |
| 11 | Notifications /saas-admin/notifications | Own authorized event feed, read state, routing/preferences/delivery status where permitted | platform.notifications.self/manage | Recipient/scope tested; deduplicated events and failure/retry visibility |
| 12 | Support Tickets /saas-admin/support | Instructor-to-EduNex queue, assignment, status/reply/history/response time | platform.support.read/reply/assign | No silent access to academy student tickets; scoped attachments and audited support exceptions |
| 13 | Announcements /saas-admin/announcements | Compose/review/publish/schedule/withdraw to configured instructor/platform audiences | platform.announcements.manage | Explicit target/expiry/preview; no XSS or cross-audience broadcast |
| 14 | Reports /saas-admin/reports | Asynchronous bounded exports with selected filters and audit/download expiry | platform.reports.export | Same scope as screen, CSV formula protection, no private columns added |
| 15 | Audit Logs /saas-admin/audit | Filter actor/action/subject/result/time; inspect approved administrative provenance | platform.audit.read | No log editing/deletion UI; redact secrets; retention/holds respected |
| 16 | Roles and Permissions /saas-admin/roles | Review named grants, request/approve/revoke/expire and effective capability history | platform.grants.manage | No self-escalation, academy role confusion or undocumented emergency override |
| 17 | Platform Settings /saas-admin/settings | Versioned business identity, product/policy/branding/notification settings and reviewed grace configuration | platform.settings.manage | Preserve paid-term snapshots and effective dates; no raw secrets mixed into general settings |
| 18 | Security Settings /saas-admin/security | Session/operator security, step-up/MFA configuration, incidents and approved emergency-access workflow | platform.security.manage | Implementation review for credential/access expansion; reason, expiry, audit and recovery |
| 19 | Profile /saas-admin/profile | Own identity/profile/preferences and explicit session/account actions | identity.self | Cannot change own platform/academy permissions through profile JSON |
| 20 | Logout | Existing server logout/session invalidation | authenticated self | End session, clear visible private state; do not delete learning or history |

## Dashboard metric dictionary

- Total instructors: distinct approved instructor commercial profiles, not every global user.
- Active instructors: distinct eligible operators of active academies/current authorized service; define multiple memberships without double counting.
- Pending instructors: unfinished verification/onboarding/initial purchase, with separate reasons.
- Suspended instructors: explicitly scoped commercial/security state; not every expired term.
- Total academies: registry records under the selected status scope.
- Active subscriptions: valid paid service relationships; future prepaid terms do not double count.
- Expired/expiring/renewals: derived from authoritative service windows and configured reminder/grace policy.
- Pending/failed payments: distinct current collectible invoices versus failed attempts; abandoned checkout is not income.
- SaaS revenue: verified subscription book only.
- MRR/ARR request: qualified manual-normalized equivalents as proposed in the payment design; not guaranteed renewal revenue.

## Interaction requirements

Server pagination/sort/filter, accessible tables, persistent filter URL state, safe deep links, skeleton/error/no-result states, retry without duplicate mutation, confirmation/step-up for sensitive actions and real completion toasts.

Global search includes only permission-eligible academy/instructor/subscription/invoice/support summaries. Students and ordinary academy members receive no platform results.

## Proposed API groupings

/api/platform/overview; /instructors; /academies; /plans; /subscriptions; /payments; /revenue; /invoices; /integration-metadata; /notifications; /support; /announcements; /reports; /audit; /grants; /settings; /security.

These are future design namespaces, not current registered endpoints. Profile/logout reuse the existing identity boundary where practical.

## Release gate

Each row requires a route/permission test, real database fixture, positive action, unauthorized denial, validation/error/empty/loading behavior and responsive/keyboard check. A hidden future feature must not be counted as implemented; a pilot's reduced navigation must be explicitly approved.

## Latest navigation reconciliation — 24 November 2026

The table now follows the latest 20-item request, with dedicated Demo Payments. Student aggregate counts remain under authorized academy/analytics views; removal of the standalone Students Overview menu does not authorize private learning-data access. Future approved provider configuration belongs under Platform Settings; no current gateway connection is requested. Preserve the former Payment Settings security contract: capability-gated account/environment metadata, secret references only, separate financial approval/audit and no live charges from test controls. Manual renewal and separate real/demo SaaS/course reporting remain mandatory. No screens were implemented in this documentation update.
