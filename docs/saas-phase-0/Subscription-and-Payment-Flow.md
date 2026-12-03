# Subscription, Course Payment and Revenue Design

## Phase 0.5 precedence — Demo Payment first

The Owner now explicitly requires a gateway-free Demo Payment System for SaaS subscriptions AND paid course purchases in development/testing. Live payment flows in this document remain future designs. Do not connect any gateway or activate real subscriptions in Phase 0.5.

For demo: server creates pending quote/request -> scoped authorized reviewer approves/rejects -> unique demo term/enrollment grant -> audit/outbox and truthful grant-status notification. Failed simulations grant no access. Subscription reviewer is an explicitly authorized SaaS Admin; course reviewer is authorized within the canonical academy/course. No automatic approval or client status is authoritative. Manual renewal remains mandatory; no recurring debit.

Four categories stay separate: real SaaS, demo SaaS, real course, demo course. No simulated amount enters actual revenue/MRR/ARR/earnings/settlements; provider test receipts are also non-real. No demo-to-live financial reclassification. See [full Demo architecture](../saas-phase-0-5/DEMO-PAYMENT-ARCHITECTURE.md) and [payment addendum](../saas-phase-0-5/Payment-Architecture.md). Current automatic course demo code is a documented gap, not changed behavior.


Design only. Confirmations and outstanding commercial choices are in [Approval Record](Approval-Record.md).

## 1. Two financial systems

| Concern | SaaS service term | Instructor course purchase |
|---|---|---|
| Buyer | Instructor/academy customer | Student |
| Seller/issuer | EduNex company | Approved instructor merchant, or another expressly approved arrangement |
| Purpose | saas_term | course_purchase |
| Source of access | Verified service-term grant and academy membership | Verified/free authorized enrollment |
| Canonical records | New quote/invoice/subscriptionPayment/term | Existing course/order/enrollment plus future merchant/tenant metadata |
| Reporting | EduNex subscription business book | Instructor course book; never SaaS revenue |
| Expiry/refund effect | Reviewed service-growth/continuity policy | Existing course access/refund policy |
| Simulation | Explicit sandbox/demo segregation | Existing demoPayments remains simulation only |

Do not infer marketplace payouts from the existing Stripe client. Existing checkout creates ordinary one-time charges under the configured account; direct instructor settlement is not implemented.

## 2. Manual term purchase and activation

```mermaid
sequenceDiagram
    participant I as Instructor
    participant A as EduNex API
    participant G as Approved gateway
    participant D as Durable records
    I->>A: Choose configured 1/3/6/12-month plan
    A->>D: Bind immutable quote to account and academy intent
    A->>G: Create one-time hosted checkout with idempotency
    G-->>I: Payment interaction
    I->>A: Return to verification page
    Note over A: Browser return grants no access
    G->>A: Authenticated callback or verified payment lookup
    A->>G: Verify current payment/account/environment/amount
    A->>D: Deduplicate receipt and grant term atomically
    A->>D: Invoice receipt audit and notification outbox
    A-->>I: Active own-academy destination
```

Pending onboarding may exist before payment, but management access does not activate from a redirect. Global identity/verification is reused and the global legacy role is not overwritten.

Each manual renewal is another explicit purchase. No automatic recurring provider subscription, stored-card debit, mandate or unattended renewal job is assumed. Where a supported Stripe merchant is used, one-time Checkout is a candidate adapter for manual terms; a recurring Price is not required merely because the application calls its service relationship a subscription.

## 3. Immutable terms, pricing and date arithmetic

Plan version captures offer/duration/feature definitions. Issued quote captures amount, currency, discount/tax breakdown, policy/expiry and intended service conditions. Paid term captures the accepted version, verified receipt, entitlement/grace snapshots and actual service window.

- Editing/deactivating a plan changes future availability, not historical receipts or paid rights.
- Next manual renewal quotes an explicitly displayed applicable price/version; its grandfathering policy requires owner review.
- Only configured approved 1/3/6/12-month offers are purchasable. No fabricated price, discount or quota.
- Proposed calendar arithmetic: calendar months, explicit business timezone, end-of-month clamping with retained anchor semantics; do not substitute 30/90/180/365 days.
- Proposed early renewal starts after the current paid window; late renewal starts no earlier than verified payment time. Whether grace coverage is paid/backdated requires owner review.
- Test January 31, leap February, year rollover, late callbacks, early renewal and future prepaid windows.
- Invoice expiry and duplicate successful attempts need reconciliation/refund review; never grant two service terms for one invoice.

These arithmetic/effective-date rules are recommendations, not silently approved contract terms.

## 4. Lifecycle axes and requested UI statuses

Keep account security, paid entitlement and payment attempt states separate.

| Requested display | Canonical basis / required behavior |
|---|---|
| Pending | Onboarding/quote or initial payment not verified; no management activation |
| Active | Verified current service term and eligible academy/account |
| Expiring Soon | Derived flag inside a configured reminder window; not a competing payment state |
| Expired | Paid term ended; grace/restricted policy displayed explicitly |
| Cancelled | Explicit cancellation intent/termination under policy; not automatic erasure of paid history |
| Suspended | Security/administrative action with reason, scope and audit, separate from ordinary billing expiry |
| Payment Failed | Failed attempt indicator; a failed early renewal must not cancel a still-valid paid term |
| Grace | Additional derived entitlement/action state from the approved policy/version |

The last numeric grace approval is 14 calendar days. Configurability is now required, with effective-date and contract governance still to review. Recommended grace starts from the paid service end rather than from an early failed renewal attempt.

After expiry/grace, preserve existing learners' authorized viewing, progress, assessments and eligible certificates. Gate new publishing/sales/enrollments and costly services according to the reviewed action matrix. No course/enrollment/payment record is deleted for non-renewal. Verified renewal restores eligible management through the same backend policy engine.

Global-user suspension is not an acceptable shortcut for suspending one academy: the person may also be a legitimate learner or instructor elsewhere.

## 5. Verified event processing and reliability

Gateway adapter contract:
- Create checkout from a server-bound purpose/quote and verified merchant mapping.
- Verify the provider-specific callback/signature and retrieve current authoritative payment state.
- Verify recipient/account, environment, amount, currency and canonical order/invoice relation.
- Persist durable event provenance and process with idempotency, leases, retries, explicit failed/quarantined states and reconciliation.
- Atomically bind receipt, term/enrollment grant, invoice and audit/outbox where infrastructure supports it.
- Handle duplicate callbacks, delayed retries, timeout after a provider success, refund-before-paid delivery, partial/full refunds and conflicting mappings.
- Never use the browser's amount/tenant/status or an uploaded payment screenshot as authoritative proof.
- Permit only reviewed return URLs; callback parsing/content type/authentication is provider-specific.

Stripe signatures require the raw payload. Delivery order is not guaranteed and duplicate delivery must be handled. [Stripe webhook documentation](https://docs.stripe.com/webhooks)

Pakistan gateways may use different form/callback schemas; existing global JSON/origin middleware must not accidentally block authenticated provider callbacks or exempt ordinary browser mutations. Each adapter needs its own verified contract test.

## 6. Course purchase compatibility

Keep current one-time order IDs, payment references, confirmation URLs, refund history and enrollment evidence. New course checkout derives academy from canonical course and merchant from approved server configuration.

Do not call enrollment() to backfill tenants: its demo-to-non-demo conversion clears evidence. Existing course full-refund revocation and partial-refund recording remain separate from service-term refunds.

Direct instructor settlement is preferred only after verified merchant onboarding, payment/refund/dispute callbacks and account-scoped reconciliation are supported. Otherwise stop that financial rollout for approval; do not silently collect instructor funds centrally.

## 7. Invoice, refund and receipt experience

Before payment show seller, purpose, academy, selected offer/course, native currency/minor-unit amount, discount/tax basis, service validity, manual renewal and approved terms. After payment show pending verification or the verified receipt/invoice, not invented success.

Refunds require a valid verified original payment, remaining refundable amount, same currency/account/environment, approved role/step-up/confirmation and durable audit. Provider acceptance/pending/refunded are distinct. Term adjustment/credit/cancellation follows approved policy; a subscription refund cannot automatically revoke unrelated student course purchases.

Existing source does not implement SaaS subscription refunds or a full invoice/tax/credit-note system. These are new work and must be tested with the selected provider.

## 8. Accounting and business metrics

Proposed operational definitions, subject to owner/accounting approval:

- Gross SaaS cash receipts: successful authoritative captured service payments at provider paid timestamp, grouped by native currency; exclude course sales, failed/pending attempts and simulations.
- Refunds: verified refund events at refund timestamp; distinguish requested/pending/succeeded and cumulative refunded amount.
- Net cash receipts: gross receipts minus successful refunds in the selected period. Provider fees, taxes and settlement transfers remain separately reported.
- Recognized service revenue: an approved allocation across the actual service period; prepaid cash is not automatically all earned immediately. Do not claim statutory/IFRS/tax compliance without professional review.
- Outstanding payments: unpaid issued collectible invoices under explicit expiry/cancellation policy; not every abandoned checkout.
- Failed payments: deduplicated failed attempts; no contribution to revenue.
- Sales by plan: locked purchased plan version, never current edited pricing.
- Course revenue/refunds: a separate book and dataset, even when the gateway is the same.
- Currency: never sum USD/PKR/other amounts into one total without an approved FX source/date and a visible reporting basis.

### Manual renewal and MRR/ARR

Because renewal is manual, there is no guaranteed auto-recurring revenue stream. Recommended cards are **MRR-equivalent — manually renewed contracts** and **ARR-equivalent — annualized**, with explicit definitions and owner approval.

Monthly equivalent = sum of the approved net service value of each currently active paid term divided by its durationMonths. Exclude future/unpaid/refunded/simulation terms and do not double-count an early renewal before its service start. Annualized equivalent = monthly equivalent × 12. These values are not cash receipts or recognized revenue; use rational/minor-unit-safe calculations and only round display values.

### Required comparison views

Today/Yesterday, This Week/Last Week, This Month/Last Month each produce **two separately labeled graphs**, equal bucket granularity and a consistent scale. Define reporting timezone, week start, calendar/fiscal year and [start,end) boundaries. Proposed Pakistan business timezone is Asia/Karachi; approval is still needed before configuring it.

Date-filtered reports/CSV retain the same purpose/permission/academy filters, currency, accounting basis, timestamps and query boundaries as the screen. No production fake statistics or sample chart data.
