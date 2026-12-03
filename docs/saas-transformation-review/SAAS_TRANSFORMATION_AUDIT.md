# EduNex — SaaS Transformation Audit

Date: 24 November 2026 (Asia/Karachi). Status: architecture/audit proposal only. No source, existing reports, protected P2-A1 files/evidence, configuration or data changes; no tests, services, database/provider calls, migrations or deployment. New SaaS business direction is the requested planning target, not implementation or activation authorization.

## Executive findings

EduNex currently runs as a single-platform LMS. React/Vite, Express, MongoDB/Mongoose, course learning, AI, YouTube and course payment code are reusable. Historical SaaS documents do not establish current SaaS functionality. `docs/EDUNEX_SAAS_REMOVAL.md` records earlier removal; current `src/routes/AppRoutes.jsx:111–112` redirects SaaS/academy URLs to existing workspaces. `server/app.js` mounts no subscription/onboarding/organization management router. Source search found no SaaS plan/subscription checkout lifecycle implementation in active server modules.

Tenant schemas, repositories and selected read integrations remain under `server/tenancy/`, but their installation is test-only (`route-context.js:9–16` requires test mode, generated test DB and ownership proof). They are a starting reference, not a production tenant engine. Current native queries, admin-wide authority, background jobs, asset behavior and payment helpers prevent safely activating tenants through a switch.

The current request reopens SaaS as a target after the previous single-LMS direction. This new documentation set records that change without overwriting historical decisions. Existing governance constraints remain: P2-A1 accepted synthetic-only and frozen; H1/H2 OPEN; O1 Primary + Backup Owner and multiple trigger categories selected, O1.2–O1.6 not formally ratified. No Owner succession, emergency override or Committee activation is authorized.

## Audit method and limits

Repository-wide file inventory and targeted source/relationship/route/test/configuration inspection were performed. Areas inventoried before these reports: src (83 files), server (72), shared (3), docs (68), offline-public (5), plus root package/build configuration. This is not an exhaustive line-by-line penetration test or running-system inspection. Binary artwork, credentials, real database records, private medical/identity evidence and deployed infrastructure were not inspected. Environment variable names/conventions were reviewed from source and `.env.example`, without printing configured values or loading `.env`.

No baseline tests were executed: existing test scripts include database processes/fixtures and require separately approved test boundaries. Retained evidence is explicitly historical: Phase 1 full suite 122 passed/0 failed/1 skipped before P2-A1; P2-A1 final pure suite 51/0/0, comprising 44 new and seven old pure tests. No new combined/full suite pass count is inferred. Existing skipped replica test remains an empty placeholder.

## Actual architecture and startup

| Area | Verified source | Finding |
|---|---|---|
| Frontend/runtime | package.json; src/main.jsx; src/routes/AppRoutes.jsx | React 19.3.1, React Router 7.18.6, Vite 8.3.5, JavaScript/JSX; no stack migration proposed |
| Backend | server/app.js; server/dev.js | Node ESM, Express 5.3.0; modular monolith with native collection operations through Mongoose connection |
| Database | server/db.js:9–61; server/course-models.js | MongoDB/Mongoose 9.12.2; explicit indexes created by connect(); Course/Enrollment/Review schema validation complements native writes |
| Dev launcher | package.json; server/dev.js; vite.config.js | npm run dev invokes server/dev.js through env-file flag; API starts before Vite, proxy /api to loopback API port; API default5000, usual Vite default5173, actual runtime unverified |
| Local preview | server/local.js:67–70 | npm run local creates local setup and runs seed.js; not safe as a read-only audit command; not executed |
| Build/static delivery | vite.config.js; app.js:83–86 | Vite output dist, offline-public publicDir, production static fallback; build/deployment not rerun |
| Styling | src/styles.css; styles/product.css; workspaces.css; common.jsx | Existing token-based light/dark surfaces, cards, forms, loading/empty/error components, role sidebar, Lucide icons, Recharts |

Versions above are package declarations, not an installed-dependency/vulnerability certification. Existing port-in-use handling in dev.js is code evidence, not a verified current process diagnosis.

## Feature reuse and gap matrix

Status means implemented source path, partial/browser preview, dormant foundation or missing from inspected active source. Implemented source is not a new functional test result.

| Feature | Current evidence / status | Reuse / required upgrade |
|---|---|---|
| Registration/login/verification/reset | auth.js:31–120; Account.jsx; hashed sessions, scrypt passwords, email tokens | Reuse identity/session contracts; public registration creates student, never Owner/admin. Organization onboarding must be separate verified membership flow |
| Roles/permissions | authorization/*, auth.role, AppRoutes.Require | Three live legacy roles admin/instructor/student; granular selected reads. No production Super Admin/organization hierarchy. Add separate scoped authority only after approval |
| Admin dashboard | pages/admin/Admin.jsx, Reports.jsx, UsersAdmin.jsx, Payments.jsx | Reuse institution operations; cannot relabel global admin as SaaS Owner without privacy/authority redesign |
| Instructor portal | InstructorOverview.jsx, Studio.jsx, Assignments.jsx | Assigned course metrics/roster and studio exist; regular editor is non-admin read-only, ordinary create/update endpoints admin-only; AI draft editing is separate. Tenant authoring is a real gap |
| Student portal | Overview.jsx, Player.jsx, Assessments.jsx, Certificates.jsx | Reuse enrollment/player/progress/quiz/certificate; add authorized organization context and account switcher without losing global account |
| Course authoring/status | courses.js:356–428; course-models.js | Reuse descriptions, sections/lessons/resources/price/review validation; current states draft/review/rejected/published/unpublished/archived. No existing separate approved state |
| Enrollment/progress | learning.js:16–207; Enrollment schema | Embedded completed IDs/attempts/certificate snapshot; preserve IDs and access. Never infer mastery from watched/completed lessons alone |
| Catalog/reviews/marketplace-like UI | courses.js:151–230; Explore/CourseDetails/CourseCard | Existing single catalog/free-paid enrollment/reviews. Not a multi-seller settlement marketplace; add visibility/listing ownership policy before expansion |
| Videos/YouTube | youtube.js; course-videos.js; video-recommendations.js; Player components | Backend API config/search/channel IDs/caching/quota/media approval paths; reuse integration. Public metadata cache versus private assignment/context scope must be separated |
| Downloads/offline | course-downloads.js; download-zip.js; service/courseDownloads.js; offline-public | Authorized packages, download history and browser offline support; scope manifests/caches/account-switch cleanup, not video stream extraction |
| AI Tutor/providers | tutor.js; tutor-context.js; ai-providers.js; openai-tutor.cjs | OpenAI/Groq/Claude adapters, reference mode, course context/usage controls; no live availability verified. Scope retrieval and budgets per membership/course/organization |
| AI Course Creator | ai-course-creator.js; ai-course-content.js; AICourseCreator.jsx | Name-only draft/job/reference/video/review workflow exists; no automatic publication. noTenant() explicitly rejects academy writes; do not remove without complete authorized tenant write design |
| Practice/insights | practice.js; insights.js; skill-activity.js; shared/skills.js | Persisted lesson-linked quizzes/challenges and advisory AI practice/learning evidence; not a complete exam/instructor grading product |
| Quiz/certificates | course-models.js; learning.js; certificatePdf.js | Single-correct MCQ/pass/time/attempt schema, public certificate code and PDF download. Multi-select/short-answer/proctored exams/templates require additive development |
| Assignments/messages/calendar | pages/instructor/Assignments.jsx; student/Messages.jsx; Schedule.jsx; data/workspace.js | Browser preview/localStorage sharing; not server-authorized cross-device grading, messaging or conferencing |
| Course checkout/refunds | billing.js; payment-config.js; order records | Stripe one-time checkout, signature verification, fulfillment/idempotent mechanisms, refund request/submission/reconciliation. Do not infer live gateway configured or merchant eligibility |
| Demo course payments | demo-payments.js; demo page; db.demo | Persisted simulated requests/admin approval and dev-only demo access rules. Preserve simulations and labels. No current SaaS subscription-demo engine |
| Notifications/reports | db.notify; learning/me notifications; admin.js; Reports.jsx | Basic per-user in-app notifications and bounded reports; no full provider delivery preferences/status engine. Demo summaries separated in UI but live/test/unclassified reporting remains a gap |
| Tenant foundation | tenancy/models/context/policy/repository/mongo-adapters/read-services | Dormant/test-only; prior limitations still apply, including blended student/progress fields in dormant roster, asset and post-state/lifecycle coverage |
| SaaS subscription/pricing/invoices | active source inspection and no matching subscription lifecycle/checkout code | Missing; historical docs/archives are not implementation. Central entitlement engine, billing separation and UI needed |
| Organization onboarding/branding/domains | AppRoutes legacy redirects; no mounted org management router | Missing active workflows. No wildcard domain/SSL verification or self-service tenant creation verified |
| Support/live learning | preview messaging/scheduling; no live provider integration established | Need real support tickets, access controls, notifications and conferencing adapters. Do not market as already integrated |
| Governance | P2-A1 modules/report and H1/H2 Owner review | Synthetic-only core; no real approval execution or durable audit; protected files must not be modified/imported into live workflows |

## API/dependency impact

Existing route families to preserve: /api/auth/*; /api/catalog and /catalog/:courseId; /api/studio and /studio/:courseId/*; /api/courses/:courseId/enroll/player/lessons/downloads/tutor; /api/me/learning/orders/notifications/practice/insights; /api/instructor/ai-course/*; /api/student/playlists and /student/additional-learning; /api/videos/library; /api/youtube/*; /api/admin/*; /api/webhooks/stripe.

Examples verified: GET /api/studio, GET /api/studio/:courseId/roster, POST /api/studio/:courseId/status, POST /api/courses/:courseId/checkout, POST /api/me/orders/:id/confirm, POST /api/admin/orders/:id/refund. Parametrized route families above are summaries, not a claim that every suffix/method exists. Future organization/plan/subscription/domain endpoints are proposed only in the architecture/roadmap.

Native DB callers bypass Mongoose middleware. Tenant authorization must therefore constrain actual find/findOne/count/distinct/aggregate/lookup/update/delete/upsert paths, shared services, payment fulfillment, public catalogs and jobs; a schema field or frontend route guard is insufficient.

## Configuration review

Reviewed example names only: PORT, APP_URL, MONGO_URL, DEMO_MODE, SMTP_URL, MAIL_FROM, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, OPENAI_API_KEY, OPENAI_MODEL, GROQ_API_KEY, AI_DAILY_LIMIT, ADMIN_EMAIL, ADMIN_PASSWORD, YOUTUBE_DATA_API_KEY, YOUTUBE_DAILY_SEARCH_LIMIT, ANTHROPIC_API_KEY, ANTHROPIC_MODEL, VIDEO_AI_MATCHING. Source also uses NODE_ENV, local Mongo launcher options and a YouTube API-key alias. Example declaration does not prove any credential is configured/valid. Actual environment values were not opened or emitted; no config change occurred.

Security controls visible in source: Helmet/CSP, same-origin/fetch-site checks, JSON limits, hashed sessions/tokens, server role/resource checks, throttles, canonical ID guards and inclusion projections. No comprehensive CSRF/XSS/dependency/MFA/production audit certification follows from these observations.

## Main gaps, risks and decisions

H1/H2 remain OPEN. Tenant production activation is blocked by incomplete raw-query/legacy boundary/write/asset/job/authority coverage; new roles must not simply inherit global admin authority. SaaS and course finances must be separate, classified by environment/currency with confirmed refunds distinct. Browser previews must not be promoted as server-backed features. Existing reference retrieval/publication/paid access must stay scoped and compatible.

Decisions needed: ratify new SaaS scope against historic cancellation; maintain Owner as separate governance principal despite combined dashboard wording; resolve O1.2–O1.6; select initial organization/instructor customer segment; approve plan values/free availability and billing intervals; review historical manual renewal/14-calendar-day grace for applicability (do not silently replace/reapply); choose demo-only versus separately approved future live work; approve public listing/legacy ownership/privacy/retention and migration policy. Provider availability for a Pakistan merchant is not established by code or old research.

First safe implementation candidate, after separate approval: isolated public marketing layout/tokens and truthful feature-status content, preserving catalog/course/login URLs and protected core. No organization creation/plan purchase controls may pretend to work before their backend/configuration exists. Backend tenant security and governance must precede any tenant write/onboarding activation.

See companion architecture, roadmap, database, UI/UX and security proposals. Stop after these six documents; no implementation authorized.
