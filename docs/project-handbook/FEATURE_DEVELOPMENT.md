# EduNex — Feature Development and Cross-Module Integration Guide

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Before developing

Confirm the Owner-approved package, current source and affected routes. Inspect Git status and untracked files. Read the existing implementation first; there is no generic server/models.js or middleware.js module to extend. Reuse actual course-models.js, auth.js, authorization/* and app.js seams.

Do not merge stopped P1-C or edit protected P2-A1 modules. Do not create new files/dependencies simply for convenience.

## Definition of ready

- User problem and measurable acceptance criteria.
- Existing capability versus proposed new behavior identified.
- Exact file/API/schema changes approved.
- Ownership and permission contract, including public/private/self/system paths.
- Compatibility of existing IDs, records, sessions and consumers.
- Provider calls/quotas/expense and failure semantics understood.
- Authorized synthetic/disposable test environment.
- Recoverable baseline and specific rollback procedure.

## Development pattern

Frontend: reuse hooks, shared errors/loading/empty states, existing API wrapper, role layout and theme. Keep unauthorized fields absent; consumers must tolerate omission before permissions are restricted. Do not use frontend role flags as authority.

Backend: validate canonical IDs and request schemas; authenticate server-side; enforce specific permission and resource ownership; project minimum DTO; validate relationships and merged mutation post-state; preserve existing errors/status contracts.

Persistence: native Mongo operations remain in use; Mongoose validation is applied selectively. Do not assume middleware on a schema automatically secures all raw queries. Check aggregate/lookup/report and background paths as well.

Side effects: provider operations need idempotency, timeouts, failure classification and reconciliation. Do not put external payment/AI calls inside blindly retried DB transactions.

## Existing module integration map

| Change area | Consumers/dependencies to inspect |
|---|---|
| Course fields/status | Course validation, catalog/summary DTOs, studio, player, AI drafts, videos, reports, downloads |
| Enrollment/access | Free/demo/payment/admin sources, progress, Tutor, attachments, certificates, refunds |
| User fields/roles | Auth/session projections, admin directory, roster, role navigation and permission adapter |
| Price | Minor-unit helpers, editor/display, checkout, order snapshots and reports; preserve currency |
| AI providers | Tutor and creator budgets, safe errors, contextual retrieval and background ranking |
| YouTube | Search cache/quota, metadata availability, assignments, recommendation worker and player |
| Marketing tokens | Six pages plus shared account shell, navigation/footer and reduced motion |
| Governance | Protected synthetic core is not an execution service; separate approval required |

## Example: price/display change

A change from 60 to 6000 cents is a commercial data change, not a CSS correction. Preserve stored integer minor units and existing order amounts. Inspect editor conversion, response refresh and courseUpdates notifications before changing display. Never alter historical paid amounts to match current catalog prices.

## Example: AI course change

Preserve verified instructor/admin gate, owned untagged draft scope, authorized references, duplicate-title/request protection, draft validation, cancellation/safe retry and admin review. Distinguish five daily new-generation admissions from provider limits and publication authority. Missing video discovery should not invent IDs or overwrite other courses.

## Change review checklist

- Same routes/role mappings unless separately approved?
- Existing auth and security assertions preserved?
- No secret or private data in logs/fixtures/artwork?
- No accidental seed/index/provider/startup work?
- Existing records and IDs unchanged?
- Permission-dependent fields omitted and consumers safe?
- Actual tests/builds clearly separated from planned/blocked checks?
- Generated dist distinguished from source edits?
- No destructive Git operation or overwrite of newer work?

## Definition of done

Reviewed minimal diff; exact file/hash inventory; approved tests actually executed; failures/blocked/skipped reported; docs updated without overwriting evidence; compatibility/data-impact report; tested rollback where authorized; Owner acceptance. A successful frontend build alone is not end-to-end acceptance.
