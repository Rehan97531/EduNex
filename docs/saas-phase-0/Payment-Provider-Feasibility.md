# Pakistan Payment Provider Feasibility

## Phase 0.5 priority update

The Owner has clarified that current development/testing must use a complete Demo Payment System for SaaS terms and student course purchases, **without connecting real gateways**. The comparison below is retained as future-live research; its feasibility-candidate recommendation is not a present provider selection or authorization to integrate. No new provider research, API test or merchant approval was performed for this addendum.

Current decision: [Payment Provider Decision](../saas-phase-0-5/PAYMENT-PROVIDER-DECISION.md). Gateway-free approval workflow: [Demo Payment Architecture](../saas-phase-0-5/DEMO-PAYMENT-ARCHITECTURE.md). Manual renewal remains the default. Live merchant eligibility, account routing, signed verification, refunds and settlement remain deferred.


Research date: 23 November 2026. The owner confirmed Pakistan and manual renewal. This is public-document research, **not merchant approval, a sandbox payment test or a legal settlement conclusion**.

## What manual renewal changes

The initial SaaS offer needs a new one-time purchase for each chosen 1/3/6/12-month service term. Automatic recurring billing/card mandates are not an initial requirement. Evaluate hosted checkout, authoritative status verification, refunds, reconciliation, invoices and merchant eligibility first.

Keep the existing Stripe code/old course records for compatibility; do not change production recipient routing or assume that an existing key establishes merchant eligibility.

## Provider comparison

| Provider | Public evidence inspected | Fit / recommendation | Unverified commercial/technical gates |
|---|---|---|---|
| Safepay | Official site links hosted/embedded payments, API docs and integration guide; the guide documents webhook integration | Recommended first feasibility candidate for Pakistan manual-term hosted checkout; selection still pending | Education/SaaS underwriting, merchant contract, available methods/currency, signed-event verification, status/refund API, settlement/dispute terms and separate instructor merchant delegation |
| JazzCash | Official indexed sandbox v4.2 documentation describes merchant registration/testing and redirect/API integration | Candidate for supported local wallet/card collection subject to the current merchant contract | The full page returned a request-rejection page during this review; validate current protocol, hashes/status queries, methods, refunds and live onboarding directly |
| easypaisa | Official merchant FAQ search result describes Mobile Account and OTC options | Candidate for local wallet/OTC manual-term collection; do not assume all card/recurring methods | Full FAQ/page fetch was blocked/timed out; current API/callback, amount units, verification, refunds and merchant agreement remain pending |
| PayFast Pakistan | Official provider material describes Pakistan checkout/payment methods including Raast P2M | Candidate for a Pakistan checkout feasibility comparison, not the similarly named South African service | Main-site fetch blocked; current developer specification, authentication, confirmation/refund/settlement, education underwriting and multi-instructor merchant support unverified |
| Stripe | Existing EduNex adapter; official availability and Connect documentation reviewed | Retain compatibility; not assumed the default live gateway for a Pakistan-registered company | Pakistan is not listed on the standard merchant-availability page reviewed; actual eligible entity/account and any Connect country/capability setup require provider confirmation |

Sources for the factual observations above:
- Safepay's [official product site](https://safepay.pk/), [linked integration guide](https://safepay-docs.netlify.app/) and [webhook overview](https://safepay-docs.netlify.app/developers/webhooks/overview/).
- JazzCash [official sandbox documentation](https://sandbox.jazzcash.com.pk/SandboxDocumentation/v4.2/index.html); indexed official content was available, while a direct retrieval was rejected. No current protocol was inferred from historical examples.
- easypaisa [official merchant FAQ](https://merchantportal.easypaisa.com.pk/faq/); the indexed result and retrieval limitation are distinguished above.
- PayFast Pakistan [official Raast/checkout material](https://gopayfast.com/qa/payfast-becomes-the-first-payment-gateway-to-enable-raast-p2m-payments-in-pakistan/).
- Stripe [official global availability](https://stripe.com/global). This is a provider-country observation, not a claim about who owns the project's current credentials.

No fees, settlement time guarantees, discounts, tax rules, approval outcomes or payout capabilities have been invented.

## Direct instructor course payments

Preferred product arrangement: each instructor has an independently approved recipient/merchant setup where supported. This needs authorized account delegation or a provider-approved submerchant model, account-scoped transaction retrieval, ownership verification and refund/dispute responsibilities.

Stripe Connect direct charges place payment objects on the connected account and require account-scoped API access. Destination charges use the platform account and have different balance/refund responsibilities. Neither pattern is established by ordinary Checkout alone. [Stripe direct charges](https://docs.stripe.com/connect/direct-charges.md?platform=web&ui=stripe-hosted), [destination charges](https://docs.stripe.com/connect/destination-charges.md?platform=web&ui=stripe-hosted).

The merchant of record must follow the real customer-facing commercial relationship and responsibility; do not choose it from a gateway switch or platform label alone. [Stripe merchant-of-record guidance](https://docs.stripe.com/connect/merchant-of-record).

**Do not confuse Safepay's “Connect” payment-orchestration marketing with verified Stripe-Connect-equivalent submerchant payouts.** The official product page describes routing between gateways; marketplace settlement/delegation support must be separately established.

If a local provider cannot support instructor-directed routing/delegation, report that blocker. Do not silently substitute platform collection, store instructors' credentials in browser code, or launch unapproved settlements/commissions.

## Feasibility pilot specification — requires later authorization

1. Owner selects a candidate and confirms business entity/contact and permitted products with the provider.
2. Obtain approved sandbox account/methods and official current API/version material outside frontend code.
3. Implement only the authorized adapter in isolated staging; no live account/configuration mutation during Phase 0.
4. Test checkout, abandonment, authoritative verification, failure, timeout/retry, duplicate/out-of-order callback, partial/full refund, reconciliation and native currency units.
5. Verify merchant, environment, amount, quote/order mapping and purpose before granting a term/enrollment.
6. Review invoices/tax/receipts, refund/dispute/settlement responsibilities, support and security controls.
7. For course sales, verify an independent instructor account/contract separately from EduNex's SaaS merchant account.
8. Obtain production-financial approval only after evidence and contract review.

## Current recommendation

Proceed to an owner-reviewed Safepay feasibility discussion, with JazzCash/easypaisa/PayFast as comparison candidates. This is a research recommendation, not permission to integrate or a conclusion that any provider will approve EduNex or every instructor.
