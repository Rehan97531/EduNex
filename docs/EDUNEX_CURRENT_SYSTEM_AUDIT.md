# EduNex Current System Audit
Date: 23 November 2026 | Scope: Phase 0 only | Assessment: source inspection, not a production certification

## Executive assessment
EduNex is an existing single-platform LMS implemented as a modular Express application with a React/Vite frontend and MongoDB persistence. It has substantial course, enrollment, payment, AI, video discovery, assessment, and offline-resource functionality. It is not yet a multi-tenant education SaaS.

The principal transformation risk is introducing academy accounts before establishing an enforced database boundary. Global roles and instructor ownership checks are useful existing controls, but they do not provide academy membership, tenant permissions, subscription entitlements, or isolation across independent academies. Most services use native MongoDB collections through mongoose.connection; a Mongoose schema plugin alone would leave these queries unprotected.

This document describes implementation visible in source. A feature marked “backend implemented” has supporting code; it has not thereby passed a live acceptance test.

## Scope, evidence, and limitations
Repository inspected: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.
The initial desktop workspace was a different directory; the audit follows the actual LMS repository.

Reviewed package/configuration files, active entry points, routes, authentication, database/index definitions, course schemas and validation, payments, AI adapters, video discovery, downloads, browser storage, frontend pages, existing documentation, and test definitions. Existing documentation was treated as context rather than proof of current behavior.

No application code, environment variables, packages, or existing files were intentionally changed. No application startup, database connection, database inspection, backup, migration, seeding, financial transaction, provider request, or package installation was performed. Live record counts, deployed indexes, provider credentials, API availability, merchant eligibility, dependency vulnerability status, and production security remain unverified. Secret values are deliberately absent from this report.

The working tree already contained extensive changes before this audit. Those are not audit deliverables and must not be reset when implementing later phases.

## Evidence map
Paths below are relative to the repository root.

| Area | Primary evidence |
|---|---|
| Runtime and dependencies | package.json, vite.config.js, index.html, src/main.jsx |
| API assembly and startup | server/app.js, server/dev.js, server/local.js |
| Identity and global roles | server/auth.js |
| Native collections and indexes | server/db.js |
| Course schemas and curriculum | server/course-models.js, server/courses.js, server/curriculum-templates.js |
| Access and progress | server/learning.js |
| Real and simulated payments | server/billing.js, server/payment-config.js, server/demo-payments.js |
| AI and authorized context | server/ai-providers.js, server/openai-tutor.cjs, server/tutor.js, server/tutor-context.js |
| Video discovery and assignments | server/youtube.js, server/youtube-catalog.js, server/video-recommendations.js, server/course-videos.js |
| Personal learning | server/video-library.js, server/additional-learning.js, server/playlists.js |
| Practice and skill evidence | server/practice.js, server/insights.js, server/skill-activity.js, shared/skills.js |
| Downloads and offline storage | server/course-downloads.js, server/download-zip.js, offline-public/offline-store.js |
| Routing and browser workspace | src/routes/AppRoutes.jsx, src/context/AppContext.jsx, src/data/workspace.js |
| UI and browser-only teaching workflow | src/layouts/WorkspaceLayout.jsx, src/pages/public/Teach.jsx, src/pages/instructor/Assignments.jsx |
| Test definitions | server/flows.test.js, server/video-query.test.js, server/tutor-sdk.test.js |

## Current architecture

### Runtime
Package identity is edunex 2.0.0 with ES modules and Node >=22.12. The frontend uses React 19, React Router, Vite, Lucide icons, Recharts, and highlight.js. The backend uses Express 5, Mongoose 9, Helmet, Nodemailer, Stripe, and an OpenAI SDK adapter; Claude and Groq adapters are also present. This inventory does not establish security or current provider model availability.

The active HTML entry loads src/main.jsx. Legacy CRA-era src/App.js and src/index.js coexist with the current structure; future work must follow active imports before removing anything.

Vite proxies /api to the local backend. Express mounts modular routers and can serve a built SPA. Startup connects MongoDB, creates indexes, synchronizes approved demo payments, and schedules video discovery. Consequently, starting the application is not a read-only audit action.

No independent durable AI course-generation worker, conferencing implementation, SaaS billing engine, tenant resolver, or external storage abstraction was identified.

### Frontend
Routes are lazy loaded with role-based wrappers and shared layouts. Public pages cover discovery, details, previews, authentication, and certificate verification. Student routes cover learning, videos, saved/recent videos, additional learning, offline materials, practice, skills, roadmap, tutor, orders, and demo payments. Instructor Studio exposes assigned courses and students. Administration covers users, courses, curriculum, videos, AI configuration, payments, reports, and audit views.

Dark/light styling, purple accents, common dialogs, buttons, charts, loading/error components, and a discovery palette provide a reusable foundation. Responsive and accessibility behavior still requires actual browser testing.

There is no academy switcher, tenant onboarding, SaaS subscription page, membership-based team interface, custom-domain administration, or live classroom implementation in the active route tree.

### Persistence distinctions
MongoDB supports core learning and transaction records. Some surrounding workspace experiences remain browser previews, not shared backend systems. src/data/workspace.js initializes example assignments/events; instructor assignments explicitly identify browser-local submissions and grading. Teaching applications are saved as browser drafts. Messages, scheduling, workspace notes/discussions, preferences, and similar features must be traced individually before promising synchronized multi-user workflows.

AppContext uses a shared browser workspace key with some user-specific subkeys. Offline IndexedDB keys contain userId, courseId, and resource id, but no tenantId. These are not academy isolation mechanisms.

## Existing feature analysis

| Capability | Source-based status | SaaS implication |
|---|---|---|
| Registration/login/reset/verification | Backend implemented with global identities and roles | Retain identities; add academy memberships |
| Course catalog, details, previews | Published-course filtering and server APIs present | Define platform marketplace versus academy visibility |
| Course builder/publishing/assets | Backend validation and admin writes present | Delegate scoped permissions rather than granting global admin |
| Instructor course/roster views | Assigned instructor/owner checks present | Not a complete autonomous academy management workflow |
| Enrollments/progress/quizzes/certificates | MongoDB-backed access and records present | Preserve IDs, completion evidence, certificate references |
| Stripe course checkout | Server-priced one-time payment verification and webhook processing | Separate future subscription billing and settlements |
| Demo payments | Separate simulated records and demo-mode access rules | Keep outside actual revenue and paid subscription metrics |
| GPT/Claude/Groq tutor | Server adapters, provider selection, authorized lesson context | Availability not tested; add tenant quotas and retrieval scope |
| Curriculum generation | HTML/CSS/JavaScript templates and generic AI outline support | Not a complete background course-content generator |
| Universal YouTube discovery | Server integration, channels/IDs, filters, cache, quota handling | Existing engine should be extended, not duplicated |
| Official course videos | Assignment/approval/order model present | Keep distinct from student-discovered resources |
| Saved/history/additional learning | User-owned MongoDB APIs present | Add academy context only where academically associated |
| Playlists | Backend and older components remain; active navigation redirects to saved videos | Preserve prior removal preference; no unsolicited reactivation |
| Practice and skill growth | Structured practice, quiz evidence, recommendations/roadmap | No arbitrary code execution; advisory evaluation is not verified mastery |
| Downloads/offline | Enrollment-checked manifests, ZIP packaging, IndexedDB resources | Tenant-scope future cache/storage; YouTube remains online |
| Assignments/messages/schedule | Significant browser-preview behavior | Persist and authorize before claiming business readiness |
| Multi-tenancy/subscriptions/live classes | Not implemented as requested SaaS capabilities | Future work only |
| White-label domains/settlements | Not implemented | Require explicit provisioning and financial decisions |

## MongoDB models and relationships
Only selected entities use explicit Mongoose schemas and validation helpers; many collections use direct native writes. “Collection” below means a source reference, not confirmation of a live collection.

| Entity or collection family | Current relationships and isolation | Migration concern |
|---|---|---|
| users | Global unique email and student/instructor/admin role | One identity may join many academies; do not clone users |
| sessions, tokens | User references, hashed tokens, expiry indexes | Membership changes must invalidate or reauthorize access |
| courses | ownerId/instructorId; embedded sections, lessons, quizzes | Add academy boundary without changing nested IDs |
| assets | Owner reference and MongoDB bytes | Person ownership alone cannot establish tenant ownership |
| enrollments | Unique userId/courseId; embedded completed IDs, quiz attempts, certificate | Preserve sources, history, uniqueness, and certificate codes |
| orders | User/course, pending uniqueness, Stripe session references | Preserve monetary currency, provider IDs, refunds, provenance |
| demoPayments | Separate unique user/course and status/history | Never convert simulated transactions into real ledger entries |
| reviews | Course/user uniqueness, rating/comment/showcase fields | Visibility and moderation must follow academy/public policy |
| tutor, tutorConversations | User/course/conversation history | Tenant retrieval and conversation isolation required |
| practiceAttempts | User/course/lesson, answers/evaluation | Keep evidence tied to original curriculum and user |
| activity, notifications, audit | Global user/course/action references | Add tenant context and scoped access, preserve historical attribution |
| courseVideoAssignments | Course/lesson references and ordered approved videos | Reject cross-academy course/lesson combinations |
| lessonVideoRecommendations | Course-linked discovery state and retries | Scope jobs, leases, and assignments; do not fabricate counts |
| youtubeSearchCache, youtubeVideoMetadata | Cached public API data with TTL | Public metadata may stay shared; private associations may not |
| youtubeUsage, limits | Provider/API and user usage buckets | Add atomic tenant accounting without bypassing global quota |
| studentVideos | User-owned saved/history records | Decide personal versus academy association explicitly |
| studentAdditionalLearning | User/topic, optional course, notes | Independent learning must not modify official progress |
| videoPlaylists | User-owned ordered references, privacy and sharing | Dormant UI is not deletion; preserve records |
| downloadHistory | User/course/resource audit and expiry | Tenant authorization and retention policy needed |

The current course schema supports text/video/resource/quiz lessons, preview flags, asset references, skills, challenges, and download permissions. Section and lesson IDs are embedded and used by progress; splitting them into new Modules/Lessons collections is not necessary for the first SaaS migration. Course validation bounds sections, lessons, prices, text, and references. Enrollment sources distinguish free/payment/demo/admin.

Existing indexes include unique email, enrollment and review pairs, pending orders, Stripe session IDs, demo payment pairs, certificate codes, history lookups, and TTL cleanup. They are declared in server/db.js. No tenant-aware indexes or memberships were identified. Any index change must first inspect actual data and deployment behavior.

## Existing controls worth preserving
- Salted scrypt passwords, timing-safe verification, hashed session/reset tokens, one-use reset/verification flow, and session expiry.
- HttpOnly session cookies, SameSite policy, production secure cookies, mutation origin/content-type checks, Helmet/CSP, safe error responses, and throttling.
- Server-side role checks, course-owner/instructor checks, enrollment checks, preview filtering, protected asset access, and quiz-answer stripping.
- Server-priced checkout, signed Stripe webhooks, payment/session/amount/currency validation, and idempotent fulfillment guards.
- Separate demo transaction records and production exclusion of simulated enrollment.
- Backend AI/YouTube credentials, bounded uploads, download permissions, and official embedded YouTube playback.

These controls do not constitute a penetration test or proof that all endpoints are safe.

## Security and tenant-isolation gap register
Priority describes the risk of enabling SaaS, not evidence that nonexistent tenants can currently be exploited.

| Priority | Gap | Required response |
|---|---|---|
| Critical | No verified tenant context or tenantId boundary | Default-deny scoped access before onboarding independent academies |
| Critical | Native collection queries bypass schema middleware | Central scoped repositories plus complete route/query inventory |
| Critical | Global admin/instructor roles cannot model academy permissions | Separate platform authority from tenant memberships and course assignments |
| High | Assets/downloads and child references use global IDs/owner | Verify tenant on parent, child, asset, and every association |
| High | AI retrieval/history/jobs and quotas lack tenant context | Scope content, job inputs/results, usage reservations, and conversations |
| High | Notifications, audits, reports, aggregations are platform-oriented | Explicit platform versus tenant endpoints and bounded scoped pipelines |
| High | Single course-payment integration lacks SaaS billing/ledger | Separate lifecycles; durable webhook inbox and reconciliation |
| High | Browser previews/offline keys are not academy-scoped | Persistent permissions and versioned user/tenant storage namespaces |
| High | Public catalog/certificate/playlist policies assume one platform | Explicit publication/sharing policy; no inferred public tenant data |
| Medium | Background discovery runs on API timer | Durable worker ownership, leases, monitoring, retry/dead-letter design |
| Medium | No request ID pipeline or full operational shutdown design identified | Correlation, redacted logging, job drain, connection closure |
| Unverified | Dependency vulnerabilities, restore capability, load limits | Dedicated later scans, restore drills, staging/security/performance tests |

Upload storage is MongoDB-backed with bounded file size; it is not evidence of scalable private video hosting. Download packages are bounded at 32 MiB. Offline resources already delivered to a device cannot be promised to become unreadable after enrollment revocation.

## Compatibility and migration risks
1. Preserve all user/course/section/lesson/enrollment/certificate/provider IDs and actual historical currencies.
2. Do not infer an academy from ownerId alone when users manage several academies or assets are shared. Review ambiguous mappings before backfill.
3. Preserve legacy paid access, demo mode boundaries, unpublished enrolled-course behavior, quiz attempts, and certificate revocation rules.
4. Never automatically promote all existing admins to unrestricted future Super Admin authority.
5. Do not add tenant fallback to private queries when an academy context is missing. Legacy compatibility must be explicit and limited.
6. Browser-local preview content has no trustworthy shared server provenance; importing it requires a separate validation/ownership policy.
7. Existing unique/index constraints need data checks before replacement. Backfills and index builds may cause contention.
8. A rollback after new writes cannot simply restore an old backup without reconciling those writes.
9. Existing documentation has drift: source behavior and browser-only previews must take precedence over marketing descriptions.

## Verification performed
- Parsed 46 server/shared/offline JavaScript/CommonJS files with node --check: 46 passed, 0 syntax failures.
- Attempted an optional JSX parser check using an already available module; @babel/parser was not resolvable. No package was installed. JSX was not mechanically parsed by that attempt.
- Reviewed test definitions in flows.test.js, video-query.test.js, and tutor-sdk.test.js.
- Automated test suites were NOT executed. The flow suite imports seeding and creates/modifies a test database; running it would violate this task's no-database-modification restriction.
- Frontend production build, browser journeys, external APIs, payment callbacks, vulnerability scans, database row counts, and deployed indexes were NOT verified.
- Final documentation verification checks existing-file hashes and links; its result is reported in the delivery message.

## Phase 0 conclusion
Reuse the modular monolith, existing learning schema, validated payment behavior, provider adapters, and UI system. Establish enforced tenant data access and a verified migration map before exposing academy onboarding. The target design and gated delivery sequence are in [Architecture](EDUNEX_SAAS_ARCHITECTURE.md) and [Roadmap](EDUNEX_IMPLEMENTATION_ROADMAP.md).

Phase 1 and all later implementation remain unauthorized until the user explicitly approves them.
