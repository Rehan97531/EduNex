# EduNex — Proposed SaaS Architecture

Date: 24 November 2026 (Asia/Karachi). Status: architecture/audit proposal only. No source, existing reports, protected P2-A1 files/evidence, configuration or data changes; no tests, services, database/provider calls, migrations or deployment. New SaaS business direction is the requested planning target, not implementation or activation authorization.

## Target and preserved boundaries

Target requested by Owner: organizations/instructors operate isolated branded learning businesses on shared EduNex infrastructure. Keep React/Vite/Router, Express modular monolith, MongoDB/Mongoose and current LMS services. Do not create a new starter app, duplicate all course models or introduce microservices by default.

This is a new proposed SaaS direction, not evidence that the accepted single-LMS governance packages authorize tenant activation. Protected P2-A1 remains synthetic and unintegrated. H1/H2 stay OPEN. Platform Owner remains a separate named governance principal; Super Admin is an explicitly granted operator. A combined business dashboard must not collapse those authority boundaries. O1 pending ratification remains pending.

## Logical modules and experiences

| Module/experience | Responsibility | Existing reuse |
|---|---|---|
| Public SaaS site | Product/solutions/features/AI/pricing/resources/contact; truthful adoption statistics | PublicLayout, Landing, shared components/tokens; preserve catalog links |
| Global identity | Registration, verification, sessions, password reset, optional approved step-up | auth.js and current account UI; one user ID across organizations |
| Organization access | Verified membership, role ceilings, assignments and resource policy | Review reusable dormant tenancy concepts; no toggle activation |
| Organization portal | Scoped students/instructors/courses/enrollments/reports/settings | Existing Admin/Instructor components with capability-aware adapters |
| Student learning | Own enrollments/lessons/progress/assessments/Tutor/certificates | Existing student pages and learning/access services |
| Platform operations | Tenant/subscription/usage/support aggregates and explicitly permitted administration | New layout; existing institutional admin is not automatically this role |
| Subscription/entitlement | Versioned offers, quotes, terms, access state, quotas and manual/approved renewal | New services; preserve course billing independently |
| Course commerce | Existing course quotes/payment/enrollment/refund lifecycle | billing/demo services; no payout/routing change without approval |
| AI/media | Authorized retrieval, generation jobs, provider budgets and YouTube metadata/assignments | Existing adapters, creator and video integration |
| Governance/evidence | Independently approved sensitive actions and durable audit design | Existing proposals only; real integration requires separate approval |

## Tenant resolution and authority pipeline

1. Resolve authenticated global user using existing server session. Public registration never assigns privileged global roles.
2. Treat route slug/domain/header as a selector only. Load canonical organization from trusted verified mapping, then current active membership and role/capability ceiling. No frontend tenantId is authority.
3. Issue immutable request-local OrganizationContext (tenant ID, user ID, membership/policy revisions, explicit bounded capabilities/assignments and purpose). No process-global current tenant or mutable shared connection switch.
4. Classify public/self/organization/platform/signed-system operation explicitly; unknown private route or missing context fails closed.
5. Query through scoped native adapters/repositories. Add tenant predicate plus resource/course/lesson assignment and enrollment checks; strict inclusion DTOs independent of permission labels.
6. Validate nested references and merged post-state, not only pre-update ownership. Persist server-derived tenant IDs; prohibit reassignment/upsert escape. Aggregate/lookup/union/facet/report paths require reviewed scoping throughout.
7. Reauthorize at execution/job time; check current resource/membership/policy versions. No blind union of global and membership roles, no tenant-owner override of platform policy or learner privacy.
8. Approved sensitive operations require separate independent authority and durable evidence. A tenant context alone does not fix H1/H2.

Global identity may hold Student membership in A and Instructor membership in B. These are separate contexts; one organization's staff role must not grant access in another or mutate users.role globally. Global platform authority is explicit, audited and purpose-limited, not all customer course/chat data by default.

## Isolation strategy recommendation

Propose shared MongoDB with tenant-aware collections and strict query/repository isolation initially. Advantages: incremental reuse, shared transactions/index management and manageable operations. Limitations: application/DB credential compromise affects many customers; native queries and unscoped aggregations can leak; noisy-neighbor/backup/restore/retention need controls. Logical isolation is not physical customer encryption or per-tenant backup isolation. Consider dedicated database options later only after justified risk/commercial/operational review.

Global users/sessions/tokens remain global. Public YouTube metadata may be shared by public video ID without private queries or assignments; tenant/course assignments, search histories and AI context are private. Personal saved videos/notes/playlists are user-owned unless explicitly shared; never blanket-assign personal history to a tenant. Reference courses may be reused only when their visibility/license/authorization permits it.

Private organization courses and marketplace listings must separate lifecycle, audience and listing state. Preserve current published/public legacy course behavior until approved mapping/visibility migration. A new course starts draft/private; publication does not automatically grant global marketplace exposure.

## Backend contracts and legacy compatibility

Keep current route paths and business services. Proposed additive organization APIs may use /api/organizations/:organizationId/...; platform APIs /api/platform/...; new names are proposals, not current endpoints. The backend resolves actual organization context independently for every request. Legacy global Admin routes cannot remain an alternate customer-data bypass after organizations activate. Retain existing authorized institutional operators through an explicitly reviewed transition, not silent revocation or promotion.

Initially introduce capability adapters and scoped facades around existing services rather than clone them. Gate deployment by complete route->handler->service->collection manifests including course catalog/editor/player/downloads/Tutor/AI jobs/YouTube assignments/payments/refunds/reports. Test-only P1-B installer must not be repurposed by deleting guards. Old dormant combined roster/asset/post-state limitations must be remediated in separately approved work. No private P1-C merge.

## Two independent financial domains

A. Organization SaaS terms/invoices/receipts paid to EduNex.
B. Student course orders/refunds/access attributed to the authorized course organization.

Within both, distinguish demo simulation, provider test, verified live and unknown/unclassified. Keep amounts as integer minor units plus currency; never sum currencies or represent test/demo as actual MRR/ARR/earnings. Subscription collections, deferred/recognized revenue and normalized recurring metrics need approved definitions, not a generic sum of paid orders.

Use modular adapters and exact server-side verification/signed callbacks/idempotency/reconciliation. Frontend redirect never grants paid rights. Provider callbacks are narrow authenticated system events, not broad admin context; bind original quote/order/tenant/environment. Separate gateway eligibility, merchant recipient and provider marketplace/submerchant capability review before payout/routing changes. Existing Stripe one-time flow remains unchanged. No live adapter is selected or connected by this proposal.

Historical manual renewal and 14-calendar-day grace are recorded policies for prior SaaS scope; reconcile applicability explicitly. Do not enable recurring deductions or silently replace grace with seven days. Current new free/pro/business/enterprise plan names, numeric prices/limits/free access and intervals are pending configuration/Owner approval. Missing configuration blocks purchase, not an invented price or unlimited quota. Existing students' paid learning must survive business subscription expiry under the ratified policy; preserve all data.

## Jobs, assets, domains and operational design

Existing process-local AI/video jobs are useful seams, not a durable multi-worker queue. Future jobs carry immutable tenant/course/actor/policy references, deduplicated command IDs and current checks; scoped leases, bounded retry/backpressure, cancellations and failure history are required. Provider calls happen outside retried DB transactions; persist durable intents/outcomes where necessary.

Assets use server-generated storage keys tied to organization/course/sharing policy. Downloads verify enrollment/resource access, purpose, media type and expiry. Browser offline caches must bind user/organization/course and reconcile revocation; do not promise immediate removal of already exported content. Authorized downloads are not YouTube stream extraction.

Start with verified route-based organization URLs before wildcard/custom domains. Future host routing uses verified stored domain ownership, normalization and TLS; untrusted Host or forwarded headers cannot choose authority. DNS challenges, duplicate-domain prevention, renewal/reverification and certificate monitoring require separate provider/operations approval.

DB indexes/pagination/cost limits per organization, atomic entitlement reservations, tenant-aware caches and requests, request IDs/private redacted logs, graceful shutdown and monitored backups/restore are required before scale. Cache keys cannot omit tenant or effective visibility. Public content caches are explicitly separate.

## Governance reconciliation and gates

Unapproved governance provisions remain proposals. Primary/Backup Owner succession is not implemented; no emergency/Committee fallback. No current user is automatically Platform Owner, Super Admin or organization owner. Any legacy academy association requires reviewed Owner-approved records and verified restore/rehearsal, preserving every ID and relationship.

Acceptance requires isolated A/B direct API/resource isolation (including same global user with differing memberships), exact payment classification/fulfillment/refund tests, approved subscription expiry continuity, preserved legacy regressions, responsive/accessibility checks and independent security review. H1/H2 must not be deferred until after tenant writes or live financial launch merely because the requested roadmap lists security near the end.

No implementation, collection/index, provider, domain, real grant, data association or release is authorized by this document.
