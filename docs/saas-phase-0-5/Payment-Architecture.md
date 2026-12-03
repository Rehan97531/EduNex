# Payment Architecture — Phase 0.5 Addendum

**Design only.** Current requirement is a gateway-free Demo Mode for both business purposes. Earlier [payment-flow design](../saas-phase-0/Subscription-and-Payment-Flow.md) remains applicable to future live verification and accounting, with this addendum controlling current development payment intent.

## Boundaries

Identity/session -> server environment policy -> verified platform or academy context -> immutable quote -> purpose/mode-specific adapter -> decision/event inbox -> idempotent fulfillment -> audit/outbox -> segregated reports.

Two purpose handlers: saas_term grants an academy service term; course_purchase grants the matching learner entitlement. Two mode adapters: demo uses an authorized human approval on the server; live later uses verified provider evidence. Shared infrastructure does not allow interchangeable credentials, receipts, invoices, grants or report filters.

A transaction binds mode, environment, purpose, payer, academy/intent, course where applicable, amount, currency and quote version. These cannot be switched by a review payload. Server policy governs which adapter is available; no silent live fallback.

## Processing guarantees

- Submission persists pending; no browser callback or posted status can activate access.
- Unique transaction reference and request idempotency; terminal failed/rejected retries use new linked attempts.
- Compare-and-set pending reviews; unique invoice/grant identity; audit and notification outbox.
- Verified database transaction topology or reviewed recoverable saga required before implementation. Do not claim atomicity without testing it.
- Approved decision and applied access are separate; reconciliation retries grant work, not a second payment.
- Academy service failure does not remove existing student-paid learning rights.
- Notifications use minimal scoped DTOs; email is optional configured transport, not an authority source.
- Demo submission/approval/access blocked outside authorized environment, production default off.

## Four books and later live transition

Keep real SaaS, demo SaaS, real academy course and demo academy course records logically separate. Live-provider sandbox transactions are non-real, additionally partitioned by provider environment. Both SaaS and course demos display simulated counts/amounts only. Course sales are not SaaS revenue or payout balances.

No conversion of demo receipts/grants to live financial evidence; future verified live purchase creates new evidence. Preserve IDs/history/progress through reviewed compatibility logic. No real payment routing, commission, payout, refund operation or gateway hookup is authorized.

Detailed schemas, transitions, notification payloads, UI and acceptance tests: [Demo Payment Architecture](DEMO-PAYMENT-ARCHITECTURE.md). Pricing: [Pricing and Quotas](SAAS-PRICING-AND-QUOTAS.md). Controls: [Security Plan](Security-Plan.md).
