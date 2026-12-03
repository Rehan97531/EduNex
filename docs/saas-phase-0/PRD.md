# EduNex Instructor SaaS — Product Requirements

## Latest master requirements — 24 November 2026

Current development is demo-only, with authorized server-side approval for both SaaS and student purchases. No live gateway is connected. Subscription terms remain 1/3/6/12 calendar months with manual renewal and the approved 14-calendar-day grace baseline. Demo request statuses now include cancelled as well as pending/approved/rejected/failed. See [Demo architecture](../saas-phase-0-5/DEMO-PAYMENT-ARCHITECTURE.md) for proposed cancellation guards; details remain reviewable.

Acquisition in current development uses a pending demo request and authorized SaaS approval instead of hosted live checkout. The older hosted-checkout journey below describes a future separately approved live stage. SaaS Admin now follows the latest 20-item menu with Demo Payments. Phase 7 separately covers verified domains/SSL and real direct-to-instructor merchant payments; no platform-collected settlement assumption. Four platform/workspace experiences plus tenant-branded public academy views preserve one global student identity.

Owner requested final implementation plan before code changes. [Roadmap](Implementation-Roadmap.md) contains the exact bounded Phase 1 proposal, dependencies, migration/rollback gates and compatibility report. No previous implementation or production permission is inferred.

Version: Phase 0 review baseline, 23 November 2026. This replaces neither application code nor historical approval records. See [Requirements](SaaS-Requirements.md) for IDs and [Approval Record](Approval-Record.md) for policy status.

## Product outcome

A teacher buys a fixed-duration, manually renewed EduNex service term and operates an independent academy using the existing LMS engine. EduNex manages its own customers, service terms and subscription revenue. Each instructor manages teaching and separate course sales. Students experience the academy that teaches them.

The differentiator is complete education-business infrastructure plus existing contextual multilingual learning tools—not a new generic course player and not an automatically introduced central marketplace.

## Personas and authority

| Persona | Primary job | Must not receive by implication |
|---|---|---|
| SaaS Owner/Super Admin | Manage the platform business and approved operators | Private learner chat/notes or every academy teaching role |
| Technical Admin | Diagnose approved operational issues | Billing/grant authority or permanent unrestricted student access |
| Academy Owner | Operate own education business and renew service | Platform authority or another academy's records |
| Instructor/staff | Teach assigned courses and support own learners | Unassigned course control or unrelated payment/billing data |
| Student | Learn from one or more academies through one identity | Instructor/owner/platform APIs |
| Visitor | Evaluate EduNex or a specific academy | Private registry, contacts or learner data |

## Initial commercial offering

Four configured offers: Monthly (1 month), Quarterly (3), Half-Yearly (6), Yearly (12). Duration is not a capability tier; do not silently reinstate old Free/Pro/Business labels. Each published version must state currency, amount, applicable discounts, validity, included features, limits and renewal/refund terms.

Manual renewal is a fresh verified purchase with an immutable quote/term snapshot. No saved-card charge or recurring debit consent is assumed. Exact prices, quotas, tax treatment and gateway fees remain owner/provider decisions.

## User journeys

### Instructor acquisition

Main SaaS home → features/solutions → configured pricing → create or reuse global account → verify identity → choose offer → review issuer/amount/currency/dates/policy → hosted checkout → server verifies payment → academy membership/term active → own instructor workspace.

A success redirect only shows verification progress. Failure/abandonment retains a recoverable onboarding state and cannot activate an academy.

### Existing instructor/account

Sign in → verified context selector → existing LMS workspace stays available → request an academy/service quote with the same user ID → paid activation adds academy membership without erasing legacy role/history.

### Student learning

Visit verified academy → scoped catalog → sign in/register existing global identity → purchase/free-enroll → own learning/player/quiz/Tutor/downloads → measured progress/certificate under existing rules. Another academy purchase uses the same account; instructors see only their relevant teaching relationships.

### Manual renewal and delinquency

Expiry reminder → renewal page → reviewed current quote → verified new payment → new/extended term → eligible management restored. Failed renewal does not shorten the existing paid term. Expiry enters the approved grace/action policy; no content or history is deleted.

### Platform operations

Explicit operator login → business dashboard → filtered academy/instructor profile → term/invoice/payment history → approved support/suspension/plan action → confirmation/step-up where required → backend enforcement and audit record.

### Support

Course learner → academy ticket → authorized teaching staff. Academy owner → EduNex platform ticket → scoped SaaS support staff. Audiences, attachments and histories never silently merge.

## Success criteria and metrics

- Paid term activates at most once after authoritative verification; false activation count must be zero.
- No cross-academy private retrieval/mutation in backend tests, exports, files, AI or jobs.
- Existing legitimate course URLs, identities, progress and certificates preserve through staged migration.
- Enrollment, course purchase and learning remain usable under explicitly tested lifecycle/refund conditions.
- Operational conversion/activation/renewal/failure metrics use real records with documented denominators.
- New owner onboarding and an empty academy provide a clear next action without invented analytics.
- Manual-renewal monthly normalized value is labeled separately from cash receipts and accounting-recognized revenue.

Numeric commercial growth/latency/SLO targets require owner/infrastructure review; they are not invented in this PRD.

## Interface scope

1. SaaS public website and all requested informational/legal/account pages.
2. Dedicated 21-item SaaS business console.
3. Academy owner/instructor workspace using current editor and learning management.
4. Academy public/student experience with shared identity.
5. Future verified subdomain/custom-domain routing and secure session handoff.

All important controls need real handlers, backend permissions, validation and loading/error/empty/success states. A prototype or browser-only preview does not satisfy release acceptance.

## Release approach

Follow phases 0–9 exactly as [Roadmap](Implementation-Roadmap.md). No feature implementation in Phase 0. Every phase needs a reviewable change set, stated data impact, tests/results, rollback and explicit next-phase approval. An MVP/pilot cannot be called commercially complete while required permission, payment, legal, support or data-safety gates are unresolved.

## Commercial release acceptance

The final platform requires real provider-sandbox verification, reviewed merchant/payment routing, tenant security regressions, preserved legacy workflows, working support/notifications/legal pages, accurate separate books, accessible responsive interfaces and verified operations/backups. Production readiness is not established by a successful frontend build or by archived test results.
