# Security and Compatibility Risk Assessment

## Phase 0.5 demo-payment security addendum

Current course-demo submission automatically approves/unlocks (server/demo-payments.js); new Owner requirement calls for server-authorized review. Current global-admin review and startup synchronization are not an academy-scoped SaaS approval engine. Preserve historical records and existing security controls; do not replay old demo approvals into new academy service terms.

Proposed controls: production default deny; explicit authorized environment policy distinct from auth-demo/seed flags; platform-versus-academy approval capabilities; no client-driven approval; compare-and-set review, unique grant identity, recoverable reconciliation and scoped outbox. Demo grants cannot authorize live production access and must not enter real financial reports. Existing demo-to-paid enrollment conversion resets learning fields in server/learning.js; a later transition requires a separately reviewed preservation fix.

[Phase 0.5 Security Plan](../saas-phase-0-5/Security-Plan.md) adds threats/tests; [decision register](../saas-phase-0-5/PHASE-0-5-DECISION-REGISTER.md) retains deferred reviewer, retention, environment and governance choices. No controls were implemented or runtime-tested by this documentation update.


Static design review, not a penetration test or security certification. No live account/configuration/data mutation was performed.

## Existing controls to retain

Password scrypt derivation, hashed session/reset tokens, HttpOnly/SameSite and production Secure cookies, sign-in throttles, server role/resource/enrollment checks, origin/fetch-site/content-type mutation checks, Helmet/CSP, raw signed Stripe webhooks, amount/currency/mode verification, course-record validation, file/ZIP bounds, safe provider errors, scoped user conversations and demo/real separation.

These are useful controls, but do not establish tenant isolation, MFA, correct merchant routing or full deployment safety.

## Prioritized register

| ID / severity | Evidence / gap | Consequence | Required treatment and release gate |
|---|---|---|---|
| R01 Critical | Native db() has no verified tenant boundary | Newly writable academies could read/mutate foreign data through old routes | Scope every native operation/route/helper/job and test A/B before enabling writes |
| R02 Critical | Global admin and instructor/student roles do not model platform vs academy authority | Privilege escalation or accidental platform promotion | Explicit named grants, verified membership and least-privilege capability model |
| R03 Critical | Old /admin and /studio/report/asset paths remain global/role based | Securing only new endpoints leaves bypasses | Complete current route inventory and compatibility adapter security |
| R04 Critical | Existing checkout is single configured Stripe account; no verified instructor recipient model | Misrouted student funds and inaccurate liabilities | Owner/provider-approved merchant model; account/environment scoped verification |
| R05 Critical | SaaS grant/invoice/term/event system absent | Frontend return or duplicate callbacks could falsely activate service | Durable verified receipt and exactly-once grant; transactions/reconciliation tests |
| R06 High | Active source/consistent backup/restore not settled by this review | Data loss or wrong legacy ownership | Source confirmation, supported backup, isolated restore and reviewed reversible manifest |
| R07 High | ownerId/instructorId are not approved academy ownership | Wrong legal/business data association | D1/L3 explicit cohort/owner review; no inferred backfill |
| R08 High | enrollment() demo conversion clears learning evidence | Backfill could destroy progress/attempts/certificates | Never invoke business fulfillment helpers during association |
| R09 High | Global admin analytics aggregate course orders/demo; private user/admin queries are broad | SaaS metric mixing or private student disclosure | New purpose-specific finance/read models and field-level access |
| R10 High | Private assets keyed by global owner, not academy | Shared global identity could cross academy boundaries | Canonical course/tenant/grant reference checks and storage isolation |
| R11 High | Private AI/PDF/history and usage lack tenant/business-budget context | Material leakage or uncontrolled spend | Authorize before retrieval; partition caches/history; opt-in and configured budgets |
| R12 High | Tutor clear removes identifying fields | Incorrect backfill or cost allocation reidentifies/deletes evidence | Keep anonymous/unassigned usage; no ownership guesses |
| R13 High | Browser workspace/IndexedDB previews are not backend tenant security | Shared-device exposure and false multi-user service claims | Authoritative collaboration services, reviewed local migration and honest labels |
| R14 High | Expiry action/grace governance and learner cost coverage need review | Billing failure can become an unjustified learning outage | Separate service growth from existing enrollment rights; snapshot policy and test boundary actions |
| R15 High | Callback parsing differs across providers | Legitimate events blocked or forged browser posts accepted | Provider-specific signature/body/return/status contracts; no blanket middleware exemption |
| R16 High | Domain routing/SSO absent | Host spoofing, wrong academy or session leakage | Verified hostname/DNS/TLS mapping, safe central identity exchange, explicit later review |
| R17 High | Technical emergency authority and MFA/step-up not implemented/fully specified | Standing support bypass or account takeover impact | Named time-limited purpose scope, governance approval, audit/revocation and recovery tests |
| R18 High | Financial audit/history lacks complete immutable multi-purpose ledger | Double posting, stale refunds or unverifiable totals | Stable verified provenance, immutable snapshots and correction/reversal accounting |
| R19 Medium | Global provider quota/caches/jobs and several unbounded scans | Noisy-neighbor cost/availability and query growth | Tenant resource limits, bounded pagination/indexes, fair jobs and load tests |
| R20 Medium | Local launcher/README seed steps and startup index/demo/job writes | An audit/start can mutate the wrong source | Safe environment/runbook, never auto-run maintenance for inspection |
| R21 Medium | Request-ID/error/recovery/CI/monitoring/deployment evidence incomplete | Difficult incident/retry diagnosis and unreliable rollout | Structured private logs, correlation, health, graceful shutdown and tested runbooks |
| R22 Medium | Limited MIME content validation compared with file-extension/type claims | Unsafe uploads or untrusted branding/media | Strong content/MIME/size/license controls and scoped serving |
| R23 Medium | CSS focus/reduced-motion exist but no current AA certification | Accessibility/keyboard regressions during redesign | Measured contrast, screen-reader/focus/mobile tests |
| R24 Medium | No dependency vulnerability scan executed in Phase 0 | Unknown known-vulnerability exposure | Later authorized dependency audit/SBOM and reviewed remediation; do not claim vulnerable or clean without evidence |
| R25 Medium | Skill “Verified” derives from quiz/certificate heuristics | Overstated practical mastery/accreditation | Evidence labels, scored/advisory provenance and separate practical verification |

## Threat cases to review

Authenticated instructor changes another academy's course ID; global admin enters a new business endpoint; student alters a tenant selector; CSV/report lookup omits scope; worker retries a foreign/stale course; upload attaches a same-user/different-tenant file; public discovery leaks a private title; provider callback replays test/live IDs; renewal failure incorrectly revokes paid learners; support operator uses an unexpired ticket to access unrelated records.

## Financial and privacy guardrails

- SaaS and course books, merchant identities, environments and refund effects remain separate.
- Instructor sale is not a verified settled payout balance.
- Manual renewal does not imply a recurring debit mandate or guaranteed MRR.
- Logs never expose provider keys, session tokens, private raw payloads or unnecessary student data.
- Instructor teaching access does not grant private notes/chats or unrelated academy purchases.
- Retention/deletion/backup restores follow approved categories/holds; no tenant expiry purge.
- Configuration and policy changes are versioned, authorized and audited; exact emergency/dual-control details still need owner review.

OWASP's multi-tenant guidance reinforces separate identity/context, data, async/cache and file boundaries; these recommendations are applied to the source-specific risks above. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html)

## Readiness conclusion

The existing LMS is a reusable learning engine. It is **not currently a tenant-isolated SaaS platform**. The documentation is suitable for a bounded implementation review; enabling independent writable academies, live subscriptions, real instructor routing or production rollout remains blocked on the explicit phase/data/payment/security approvals.
