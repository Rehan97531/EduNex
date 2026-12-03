# Payment Provider Decision — Phase 0.5

Date: 23 November 2026. Documentation only.

## Current Owner instruction

**Demo Mode is the intended development/testing payment method for BOTH SaaS subscriptions and student course purchases. No real gateway integration is requested at this stage.** No real money, real card details or gateway credentials are required. Server-authorized approval activates only demo-scoped rights.

Manual renewal remains the default for configured 1/3/6/12-month terms. Production/live payment activation, provider contracts and payment recipient routing remain deferred.

## Decision record

| Topic | Recorded requirement / approval status |
|---|---|
| Current adapter | Demo administrative simulation; requirement CONFIRMED by Owner; implementation NOT AUTHORIZED |
| Subscription approver | Explicit SaaS Admin capability; no automatic promotion of current LMS admins |
| Course approver | Authorized academy/course payment reviewer; cross-academy access forbidden; exact role delegation/fallback pending |
| Future live provider | NOT SELECTED; do not connect Stripe or any local gateway in Phase 0.5 |
| Merchant country | Pakistan, previously confirmed |
| Real instructor recipient | Future provider-approved instructor account preferred; no current routing/commission/payout change |
| Existing Stripe | Preserve code/config/history unchanged; test/live gateway records are not demo administrative requests |

[Demo architecture](DEMO-PAYMENT-ARCHITECTURE.md) defines current-stage behavior. [Payment architecture](Payment-Architecture.md) defines mode/purpose boundaries.

## Existing research and revised priority

The earlier [Pakistan provider feasibility review](../saas-phase-0/Payment-Provider-Feasibility.md) is historical public-source research dated 23 November 2026, not merchant approval or a fresh integration test. Its Safepay feasibility-candidate recommendation applies only to a future live evaluation; it is **not** the current payment implementation priority.

When live work is separately approved, compare current Pakistan eligibility, one-time checkout, status verification/signature, refund/reconciliation support, instructor merchant delegation and settlement responsibilities. Revalidate official documentation then. Do not promise marketplace payouts or assume ordinary Stripe Checkout supports instructor settlement.

## Deferred gates

Owner selection, merchant underwriting, supported currencies/methods, commercial/legal recipient responsibilities, invoice/tax/refund policies, signed-callback design, sandbox verification and production approval remain unresolved. None blocks documenting a gateway-free demo adapter; lack of demo pricing or scoped approval authority must block actual demo purchase activation rather than invite invented defaults.
