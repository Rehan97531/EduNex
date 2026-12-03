# Phase 0.5 — Decision Register

Date: 23 November 2026. **Status: demo requirement recorded; detailed design awaiting Owner review. DOCUMENTATION ONLY.**

## Confirmed Owner requirements

| ID | Requirement | Status |
|---|---|---|
| DP1 | Current development uses Demo Payment for SaaS subscriptions AND paid student courses; no real gateway hookup now | CONFIRMED requirement |
| DP2 | No real charges or real card information; prominent DEMO labels and unique references | CONFIRMED requirement |
| DP3 | SaaS Admin reviews SaaS demo requests; only authorized server-side approval activates demo subscription | CONFIRMED requirement |
| DP4 | Relevant authorized academy instructor reviews course demos; approval grants correctly attributed demo enrollment | CONFIRMED requirement |
| DP5 | Pending, approved/successful, rejected, failed and cancelled outcomes; own histories, notifications, search/filters/details | CONFIRMED requirement |
| DP6 | Separate real/demo SaaS and real/demo course books; demos excluded from actual revenue/MRR/ARR/earnings/settlements | CONFIRMED requirement |
| DP7 | Demo only in development/testing or explicitly authorized environment; production cannot silently permit fake payments | CONFIRMED requirement |
| DP8 | Server authorization, tenant isolation, idempotency and audited review; never client-only activation | CONFIRMED requirement |
| DP9 | Terms 1/3/6/12 months; manual renewal, no automatic recurring deduction | CONFIRMED requirement; retains earlier decision |
| DP10 | Future live adapters with provider verification, signed webhooks, refunds and reconciliation | FUTURE requirement; integration NOT AUTHORIZED |
| DP11 | Phase 0.5 documentation only, stop for explicit approval before implementation | AUTHORIZED CURRENT SCOPE |

These requirements revise development priority: earlier provider comparisons remain future feasibility evidence, not authorization to integrate. Proposed technical details below do not become approved by being recorded.

## Existing policy and operational gates retained

D1=L3, D2=A2, D3=V3, D4=P3, D5=R3, D6=E4 remain approved as historical policies; **14 calendar days** is the last approved numeric grace. No ownership guesses, automatic admin promotion, privacy bypass, record deletion, learner access loss, deployment or financial-routing change follows from demo requirements. Existing [approval record](../saas-phase-0/Approval-Record.md) and [historical policy decisions](../EDUNEX_PHASE_1_APPROVAL_DECISIONS.md) remain intact.

Global users stay global. Reviewed legacy academy identity/course manifest, authoritative MongoDB source, consistent backup/isolated restore and reversible mapping remain unresolved. No migration, reseeding, enrollment recreation, certificate recreation, old event replay or source cleanup is authorized.

## Decisions still required

| ID | Review item | Recommended proposal / unresolved choice |
|---|---|---|
| DR1 | Detailed technical design and implementation scope | Review [Demo architecture](DEMO-PAYMENT-ARCHITECTURE.md), then separately authorize bounded source and isolated test work |
| DR2 | Reviewer permissions and conflict of interest | Separate platform subscription review from academy/course review; independent reviewer recommended; delegation/no-reviewer fallback unresolved |
| DR3 | Environment governance | Development/test allowlist and production default deny; exceptional production demonstration needs explicit bounded owner approval |
| DR4 | Configured demo offers | Approve amounts/currencies/feature quotas and cost budgets; no numeric values invented |
| DR5 | Quote expiry, retry and correction | Define pending quote expiration/repricing, new attempts, corrective revocation/simulated reversal; no real refund performed |
| DR6 | Service-term dates and grace | Calendar arithmetic/overlap/timezone, configurable grace bounds/effective dates, continuity action matrix; preserve14-day baseline |
| DR7 | Storage/transaction topology | Review extending existing demoPayments versus purpose-specific requests, additive indexes and tested transaction/saga behavior |
| DR8 | Privacy/retention/delivery | Category schedules, buyer contact use, revoked recipients, optional email provider; no external messages sent |
| DR9 | Demo to live transition | No financial reclassification; reviewed progress-preserving compatibility, new live verified grant and separate merchant approval |
| DR10 | Live commercial arrangements | Pakistan provider, underwriting, invoice/tax/refund responsibilities, instructor recipient support and settlements remain deferred |

## Documentation map

- [Payment provider decision](PAYMENT-PROVIDER-DECISION.md)
- [SaaS pricing and quotas](SAAS-PRICING-AND-QUOTAS.md)
- [Payment architecture](Payment-Architecture.md)
- [Security plan](Security-Plan.md)
- [Demo payment architecture](DEMO-PAYMENT-ARCHITECTURE.md)
- [Main architecture](../saas-phase-0/Architecture.md), updated with Phase 0.5 addendum

## Approval checklist and stop point

- [x] Record Owner's current demo-only development requirement and manual renewal.
- [x] Document both flows, scoped approvals/notifications, states, schema proposal and financial separation.
- [x] Identify current automatic-course-demo mismatch without changing it.
- [ ] Owner approves detailed Phase 0.5 design and resolves implementation-blocking choices.
- [ ] Owner separately authorizes bounded code/config/schema work and isolated test scope.
- [ ] Owner approves any live data mapping/migration after backup/restore/rollback evidence.
- [ ] Owner separately approves live gateway/merchant, production financial operations and deployment.

No source implementation, database access/migration, environment changes, gateway connection or real subscription activation was performed. No application tests were executed. Stop after documentation verification.

## Latest review — 24 November 2026

The new master prompt adds Cancelled demo-request status and specifies a 20-item SaaS Admin navigation with Demo Payments. Requirement inclusion is confirmed; payer-only pending cancellation, race handling and delegated reviewer policy are documented as proposals in [Demo architecture](DEMO-PAYMENT-ARCHITECTURE.md). No real refunds or grant reversal are implied.

In response to the scope clarification, the Owner chose “Pehle final implementation plan dikhao.” The [updated final implementation plan](../saas-phase-0/Implementation-Roadmap.md) is ready for review; Phase 1 code/schema/test implementation is NOT approved. Pending prices/quotas/legacy ownership/platform operators and all previous safeguards remain.
