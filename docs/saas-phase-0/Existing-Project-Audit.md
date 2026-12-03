# Existing EduNex Project Audit

## 1. Method and evidence labels

This review uses the current working tree after SaaS removal. “Implemented” means a backend/client path is present in inspected source, not that its external provider or production deployment was tested here. “Browser preview” means localStorage/IndexedDB-driven interaction without an authoritative collaboration backend. “Historical” results are attributed to earlier work.

The full [Source Inventory](Source-Inventory.md) lists current routes and files. Source locations below are repository-relative evidence, not instructions to execute modules.

## 2. Architecture verified

| Area | Current evidence | Implication |
|---|---|---|
| Frontend | index.html loads src/main.jsx; BrowserRouter + AppProvider + AppRoutes | Extend this application; do not replace it with a new frontend |
| React / router | package.json: React 19.3.1, react-router-dom 7.18.6 | Keep existing navigation/components and lazy-route pattern |
| Build | Vite 8.3.5, plugin-react 6.1.2; vite.config.js publicDir offline-public and /api proxy | Existing PWA assets and API same-origin behavior must survive |
| Server | Express 5.3.0; server/app.js mounts modular routers | Keep a modular monolith; add bounded services and explicit guards |
| Module system | package.json type=module; openai-tutor.cjs is the explicit CommonJS adapter | New code should preserve ESM/CJS interoperability |
| Database | Mongoose 9.12.2; server/db.js: native collection accessor | Mongoose query middleware alone cannot isolate existing native queries |
| Validation | server/course-models.js: Course, Enrollment, Review schemas; native writes validate selected paths | Most collections have no equivalent centralized schema boundary |
| Payment | Stripe 20.3.1, server/billing.js, payment-config.js | Existing integration is one-time course billing, not SaaS billing or Connect |
| AI | OpenAI SDK 7.60.0; Claude/Groq adapters via ai-providers.js | Preserve providers; availability/cost/privacy need tenant controls |
| UI | Lucide, Recharts, common components and layered CSS variables | Reuse assets, forms, charts, dialogs, loading/error/empty states |
| Legacy residue | src/index.js/App.js and public/index.html are CRA-era residue; active Vite entry is different | A “React App” on another port is not proof the EduNex entry is serving |
| Runtime maintenance | server/app.js.start calls connect/index setup, demo sync and recommendation jobs | Starting the app is not a read-only audit action |
| Local preview | server/local.js starts a private MongoDB, seeds and starts dev server | Do not use it against the data-preservation workflow |
| Deployment | Current root inventory has no Docker/cloud deployment/CI manifests | Hosting, TLS, jobs, backups and monitoring remain operational design work |

## 3. Functionality inventory and preservation

| Feature | Current implementation/status | Frontend | Backend / collections | Required SaaS treatment |
|---|---|---|---|---|
| Registration/verification/reset | Server-backed global accounts; registration creates student role; verification/email required outside demo | pages/auth/Account.jsx, AppContext | auth.js; users, sessions, tokens | Preserve IDs/sessions and add instructor intent/onboarding without forced global-role replacement |
| Authorization | Backend student/instructor/admin checks plus resource helpers | AppRoutes Require, WorkspaceLayout | auth.js:29–42, courses.js, learning.js | Separate platform grants and tenant memberships; never promote global admin automatically |
| Student overview/My Learning | Backend-backed course/enrollment data with adapted cards | student/Overview.jsx | learning.js, insights.js; enrollments/courses/activity | Preserve old URLs/progress; scope academy-specific views and allow own cross-academy purchases |
| Instructor overview/rosters | Assigned-course views/metrics; not an independent academy control plane | InstructorOverview.jsx, Studio.jsx | courses.js /studio and roster handlers | Introduce membership/assignment-aware write permissions; do not grant every instructor global admin |
| Admin dashboard | Global LMS administration, reports, configuration, user access and certificates | admin/* | admin.js plus billing/courses routes | Retain legacy workflows but confine academy management; create a separate SaaS business dashboard |
| Course builder/lifecycle | Server-backed editor; create/update/status/delete/upload require global admin | instructor/Studio.jsx reused by admin | courses.js:348 onward; courses, assets | Reuse validation/editor, replace authority internally, preserve IDs and publication rules |
| Curriculum/lessons | Embedded sections/lessons/quizzes; HTML/CSS/JS templates and editable starter/AI outline path | Studio, LessonReading | course-models.js, curriculum-templates.js/readings.js | Do not create duplicate Lesson/Quiz collections just to add tenants |
| Free enrollment | Published free course check; durable enrollment | CourseDetails, Overview | learning.js:69 onward; enrollments | Derive academy from course; retain student entitlement independent of SaaS invoice |
| Course access/progress | Own active enrollment; explicitly allowed public previews; progress/quiz evidence and embedded certificate | Player.jsx, Quiz.jsx | learning.js:10–66 and lesson/attempt routes | Add tenant/reference checks without stopping legitimate progress after business expiry |
| Paid checkout/orders | One-time hosted Stripe checkout, provider lookup, verified fulfillment and history | CourseCheckout.jsx, Orders.jsx | billing.js:13–73; orders/enrollments | Keep old records; new orders bind verified academy/merchant and remain distinct from SaaS sales |
| Refunds | Current source handles verified partial refunded amounts; full refund revokes payment-source access | admin/Payments.jsx, Orders | billing.webhook; orders/enrollments/audit | Preserve existing rules; do not reuse course refund logic for subscription termination |
| Demo payments | Separate simulation records, immediate/demo access rules, admin notifications and historical sync | DemoPayments.jsx | demo-payments.js; demoPayments | Exclude from every real financial book; retain explicit labels and environment gates |
| Course ratings | Star-only current form; optional text/showcase API/schema retained | CourseReviewForm.jsx, CourseCard | courses.js reviews; reviews | Preserve actual ratings, avoid invented testimonials or cross-academy review management |
| Certificates | Basic completion certificates embedded in enrollment, public code lookup and admin revoke | Certificates.jsx, VerifyCertificate.jsx, certificatePdf | learning.js/admin.js; enrollments.certificate | No independent accreditation claim; preserve code/holder/date/revocation |
| AI Tutor | Course access, bounded lexical lesson retrieval, citations, chat history/retry/clear; GPT/Claude/Groq/reference selection | TutorPanel.jsx, Tutor.jsx | tutor.js, tutor-context.js, ai-providers.js, openai-tutor.cjs | Tenant/user/course isolation, purpose-based retrieval, budgets and prompt-injection review |
| PDF support | Authorized selected small PDF/text assets; currently a bounded attachment path, not general full-document RAG | Tutor panel | tutor-context.js:22–40 | Preserve current upload/material limits; never claim whole-course/file understanding by default |
| Practice | Generated MCQs scored against stored key; code/written submissions get advisory AI feedback | Practice.jsx, Assessments.jsx | practice.js; practiceAttempts | Retain scored/advisory distinction; no arbitrary code execution in Express |
| Skill/roadmap insights | Evidence/keyword-based interpretation of quiz attempts and activity; client skill visualization | Insights, Roadmap, SkillUniverse, data/skillEvidence.js | insights.js, skill-activity.js | Do not market video completion or “Verified” UI as independent practical certification |
| YouTube discovery | Official backend search/channel IDs, filters, metadata, pagination, caching and quota fallback; local catalog also exists | Videos, LessonVideoSearch, RecommendedVideos | youtube.js, youtube-catalog.js, shared/video-search.js | Preserve public metadata sharing but isolate private course associations, budgets and search context |
| Official topic videos | Admin-managed approval/replacement/order plus lesson access controls | CourseVideos.jsx and editor | course-videos.js; courseVideoAssignments | Academy-authorized editors, not global role bypass; retain lesson IDs |
| Discovery worker | Per-lesson persisted jobs/version/leases, global published-course priming | Status/result cards | video-recommendations.js; lessonVideoRecommendations | Jobs must derive tenant/course ownership and use per-tenant resource limits |
| Saved/history/video notes | Server-backed owner records and playback metadata | VideoLearning.jsx | video-library.js; studentVideos | Personal library remains user-owned; course context is verified, not blanket tenant ownership |
| Additional learning | Server-backed custom topics/notes/associations, course optional | AdditionalLearning.jsx | additional-learning.js; studentAdditionalLearning | Keep curiosity/global private learning distinct from official curriculum |
| Playlists | Backend CRUD/sharing/order/play APIs retained; primary frontend paths redirect to Saved Videos | Playlists.jsx remains in source, route redirects | playlists.js; videoPlaylists | Do not silently restore hidden UI or change personal sharing semantics |
| Authorized downloads | Access-checked file lists/ZIP packaging; instructor-owned/licensed files only | CourseDownloads.jsx, OfflineLearning | course-downloads.js/download-zip.js; assets/downloadHistory | Tenant-aware references/storage; YouTube streams never downloaded |
| Offline learning | IndexedDB per user/course/resource plus service-worker shell | courseDownloads service, offline-public/* | Download preparation/history backend | Browser isolation is not cryptographic enforcement; preserve existing downloads and define entitlement/cache migration |
| Assignments/manual grades | Browser-only preview, with local files/submissions/grades | instructor/Assignments.jsx, student/Assessments.jsx | workspace storage; no authoritative assignment service | New server module/schema/workflow required before production multi-user use |
| Messages/discussions | Browser preview; no server-delivered shared messaging/support | Messages.jsx, Player.jsx | AppContext workspace/demoFiles | Must not be represented as working SaaS support or private multi-tenant collaboration |
| Schedule/live events | Browser calendar/reminders; no verified classroom tokens/attendance/recordings service | Schedule.jsx | workspace storage | Live Classes are future work, not a current production feature |
| Notifications/announcements | Durable signed-in notifications and global announcements; limited delivery scope | Profile/Header | db.notify, learning/admin; notifications/announcements | Add purpose/tenant/audience and durable email-outbox policies |
| Reports/audit | Global LMS metrics/native aggregations and audit records | Reports.jsx, Admin.jsx | admin.js, db.audit | Never use course/demo revenue endpoints as SaaS analytics |
| Teaching application/branding | Browser application draft; no academy brand/domain/policy service | Teach.jsx; profile/preferences | workspace storage | New onboarding/profile/branding/domain services needed |

## 4. Source-proven compatibility hazards

1. server/learning.js.enrollment converts a demo enrollment to non-demo by clearing completed/attempts/certificate fields. **Do not call it during tenant backfill.**
2. courses.js preserves published curriculum IDs and checks linked records before draft deletion. Preserve these invariants.
3. Existing course prices/editor saves are USD minor units. Configurable SaaS currency must not silently rewrite historical course pricing.
4. Existing active enrollments can access unpublished courses. Do not make academy billing expiry a public-catalog or student-access deletion.
5. Tutor clear uses $replaceWith to retain anonymous provider/token usage and remove identifiers. These rows cannot safely be reidentified for tenant billing.
6. Offline keys omit tenant and are client controlled; local workspace data may be mixed on a shared browser/device.
7. settings, audit, notifications and announcements mix global/user/course purposes; naive tenantId injection is unsafe.
8. Legacy /admin reports and user management are global. Wrapping only newly added academy endpoints leaves bypass routes.
9. Current subscription/academy alias routes merely redirect. Existing historical “implemented SaaS” documents must not be treated as current source behavior.
10. Code snapshot existence is not a verified, consistent database backup/restore.

## 5. Reuse versus new work

Reuse: auth primitives, canonical courses/enrollments/orders, editor/player/quiz/certificates, provider adapters, video search/jobs, download packaging, charts/dialogs/forms and CSS tokens.

Refactor: native repositories and authorization, editor permissions, public/academy discovery, uploads/assets, AI scopes/cost controls, analytics, notification audiences, worker identity and payment purpose/merchant resolution.

Add: academy registry/memberships, explicit platform grants, manual-term subscription billing/invoices, SaaS public site/business console, provider capabilities, support service, production assignment/live services, branding and later domain verification.

Do not wholesale restore the removed SaaS prototype: it assumed different subscription behaviors, lacked the full requested business console and has not passed the new Pakistan/manual-renewal acceptance gates.

## 6. Verification limits

This phase made no live provider request, database connection, financial transaction, integration-test execution, app restart or production build. Forty server syntax checks passed. The prior removal task reported 36 passing regressions and a successful build; a new approved implementation must rerun them in a guarded staging environment.

## 7. Preservation matrix for future implementation review

| Existing behavior | Internal change needed | Breaking risk | Preservation / proof |
|---|---|---|---|
| Global identity/session/reset | Add contextual authority, not duplicated accounts | High | Retain IDs/email uniqueness/session flows; test old and multi-context login |
| Legacy admin/instructor assignment | Separate academy and platform permission boundaries | Critical | Explicit cohort/membership/grant review; no automatic promotion or blanket global override |
| Existing course URLs/nested IDs | Canonical tenant resolution and additive association | Critical | URL/ID snapshot and referential tests before/after repeated rehearsal |
| Paid/free enrollment/progress | Separate acquisition from continued learning | Critical | Keep sources/status/evidence and verify unpublished/grace/refund paths |
| Orders/refunds/demo history | Add purpose/merchant/tenant metadata without relabeling old receipts | Critical | Reconciliation and environment/currency checks; no historical payment replay |
| Tutor/privacy/provider history | Scope retrieval/attachments and costs | High | Preserve own chat/retry/clear; keep anonymous usage unassigned |
| Video assignments/jobs | Tenant-reference and resource-budget checks | High | Preserve actual channel/video IDs, job versions/leases and access rules |
| Downloads/offline resources | Tenant grants/version association | High | No automatic deletion; offline migration and authorized file/ZIP tests |
| Browser assignments/messages/notes | Build approved authoritative services gradually | High | Explicit export/import/association plan; keep local data until reviewed |
| Existing UI/design components | Scoped new shells, not whole-frontend replacement | Medium | Legacy journeys, saved theme, accessibility and responsive regressions |

Current admin revenue aggregations sum paid course order amounts; partially refunded paid orders are not a new SaaS net-revenue ledger. The new financial design must calculate separate verified receipts/refunds rather than reuse that existing dashboard total.
