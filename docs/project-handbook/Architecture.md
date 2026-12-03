# EduNex — Architecture and Module Boundaries

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Current architecture

EduNex is a modular monolith, not a microservices deployment. React/Vite provides the client; Express serves modular API routers and optionally dist; MongoDB is accessed through Mongoose's native database collection API plus selected Mongoose schema validation.

~~~mermaid
flowchart LR
  UI[React / React Router] --> CLIENT[Same-origin /api client]
  CLIENT --> EXPRESS[Express middleware and routers]
  EXPRESS --> AUTH[Session / role / selected permission checks]
  AUTH --> SERVICES[Course / learning / AI / video / billing services]
  SERVICES --> DB[MongoDB through Mongoose connection]
  SERVICES -. configured and authorized only .-> PROVIDERS[AI / YouTube / SMTP / Stripe]
  GOV[Protected synthetic governance core] -. no runtime integration .-> PROPOSAL[Future governance design]
~~~

## Source map

| Layer | Existing source |
|---|---|
| React bootstrap / CSS order | src/main.jsx |
| Routes / lazy pages / guards | src/routes/AppRoutes.jsx |
| Session/theme/browser workspace state | src/context/AppContext.jsx |
| Marketing shell | src/layouts/SaasMarketingLayout.jsx |
| Role navigation | src/layouts/WorkspaceLayout.jsx |
| Request wrapper / course refresh notifications | src/services/api.js, courseUpdates.js |
| Server middleware / mounts / startup | server/app.js |
| Auth/session/password/email | server/auth.js |
| Native DB/indexes/audit helpers | server/db.js |
| Course/Enrollment/Review schema validation | server/course-models.js |
| Catalog/authoring/status | server/courses.js |
| Enrollment/player/progress/certificates | server/learning.js |
| Tutor/retrieval/provider adapters | server/tutor.js, tutor-context.js, ai-providers.js, openai-tutor.cjs |
| AI draft jobs/content validation | server/ai-course-creator.js, ai-course-content.js |
| YouTube/discovery/media | server/youtube.js, video-recommendations.js, course-videos.js |
| Commerce | server/billing.js, payment-config.js, demo-payments.js |
| Legacy permission adapter | server/authorization/* |
| Dormant/test-only tenancy | server/tenancy/* |
| Synthetic governance | server/governance/*; do not integrate |

## Request pipeline

For ordinary API requests: security headers/cache controls → canonical path → origin/content-type checks for mutations → session identity and legacy authorization context → JSON/body selectors → tenant defensive boundary → route and service ownership/validation → database operation → response/error normalization.

The Stripe webhook uses its raw-body signed-event route before ordinary JSON parsing. Do not move that route or claim it uses the same browser-origin authorization.

Health endpoint reads users; it is not a database-free liveness check. Do not invoke it during a read-only/no-database task.

## Key data flows

- Auth: password verification → server session record → HttpOnly cookie → safe identity projection. Session hashes and passwords are not frontend DTOs.
- Learning: canonical course/lesson selector → actual enrollment/access checks → content → authorized progress/assessment → eligible certificate.
- AI creator: verified instructor/admin → untagged authorized references → bounded job → structured validation → existing/discovered verified media → new editable draft → existing submit/review flow.
- Payments: backend course amount/currency → configured checkout → server verification/signed callback → idempotent access fulfillment. Browser success is not settlement evidence.
- Demo: separate collection and labeled simulation; access is demo-aware.
- Browser-local workspaces: localStorage/IndexedDB are a separate persistence tier and are not a server-backed collaboration service.

## Frontend presentation boundary

The same marketing layout wraps six pages and four account routes. Main content uses sm-marketing-main or sm-account-main. Root saas-site tokens and shared navigation/footer can affect both. Current motion is scoped to marketing and excludes account content. Page APIs, auth and workspace palettes remain separate.

## Future SaaS target — proposal only

Keep global user identity; derive organization context from authenticated verified membership, not frontend tenantId. Every tenant-owned read/write/reference/asset/report/job needs backend scoping, post-state ownership validation and failure tests. No blind permission union, global mutable tenant context or automatic legacy owner mapping.

Existing test-only installers cannot be activated by removing guards. Reconcile legacy native queries, public visibility, provider jobs, financial recipient/environment and data ownership before activation. Reuse modules rather than clone an entire LMS per organization.

SaaS plan/entitlement architecture must remain separate from student course commerce. Proposed models/indexes and migration require a bounded approved plan.

## Known limitations and decisions

Process-local scheduling is not a durable multi-worker queue. Ordinary audit inserts are not atomic tamper-evident governance evidence. Full tenant isolation, MFA, independent approval-bound execution and disaster-recovery assurance are not established.

Detailed prior proposals: [SaaS architecture](../saas-transformation-review/SAAS_ARCHITECTURE.md), [security requirements](../saas-transformation-review/SAAS_SECURITY_REQUIREMENTS.md). They remain proposals and do not override later explicit Owner boundaries.
