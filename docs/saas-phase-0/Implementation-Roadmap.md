# Phased Implementation Roadmap

## P1-B completion boundary — 24 November 2026

The conditionally approved trusted-adapter/selected-read slice has been implemented and its tested source delta applied without discarding existing work. [Detailed report](../EDUNEX_PHASE_1_P1B_IMPLEMENTATION.md) records 69 passing checks, 0 failures and 1 transaction skip out of 70 tests, including all 30 unchanged legacy regressions.

This is staging-first/test-marker-only integration. No real-data association, privileges, new payment/subscription engine, dashboard, Phase 2 or deployment was enabled. Later Phase 1 write/domain integration and production activation require new bounded review/approval; unresolved governance, backups/mapping, replica-set and merchant gates remain.


## Next bounded Phase 1 review — 24 November 2026

The first isolated foundation slice is implemented; the Owner now requests a plan before further code changes. [P1-B runtime integration plan](../EDUNEX_PHASE_1_RUNTIME_INTEGRATION_PLAN.md) audits all 124 existing API pairs and proposes trusted Mongo adapters, selected staff/learner/Tutor/file read integration, defensive legacy/helper/job/payment boundaries and real isolated MongoDB tests.

Status: **PENDING OWNER APPROVAL; NO NEXT-SLICE CODE CHANGED OR TESTS EXECUTED.** No real records or authorities are mapped, no dashboard/Phase 2 is started, and no gateway/production change is authorized. The plan distinguishes read integration from deferred tagged business writes and retains all legacy/rollback gates.


## Implementation status — 24 November 2026, after Owner approval

The Owner subsequently said “okey implementation start kro”, authorizing the first bounded Phase 1 package described below. That package is now implemented in isolated new modules with 17 new synthetic tests. Together with six existing AI/video unit checks, **23/23 passed**. [Implementation report](../EDUNEX_PHASE_1_FOUNDATION_IMPLEMENTATION.md) lists exact files, contracts, limitations, preservation evidence and rollback.

Earlier plan-first statements below record the preceding review state; they do not describe the new bounded-slice status. No existing routes/startup/authentication were changed and no modules mounted; the whole runtime foundation/isolation rollout is not complete. No new academy/account/grant, collection/index, payment, migration or dashboard was activated. Later phases and real-data operations remain separately gated.


## Final implementation plan — Owner review, 24 November 2026

**Current authorization: inspection and plan/documentation updates only.** In response to the explicit scope question, the Owner selected “Pehle final implementation plan dikhao.” No Phase 1 source, test, schema, environment, database or configuration change is authorized by this plan. Previous isolated test-database permission is not a mandate to run tests in this planning turn.

Fresh comparison found all **175 existing files unchanged** since the latest Phase 0.5 documentation verification. This avoids repeating the completed source audit. Rechecked package configuration, auth/session, app middleware/startup, routes, embedded course schemas, test startup and current Phase 0/0.5 decisions. No database or payment provider was contacted.

### Current compatibility and reuse report

| Area | Existing reusable implementation | Modification needed / preservation contract |
|---|---|---|
| Stack | React19/Vite8, Express5, ESM, Mongoose9/native collections; package-lock | Keep modular monolith and current dependencies; no framework replacement |
| Identity | auth.js scrypt, hashed sessions/reset tokens, verification, cookies and role gates | Add separate verified academy/platform authority; retain global user ID/role and login/reset/session behavior |
| Navigation | AppRoutes, PublicLayout, WorkspaceLayout, Header, common controls, Dialog, useLoad/useAction and Recharts | Separate SaaS/academy/student shells; current saas-admin and academies routes are redirects, not delivered dashboards |
| Courses | course-models/courses, Studio/Editor; embedded section/lesson/quiz IDs | Enable scoped instructor writes only after legacy-route isolation; keep IDs, URLs, validation, admin workflows and public previews |
| Student learning | learning, Player/Quiz, enrollment progress/attempts/embedded certificate | Verify academy/course/enrollment relations; preserve own learning, course access and completion evidence |
| AI | tutor/context, OpenAI/Claude/Groq/reference adapters | Scope material, conversation, PDF and follow-ups; no private student-chat access from platform role |
| Videos/library | YouTube/channel IDs/search, assignments/jobs, saved videos/additional learning/playlists | Preserve public API metadata; scope private course relations/jobs; current playlist UI redirect is not a complete visible playlist experience |
| Money | Stripe course orders/refunds, separate demoPayments | Preserve historical provider/order IDs and routing; new demo requests require authorized review instead of current automatic unlock |
| Offline/media | assets/download packages/history/IndexedDB/PWA | Scope server bytes and references; reviewed browser-data transition; no immediate revocation promise for downloaded files |
| Collaboration | Server practice/MCQ/advisory evidence; browser assignments/messages/scheduling previews | Do not market previews as working services; server-backed collaboration/live-class release needs its own implementation contract |
| Operations | Existing test files, development launcher and native indexes | No local/seed/start launch for inspection; startup can mutate indexes/demo access/jobs |

Missing: active tenants/memberships/platform grants, academy-scoped management, SaaS public site, plans/manual service terms, SaaS billing/demo review, platform console, branded public academy, verified domains, server support and authoritative collaboration. Existing features are a foundation, not proof these missing systems work.

### Authoritative phase dependencies and gates

This table supersedes conflicting phase labels, live-provider priorities and 21-item menu references in the older baseline below.

| Phase | Exact work boundary | Dependencies and acceptance |
|---|---|---|
| 0 / 0.5 | Reuse audit; reconcile demo-first requirements, current plan and pending commercial/ownership choices | Current task ends at Owner review; no implementation |
| 1 — Secure foundation | Add validated tenant/membership/grant definitions, immutable verified contexts, permissions, scoped repositories, reference guards and synthetic isolation tests | Separate bounded source/test approval. Existing accounts untouched, no operator bootstrap/live backfill. Do not expose independent writable academies until every relevant legacy path is protected |
| 2 — Public SaaS entry | SaaS root hero/features/pricing/info/FAQ; global account reuse, instructor intent/onboarding and academy profile | Phase1 context/security acceptance; backend offers only, honest unavailable pricing; preserve student catalog/login/course links |
| 3 — Manual subscription/demo | Versioned plans/quotes, pending requests, platform review, demo grants/terms/invoices, renewal/expiry14-day grace/outbox | Approved demo offers and reviewer policy; no gateway; duplicate/race/failure/cancellation/term arithmetic tests; no success-redirect activation |
| 4 — SaaS Super Admin | Real business console with 20 requested menus, scoped platform capabilities, academy/instructor/term/demo histories, notification/support/audit and four-book reporting | Phase1–3 services; explicit named platform operator approval separately. No automatic global-admin elevation; no learner-content browsing |
| 5 — Academy instructor | Adapt scoped course editor, students/enrollments, authorized assessments/certificates, AI/video, branding, analytics and demo course-review inbox | Full legacy route/reference isolation; approved academy ownership and service grants; A/B course/student/finance/AI/file/job tests |
| 6 — Academy/student | Branded path-based public academies; global student identity; scoped catalog/checkout, pending demo course payment, approval-based enrollment and existing player | Phase 5 course/reviewer boundaries; paid/free/access/refund/history/progress/certificate/offline regressions |
| 7 — Domains/live payments | Verified subdomains/custom domains/DNS/TLS/SSO and separately evaluated Pakistan gateways/direct instructor merchants | Separate Owner/provider/operations approval; never route student money centrally by assumption. No work on real payment integration now |
| 8 — Security/quality release gate | Comprehensive isolation/regression/payment/accounting/AI/UI/accessibility/performance tests and remediation | Tests are continuous from Phase1, not postponed here. Accurate executed/passed/failed/skipped and real-vs-mocked evidence |
| 9 — Production | Verified deployment/monitoring/backups/restore/rollback/staged pilot and operational handover | Explicit production approval; known critical isolation/payment defects block release |

**Visibility expectation:** Phase1 foundation alone does not add a usable SaaS dashboard. Public SaaS screens arrive in Phase2; the business dashboard in Phase4. Do not claim a redirect or static mockup is the finished console. Each phase stops for review/approval before the next; a combined scope needs explicit approval.

### First bounded Phase 1 implementation package proposed for approval

1. Add pure policy/model-definition modules without automatic collection/index creation or seed hooks.
2. Resolve academy context from authenticated identity plus verified active membership; resolve platform context from explicit named grants. No client tenant/role/capability selector is trusted.
3. Create immutable context through a private factory, with server-verified provenance, least-privilege capabilities and assignment restrictions. Missing, inactive, forged or mismatched scope fails closed.
4. Scoped native repository primitives enforce tenant on reads/count/update/delete/upsert; immutable ownership keys, projection/return safety, sessions and all nested references. Reject aggregation/bulk operations until a reviewed scoped implementation exists; do not pass raw tenant-supplied pipelines through.
5. Add independent platform-grant authorization checks; an existing admin role, owner membership or profile update never grants platform rights. No real account grant/revoke operation or bootstrap UI is enabled.
6. Add synthetic A/B context/repository/permission tests with adversarial identifiers, nested references, revoked membership, forged context and ownership-key mutation. Start with in-memory adapters/pure tests; Mongo integration only in an explicitly guarded isolated random edunex_test_* database under separate bounded permission, never the real source.
7. Inventory and test the compatibility boundary before mounting any new private HTTP routes. Add explicit negative tests for legacy global-admin/private resource paths before independent academy writes. Do not globally change legacy auth/enrollment rules in this first slice.
8. Update docs and report exact files/schema definitions/APIs/test evidence. No active onboarding, academy/course writes, grants, prices, demo activation, source backfill or UI relabeling in this slice.

Proposed new paths: server/tenancy/policy.js, models.js, context.js, repository.js, references.js, platform-policy.js and server/tenant-foundation.test.js. Names are proposed until source implementation approval. Model definitions use autoCreate:false/autoIndex:false; tests must prove import does not connect/write. First slice should avoid editing server/db.js connect() or server/app.js startup. Later runtime adapters/auth integration require explicit tests and route review.

### Proposed database changes — not applied

Reuse users, courses with embedded lessons/quizzes, enrollments with progress/certificates, orders, assets, reviews, tutor, notifications/audit and personal-library records. New logical entities: tenants, tenantMemberships, named platformGrants, invitation/profile metadata, versioned SaaS plans/terms/subscriptions, purpose-bound demo requests/grants, invoice records, outbox and later domain/support records. Reconcile logical entities to physical collections at approved implementation; do not duplicate Course/Lesson/Certificate systems.

Tenant-owned new resources require canonical tenantId. Existing IDs and missing-field legacy records remain unchanged until a reviewed association migration. Identity/personal learning is not blanket tenant-owned. Require tenant/user membership uniqueness; grant/source/invoice/idempotency uniqueness; tenant/status/date pagination indexes. Do not run index creation during this planning or first pure-module slice.

### Demo-payment and entitlement contract

- Demo only for current development; no live gateway/card fields. Four financial categories and provider sandbox environments remain distinct.
- Pending/approved/rejected/failed/**cancelled** requests. Cancellation is distinct from subscription cancellation and real refund.
- Recommended new cancellation rule: requester may cancel only their own pending request, with scope/revision checks and audit/outbox; an approve/cancel race has one winner. Terminal attempts never reopen. Cancelling pending renewal does not remove existing service/course rights. Exact delegated reviewer cancellation authority remains Owner review.
- SaaS reviewer needs platform permission; course reviewer needs verified academy/course authority. Review bypass/self-approval/fallback policies are not silently approved.
- Server approval plus idempotent applied grant activates demo access; client button/redirect cannot.
- Manual 1/3/6/12-calendar-month terms; preserve 14-calendar-day numeric grace and versioned policy. Numeric demo prices/currency/quotas are still unspecified: no purchase until configured.
- Real SaaS revenue/MRR/ARR/earnings/settlements exclude all demos; never reclassify old demo receipts as real.
- Current demo-to-paid enrollment conversion resets learning fields; any later conversion must be separately refactored/tested to preserve authorized progress/attempts/certificates.

### UI/UX implementation contract

Reuse semantic tokens, Lucide, Dialog, skeleton/error/empty/action helpers, accessible charts and saved light/dark preference. Public hero uses “Launch Your Own Online Academy. Grow Your Education Business.” and the requested supporting copy, Start Your Academy / Explore Features CTAs. Dashboard previews are labeled previews, never invented customer metrics/testimonials.

Platform console has the latest 20-item navigation with explicit Demo Payments. The older standalone Students Overview and Payment Settings menu positions are superseded: retain aggregate student capability under authorized academy/analytics views, and future approved payment configuration under Platform Settings; no unrestricted student access. Course instructor shell, student workspace and public academy remain distinct while sharing primitives.

Live classes/custom domains/direct live payments are future capabilities until verified. Label availability honestly. Framer Motion is not installed; dependency addition is a future approved UI decision, not a reason to alter packages during planning. Use purposeful reduced-motion-safe interactions and desktop/tablet/mobile keyboard/contrast checks.

### Migration, regression and rollback

Real association gate: authoritative Mongo source confirmed -> supported consistent backup -> verified isolated restore/counts/references -> explicit legacy academy/name/slug/owner/operator manifest -> additive repeatable staging dry run -> preservation and rollback review -> separate live approval. Unknown/shared assets, orphan refs and anonymous cleared Tutor usage remain unresolved; never guess ownership or replay payment events.

Per phase test login/verification/reset/session/logout, catalog/previews, free enrollment, paid/demo access distinctions, player/resume/progress, quizzes/practice/certificates, Tutor/video, downloads and current instructor/admin assignment workflows. Tests must distinguish mocked provider behavior from live evidence. Existing flows.test.js seeds and drops an isolated random DB; do not run it against an unverified target or invoke npm run local. Build writes dist and belongs to approved implementation validation, not this read-only source review.

Rollback source by a reviewed inverse diff over our changes, preserving uncommitted work; do not git reset/clean. Data rollback removes only manifest-owned unchanged additions with revision checks; preserve concurrent learning/orders. Never replace active DB with old backup or recreate identities/enrollments. Feature exposure stays off until isolation acceptance; rollback/revoke no unauthorized actual grants.

### Decisions still pending / stop point

Bounded Phase1 code/test approval; named platform operators; exact reviewer delegation/self-review; authoritative database and legacy cohort; configured demo prices/currency/quotas/cost ceilings; calendar overlap and grace action/effective-date details; retention/privacy schedules; support/recording/domain operations. Live merchant/settlement and production approvals remain later.

Owner explicitly requested final plan first during this turn. **No Phase1 implementation has begun.** Review the first bounded package above; approval of that slice does not authorize later phases, real-data migration, platform privilege changes, payments or deployment.



This is a proposed work plan, not implementation authorization. Phase 0 stops at documentation review. Preserve the dirty working tree; never reset/clean it to implement this roadmap.

## Phase gates and acceptance

| Phase | Bounded work | Acceptance before completion / next approval |
|---|---|---|
| 0 — Audit | This source inventory, business/PRD, database/security/UI/payment/navigation/test documents and approval record | Owner reviews current-vs-proposed findings, Pakistan/manual-renewal implications and unresolved decisions; no code/data changes |
| 1 — Foundation | Verified contexts, explicit platform grants, membership/permission model, scoped repositories, reference validation, compatibility boundary and isolated security fixtures | Every legacy/private route classified; two-academy native/HTTP denials; unchanged legacy login/learning; no writable independent academy bypass; no live mapping/grant without separate approval |
| 2 — SaaS public site | Reuse public layout; SaaS root, features/solutions/pricing/how/about/contact/legal/account journeys and instructor intent | Honest feature/price availability, backend-backed submissions, mobile/keyboard checks, student links retained; no fake purchase success before Phase 3 |
| 3 — Subscription system | Demo-only 1/3/6/12-month manual quotes/requests/authorized approvals/terms/invoices, expiry/grace/reminders/reconciliation | Verified one-time receipt grants exactly one correct term; failure/duplicates/order/retry/refunds tested; no automatic renewal or lost legacy learner access |
| 4 — SaaS Super Admin | All 20 latest navigation contracts, including Demo Payments, named operator login, instructor/academy records, plan versions, billing/support/audit and real metrics | Permission-specific API/UI tests; no global-admin promotion; correct business-only data and qualified manual normalized metrics |
| 5 — Instructor academies | Scoped current editor/video/student/progress/certificate/sales, brand/settings, assignments/support; live service only after provider/scope approval | A/B private-data tests across all legacy/new routes, uploads, AI/video jobs and teaching workflows; no browser preview sold as authoritative service |
| 6 — Student experience | Academy public/student views, global identity and valid multi-academy purchases, own resources/notes/offline migration | Student sees only authorized learning; A/B instructors see relevant students only; legacy IDs/URLs/progress/certificates preserve |
| 7 — Domains/live payments | Separately approved verified domain/DNS/TLS/SSO and Pakistan live SaaS/instructor merchant routing; retain separate company/instructor books | Correct recipient/account/environment, duplicate/refund reconciliation, no demo mixing; no unapproved central collection/commission/payout |
| 8 — Security/testing | Complete authorization/tenant/financial/regression/UI/performance/provider-sandbox suite and remediation | No unresolved critical isolation/payment/continuity defect; truthful test evidence and known limitations; full requested journeys pass |
| 9 — Production readiness | Verified domains/SSL/session handoff, hosting, monitoring, backups, recovery/runbooks, staged pilot/rollout | Restore/rollback drills, owner/provider/legal/operations approvals, deployment evidence and separately authorized production launch |

Each phase report must list files, schema/index/data changes, API contracts, executed/passed/failed/skipped tests, external mocks versus real calls, known issues, rollback and the exact next authorization sought.

## First safe development task after Phase 0 approval

A bounded Phase 1 slice should implement and test context/permission/repository primitives in isolation, without enabling onboarding, academy writes, live grants or backfill. Recheck current source first; archived SaaS code is only a reviewed reference.

Even this slice needs explicit source-code approval and separately bounded temporary-database permission. Do not infer approval from the existence of this document.

## File-by-file transformation plan

All paths below are future affected modules; no edit was made in Phase 0.

| Existing file / module | Planned internal work | Behavior to preserve |
|---|---|---|
| server/app.js | Central authorization/context ordering, provider-specific callback mounts, request IDs, safe errors and job lifecycle | Existing middleware security and all legacy routes; raw Stripe signature body |
| server/db.js | Scoped/global repositories, transaction/session propagation and reviewed index registry | Current records/IDs and old uniqueness; no index writes from “read-only” inspection |
| server/auth.js | Global identity reuse, instructor intent and context-safe session/step-up integration | Hashing, verification/reset, secure cookie, session rotation/revocation |
| server/course-models.js | Additive tenant/reference validation for approved new/backfilled records | Embedded section/lesson/quiz/certificate IDs and existing statuses |
| server/courses.js | Capability/assignment checks, academy catalog/visibility, scoped editor/uploads and helpers | Existing create/edit/publish validation, public legacy links, published curriculum IDs |
| server/learning.js | Canonical academy/enrollment/resource checks and scoped evidence | Completion/attempt/certificate rules, unpublished enrolled access; never backfill with enrollment() |
| server/billing.js / payment-config.js | Wrap current course gateway in purpose/merchant adapter and contextual fulfillment | Historical orders/provider IDs, idempotency, refunds and existing confirmation URLs |
| server/demo-payments.js | Explicit simulation purpose/environment and scoped notifications/reports | Current demo rules and exclusion from production paid rights |
| server/admin.js | Constrain legacy teaching/admin/report paths; separate platform business services | Existing legitimate legacy administration; no automatic Super Admin grants |
| server/tutor.js / tutor-context.js | Authorized tenant/user/course retrieval, reference/PDF checks, history/clear privacy | GPT/Claude/Groq/reference behavior and anonymous cleared usage |
| server/ai-providers.js / openai-tutor.cjs | Tenant opt-in, configurable usage/cost ceilings, private safe errors | Existing SDK/HTTP adapter contracts and language modes |
| server/practice.js / insights.js / skill-activity.js | Scoped own attempts/teaching summaries and evidence provenance | Scored MCQs vs advisory written work; no arbitrary execution or false mastery |
| server/youtube.js / shared/video-search.js | Preserve actual channel IDs/search filters/pagination; fair budgets/cache partitioning | Real official API data, transparent fallback/quota errors |
| server/course-videos.js / video-recommendations.js | Academy permissions/reference checks and trusted scoped job ownership | Approval/order/version/lease behavior and protected lessons |
| server/discovery.js / youtube-catalog.js | Public/academy/personal purpose-aware discovery | Existing public catalog compatibility without private-course leakage |
| server/video-library.js / additional-learning.js / playlists.js | Own personal data plus verified optional course association | Independent learning, notes/history and current sharing/hidden-UI choices |
| server/course-downloads.js / download-zip.js | Tenant-aware file grants and storage checks | Authorized packages, file limits and no YouTube stream downloads |
| server/seed.js / local.js / maintenance scripts | Isolate/document future staging-only tooling; add explicit tenant/system scope to approved jobs | No accidental invocation against authoritative data; no IDs recreated |
| src/routes/AppRoutes.jsx / utils/routes.js | Real future SaaS/academy routes and permission-derived destinations; legacy adapters | Student/course/certificate URLs, safe redirects and role workflows |
| src/context/AppContext.jsx / services/api.js | Verified context state and clear context-switch/reset behavior | Existing authentication/themes; no frontend-only tenant authority |
| src/layouts/* / components/layout/* | Reusable public/platform/academy/student shells, purpose-specific search/nav | Existing desktop/mobile controls, keyboard/focus and student entry |
| src/pages/public/* / auth/* | SaaS-first pages and instructor registration intent | Existing account verification/reset and legacy catalog/course routes |
| src/pages/instructor/* | Reuse editor/overview; real scoped teaching services for browser previews | Current admin editor and instructor assignments until compatible rollout |
| src/pages/student/* / components/learning/* | Tenant-aware own learning and contextual AI/video/data sources | Player, quiz, progress, downloads and certificates |
| src/pages/admin/* / components/charts/* | Keep legacy teaching console separate; reuse chart UI only, not wrong finance dataset | Clearly labeled legacy/demo records; actual chart data |
| src/services/courseDownloads.js / offline-public/* | Reviewed user/tenant/resource/version offline association and privacy | Existing legally downloaded material; no offline YouTube promise |
| src/data/workspace.js / demoFiles.js consumers | Replace only approved collaboration previews with server services; migration/UX labels | Existing local data until reviewed export/association; no silent loss |
| src/styles*.css / styles/* / common.jsx | Scoped design aliases/components and measured accessibility | Saved theme and legacy visual/functionality stability |
| package.json / package-lock.json / vite.config.js | Change only if approved implementation needs it; preserve module/build/proxy behavior | No unnecessary dependencies/framework replacement |
| Existing tests | Preserve legacy regressions; add actual tenant/business/security cases | No deletion/weakening merely to make a new implementation pass |

### Proposed additive files, subject to implementation review

Foundation: tenant-policy.js, tenant-context.js, tenant-repository.js, explicit global/public repositories, schema definitions and context tests.

Business: academy registry/membership services, platform-admin routes, saas-plans.js, saas-subscriptions.js, service-term policy, subscription-payments/invoice/ledger services.

Providers/jobs: approved gateway adapters under a small payment-providers boundary, durable event/reconciliation/expiry/email jobs and audit helpers.

Experience: scoped public SaaS pages/layout, platform business pages, academy branding/public context and reuse wrappers around existing teaching/learning components.

New server-backed collaboration: assignments/submissions/grading, support/messages/attachments, notification delivery, and a separately approved classroom service. Later: domain verification/TLS/SSO adapters and operational runbooks.

Do not duplicate the existing Course/Enrollment/Order/Review/AI/YouTube systems or split embedded lessons into new collections without a documented migration need.

## Data rollout and rollback dependencies

Before any real mapping: source confirmation → consistent supported backup → isolated restore verification → explicit cohort/owner manifest → reversible staging rehearsal → full referential/access comparison → separate live approval.

Use small feature-controlled changes and migration manifests; rollback only owned changes, never Git-reset user work or restore old data over concurrent learning/payments. Old payment events must not be replayed as a migration technique.

## Stop/review criteria

Stop implementation on unclear merchant responsibility, unknown legacy ownership, unsupported instructor routing, a cross-tenant bypass, a missing backup/rollback guarantee, unapproved policy/pricing or a regression in learner continuity. Complete independent safe work and document the blocker; do not substitute fake data or broaden authority.
