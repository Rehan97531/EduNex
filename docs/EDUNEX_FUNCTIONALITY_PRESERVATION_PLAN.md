# EduNex Functionality Preservation Plan
Date: 23 November 2026
Status: documentation-only preparation for Phase 1 SECURITY DESIGN REVIEW
Repository: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms

## 1. Executive summary
EduNex already contains a substantial single-platform LMS. The SaaS transformation must add academy boundaries around that application, not replace its learning, authentication, payment, AI, or video modules.

The most important architectural finding is that server/db.js exposes native MongoDB collections through the Mongoose connection. Existing ownership, user, role, and enrollment predicates are implemented across individual services. Adding tenantId to a schema or installing a Mongoose plugin would not secure those queries. Conversely, indiscriminately requiring a new tenant field would lock existing users out of their historical records.

Preserve global identity, all persisted identifiers, nested curriculum IDs, enrollment sources and state, assessment evidence, certificate codes, transaction provenance, API response contracts, current URLs, and browser data. Introduce verified tenant context, permission checks, and scoped data access in small, tested increments. Never automatically promote current administrators to future Super Admins.

**Readiness verdict:** sufficient source evidence exists to begin Phase 1 SECURITY DESIGN REVIEW, subject to owner approval. This is not approval for Phase 1 implementation, migration, production rollout, or a claim that tenant isolation already exists. Mapping decisions and security design gates below remain unresolved.

### Scope and evidence limitations
This task inspected source and created only this new document. No application startup, test suite, build, database connection, backup, migration, provider request, package installation, environment/configuration change, or source modification was performed. Current database contents/indexes and external provider availability were not verified.

“Backend-backed” below means the code contains persistence, validation, and route handling; it does not mean the feature passed a live end-to-end test during this task. “Partial” identifies mixed persistence or missing workflow coverage. “Browser-only” means local device state is not an authorized shared backend workflow.

Existing uncommitted Git changes were present before inspection. Do not reset or overwrite them. Prior documentation provides context, but the current route/module definitions govern this inventory:
- [Current system audit](EDUNEX_CURRENT_SYSTEM_AUDIT.md)
- [Proposed SaaS architecture](EDUNEX_SAAS_ARCHITECTURE.md)
- [Implementation roadmap](EDUNEX_IMPLEMENTATION_ROADMAP.md)

## 2. Existing functionality inventory

### Evidence conventions
All source paths are relative to the repository root. All API paths below include the /api prefix. Parameter names denote existing path placeholders. A route family lists its principal operations; it is not a replacement for a complete endpoint permission manifest before implementation.

Common dependencies: React/Vite/React Router for active frontend pages; Express and native MongoDB collection access through Mongoose for backend-backed features. “None” in an API or collection cell means no corresponding persistence was identified for that specific browser feature. Source-referenced collections are not proof of current live collection existence.

### 2.1 Identity, dashboards, and administration
| Feature / status | Frontend evidence | Backend evidence | Collections | Existing API routes | Dependencies and limits |
|---|---|---|---|---|---|
| Authentication — backend-backed | src/pages/auth/Account.jsx; src/context/AppContext.jsx | server/auth.js | users, sessions, tokens, limits, audit, notifications | GET /api/auth/me; POST /api/auth/register, /login, /logout, /request-verify, /verify, /request-reset, /reset; PATCH /api/auth/profile | Node crypto/scrypt; SMTP via Nodemailer where configured; local demo verification behavior |
| Authorization — implemented global roles, partial for SaaS | src/routes/AppRoutes.jsx; src/utils/routes.js | server/auth.js; server/learning.js; server/courses.js | users, sessions, enrollments, courses | Applied across protected routes | student/instructor/admin only; UI wrappers are not the server boundary; no tenant membership resolver |
| Student overview / My Learning — mixed backend and browser content | src/pages/student/Overview.jsx; CourseCard.jsx; charts/Charts.jsx | server/learning.js; insights.js; skill-activity.js; app.js | enrollments, courses, activity, practiceAttempts, tutor, tutorConversations, announcements; browser assignments/reminders | GET /api/me/learning, /me/insights, /me/practice, /me/ai-activity, /announcements | Recharts; current course, progress, recommendations; some upcoming work is browser preview |
| Instructor dashboard / roster — backend-backed reads, partial business workspace | src/pages/instructor/InstructorOverview.jsx; Studio.jsx | server/courses.js | courses, users, enrollments, orders, activity | GET /api/studio; GET /api/studio/:courseId; GET /api/studio/:courseId/roster | Assigned instructor/owner checks; independent academy creation/billing not implemented |
| Admin dashboard / accounts / access — backend-backed | src/pages/admin/Reports.jsx; UsersAdmin.jsx; LearningProgress.jsx; Admin.jsx | server/admin.js; server/db.js | users, courses, enrollments, orders, demoPayments, activity, audit, settings | GET /api/admin/overview, /users, /learning-progress, /audit; POST /api/admin/users; PATCH /api/admin/users/:id, /access | Global admin authorization; platform-wide aggregates, not academy-scoped |
| Configuration — mixed | src/pages/admin/PlatformSettings.jsx; YouTubeSettings.jsx | server/admin.js; server/youtube.js | settings, announcements, audit, youtubeUsage/cache records | GET /api/admin/configuration; PATCH /api/admin/settings; GET/PUT /api/admin/youtube-api; POST /api/admin/youtube-api/test | AI settings/announcements have backend operations; general policy/automation settings also include browser drafts |
| Profile/preferences — mixed | src/pages/student/Profile.jsx; src/context/AppContext.jsx | server/auth.js | users; browser preferences/theme | PATCH /api/auth/profile | Name persisted on server; local presentation preferences are not server policy |
| Notifications/announcements — mixed | src/pages/student/Profile.jsx; Overview.jsx; src/components/layout/Header.jsx | server/learning.js; server/admin.js; server/db.js; server/app.js | notifications, announcements | GET /api/me/notifications; POST /api/me/notifications/read; GET /api/announcements; POST /api/admin/announcements | Backend course/account notifications plus local reminders; not a production push/messaging service |

### 2.2 Courses, learning, and evidence
| Feature / status | Frontend evidence | Backend evidence | Collections | Existing API routes | Dependencies and limits |
|---|---|---|---|---|---|
| Public catalog/details/search/preview — backend-backed | src/pages/public/Explore.jsx; CourseDetails.jsx; Landing.jsx; src/components/courses/CourseCard.jsx; student/Player.jsx | server/courses.js; learning.js; discovery.js | courses, users, reviews, enrollments; video references | GET /api/catalog-stats; /api/catalog; /api/catalog/:courseId; /api/catalog/:courseId/thumbnail; /api/discovery; lesson GET for authorized preview | Published-only catalog; price/level/category filters; preview DTO must not expose paid material |
| Course creation/edit/publish/archive/restore — backend-backed, admin-controlled writes | src/pages/instructor/Studio.jsx; src/pages/admin/Admin.jsx | server/courses.js; course-models.js | courses, users, assets, audit, lessonVideoRecommendations; related enrollment/order checks | POST /api/studio; PUT/DELETE /api/studio/:courseId; POST /api/studio/:courseId/status; PATCH /api/studio/:courseId/catalog; GET /api/studio/instructors | Embedded sections/lessons; validation, publish checks and reference guards; instructor-facing editor does not imply instructor write authorization |
| Curriculum outline generation — partial AI builder | src/pages/instructor/Studio.jsx | server/curriculum-templates.js; courses.js; ai-providers.js | Courses on explicit save; outline cache in process | POST /api/studio/curriculum-template | HTML/CSS/JavaScript templates and generic AI outline; not full background generation of publish-ready lesson content |
| Assets / official lesson content — backend-backed | Studio.jsx; student/Player.jsx; learning/LessonReading.jsx; YouTubeLesson.jsx | server/courses.js; course-models.js; learning.js | assets, courses | POST /api/studio/assets; PUT /api/studio/:courseId/lessons/:lessonId/video; GET /api/courses/:courseId/lessons/:lessonId/file | Owner checks; allowlisted bounded uploads, MongoDB bytes; preserve current limits/signature checks |
| Free enrollment / authorized lesson access — backend-backed | CourseDetails.jsx; student/Player.jsx; Overview.jsx | server/learning.js; db.js | courses, enrollments, notifications | POST /api/courses/:courseId/enroll; GET /api/courses/:courseId/player; GET /api/courses/:courseId/lessons/:lessonId | Unique user/course enrollment; free/paid/demo/admin provenance; unpublished enrolled access differs from public listing |
| Progress / resume / completion — backend-backed | student/Player.jsx; Overview.jsx | server/learning.js | enrollments embedded completed/attempts/certificate; activity | POST lesson /visit, /complete; GET /api/me/learning | Required-lesson progress and last lesson retained; completion must remain idempotent |
| Official quizzes / assessments — backend-backed | learning/Quiz.jsx; student/Assessments.jsx | server/learning.js; course-models.js | enrollments.attempts; courses.sections.lessons.quiz | POST lesson /attempts; POST lesson /attempts/:attemptId | Server scoring, pass/attempt/time rules; answers stripped from learner DTOs |
| Certificates — backend-backed | student/Certificates.jsx; public/VerifyCertificate.jsx; admin/CertificatesAdmin.jsx; services/certificatePdf.js | server/learning.js; admin.js | enrollments.certificate; courses.certificate; audit | GET /api/certificates/:code; GET /api/admin/certificates; POST /api/admin/certificates/:code/revoke | Completion/quiz requirements; stable verification code, historical holder/course/instructor snapshot and revocation |
| Ratings/reviews — backend/API retained; visible UX must be preserved as currently routed | CourseCard.jsx; public/CourseDetails.jsx; components/courses/CourseReviewForm.jsx | server/courses.js; learning.js | reviews | PUT /api/catalog/:courseId/reviews; GET catalog/detail and My Learning aggregates | Presence of a review component does not prove it is active everywhere; preserve star-only versus review-form choices, not old screenshots |

### 2.3 AI, video, independent learning, and offline
| Feature / status | Frontend evidence | Backend evidence | Collections | Existing API routes | Dependencies and limits |
|---|---|---|---|---|---|
| AI Tutor / conversation history — backend-backed, provider availability unverified | student/Tutor.jsx; learning/TutorPanel.jsx; TutorMarkdown.jsx; Player.jsx | server/tutor.js; tutor-context.js; ai-providers.js; openai-tutor.cjs | tutor, tutorConversations, courses, enrollments, settings, limits | GET/POST /api/courses/:courseId/tutor; GET/POST .../tutor/conversations; DELETE .../tutor/conversations/:conversationId/messages; POST .../tutor/:messageId/regenerate; PATCH .../tutor/:messageId | OpenAI SDK, Anthropic and Groq HTTP calls; authorized materials/reference mode; explicit provider selection, bounded PDFs/context; configuration presence is not successful connection |
| Practice / skill assessment — backend-backed with advisory limits | student/Practice.jsx; Assessments.jsx | server/practice.js; ai-providers.js; tutor-context.js | practiceAttempts, courses, enrollments, settings, limits | GET/POST /api/me/practice; GET /api/me/practice/:id; POST .../:id/retry, .../:id/submit | Beginner/intermediate/advanced; structured MCQs scored; written/code feedback advisory; no arbitrary server-side code execution |
| Insights / Skill Universe / roadmap / AI command center — backend evidence with derived frontend presentation | student/Insights.jsx; SkillUniverse.jsx; Roadmap.jsx; AICommandCenter.jsx; src/data/skillEvidence.js | server/insights.js; skill-activity.js; shared/skills.js | enrollments, practiceAttempts, activity, users, courses, tutor, tutorConversations | GET /api/me/insights; PATCH /api/me/learning-goal; GET /api/me/ai-activity | Existing predefined skill taxonomy; assessment evidence differs from watching; not verified professional accreditation |
| YouTube discovery / channel selection — backend-backed external integration, live results unverified | student/Videos.jsx; VideoLearning.jsx; learning/LessonVideoSearch.jsx; admin/CourseVideos.jsx | server/youtube.js; youtube-catalog.js; shared/video-search.js; shared/youtube.js | youtubeUsage, youtubeSearchCache, youtubeVideoMetadata, settings, limits | GET /api/youtube/status, /channels, /search, /videos/:id; admin integration routes above | Official YouTube Data API; real channel IDs, topic/channel/language/duration/sort/pagination, cache/quota/cooldown; curated references are not new live results |
| Course-topic video assignments/recommendations — backend-backed | learning/RecommendedVideos.jsx; YouTubeLesson.jsx; admin/CourseVideos.jsx; Player.jsx | server/course-videos.js; video-recommendations.js; learning.js; courses.js | courseVideoAssignments, lessonVideoRecommendations, courses, cached metadata | GET /api/courses/:courseId/lessons/:lessonId/videos and /recommendations; GET/PUT /api/studio/:courseId/lessons/:lessonId/videos; PUT .../videos/order; DELETE .../videos/:videoId; GET/POST studio lesson /recommendations; GET studio course /video-overview; PUT /discovery-settings | Approved/official videos distinct from optional recommendations; publication queues discovery; API-process background timer |
| Saved/recent videos / notes/resume — backend-backed | student/VideoLearning.jsx; Videos.jsx | server/video-library.js | studentVideos, metadata; courses/enrollments for context | GET /api/videos/course-options; GET /api/videos/library; GET/PUT /api/videos/library/:videoId | User ownership; save/history/resume and video notes; embedded YouTube playback, no stream downloads |
| Ask AI about video — backend-backed | student/VideoLearning.jsx | server/video-tutor.js; ai-providers.js | enrollments, settings, limits, courses/assets for optional authorized context, public metadata; response history supplied by client | POST /api/youtube/videos/:id/tutor | Metadata/selected context does not establish full transcript knowledge; this route does not persist a dedicated video chat history |
| My Additional Learning — backend-backed | student/AdditionalLearning.jsx; Videos.jsx | server/additional-learning.js | studentAdditionalLearning, studentVideos, videoPlaylists, courses/enrollments | GET/POST /api/student/additional-learning; GET/PATCH .../:id; POST .../:id/recommendations | Custom topics, owned notes, links/recommendations; never official curriculum/progress |
| Playlists — retained backend, inactive primary navigation | student/Playlists.jsx and learning/PlaylistControls.jsx remain; AppRoutes redirects /playlists and /playlists/:playlistId to /videos/saved | server/playlists.js, mounted in app.js | videoPlaylists, studentVideos, metadata, studentAdditionalLearning | /api/student/playlists CRUD; video add/remove, reorder, duplicate, share, play, cover routes | Preserve records and ownership checks without reintroducing removed UI |
| Downloads / resource packages — backend-backed | components/courses/CourseDownloads.jsx; services/courseDownloads.js | server/course-downloads.js; download-zip.js; learning.js | courses, enrollments, assets, downloadHistory | GET /api/courses/:courseId/downloads; GET .../downloads/:id; POST /api/courses/:courseId/download-package; GET /api/student/offline-materials | Enrollment and owner checks; 32 MiB package bound; permitted owned/licensed videos only; history “prepared” is not proof a client completed download |
| Offline learning — hybrid browser storage plus authorized server acquisition | student/OfflineLearning.jsx; AppContext.jsx; offline-public/offline-store.js, offline-worker.js, offline-shell.js | course-downloads.js | Browser IndexedDB files; downloadHistory on server | Download routes above; static offline assets | IndexedDB key userId/courseId/id, account guard, PWA shell; browser support/storage availability; no offline embedded YouTube promise |

### 2.4 Payments, reporting, and browser previews
| Feature / status | Frontend evidence | Backend evidence | Collections | Existing API routes | Dependencies and limits |
|---|---|---|---|---|---|
| Stripe student checkout / orders / refunds — backend-backed, external verification not run | payments/CourseCheckout.jsx; student/Orders.jsx; admin/Payments.jsx | server/billing.js; payment-config.js; app.js | orders, enrollments, notifications, audit, courses | POST /api/courses/:courseId/checkout; GET /api/me/orders; POST .../:id/confirm, .../:id/refund-request; GET /api/admin/orders; POST .../:id/refund; POST /api/webhooks/stripe | One-time Stripe payment mode; raw signed webhook before JSON; amount/currency/session/environment verification; not SaaS subscriptions or instructor settlement ledger |
| Demo payments / demo enrollment — backend-backed simulation | payments/DemoPayments.jsx; CourseCheckout.jsx; admin/Reports.jsx | server/demo-payments.js; learning.js; payment-config.js; db.js | demoPayments, enrollments, notifications, users | GET/POST /api/demo-payments; GET /api/demo-payments/course/:courseId; GET /api/admin/demo-payments; PATCH .../:id; POST /api/demo/courses/:courseId/enroll | Local nonproduction demo rules; separate seeded-student simulation endpoint; instant completion, pending reuse and startup approved-record synchronization |
| Reports and financial/learning analytics — backend-backed derivations, not subscription BI | admin/Reports.jsx; LearningProgress.jsx; Payments.jsx; instructor/InstructorOverview.jsx | server/admin.js; courses.js | orders, demoPayments, enrollments, activity, users, courses, practiceAttempts, tutor, settings | GET /api/admin/overview, /learning-progress, /orders; GET /api/studio | Preserve units/date ranges/status filters and labeled monthly demo totals; demo never actual revenue; no MRR/ARR implementation |
| Lesson study notes/discussions — browser-only | student/Player.jsx LessonTools; AppContext.jsx; src/data/workspace.js | No shared API for these local notes/discussions | localStorage workspace.notes/discussions | None for this specific feature | Distinct from server-persisted additional-learning/video notes; posts shared across demo roles on device |
| Instructor assignments/submission/grading — browser-only preview | instructor/Assignments.jsx; student assessment/workspace consumers; src/data/workspace.js | No dedicated shared assignment workflow identified | Browser assignments/submissions | None for these local records | Must not be marketed as secure cross-device assignment management |
| Schedule/events/reminders — browser-only preview | student/Schedule.jsx; Profile.jsx; src/data/workspace.js | No live conferencing/event backend identified | Browser events/assignments/reminders | None for these local events | Calendar/reminders stay on device; no actual LiveKit/Jitsi joining established |
| Messages — browser-only preview | student/Messages.jsx; AppContext.jsx | No shared messaging backend identified | Browser chats | None | Syncs local tabs; does not send to external recipients |
| Teach application / general-policy drafts — browser-only preview | public/Teach.jsx; admin/PlatformSettings.jsx | Existing auth/AI settings are separate backend features | Browser applications/settings | No application approval backend for these drafts | Save application draft is not instructor onboarding/approval/subscription purchase |

## 3. Functionality preservation matrix
“Retain” means preserve behavior and reuse implementation; tenant-owned persistence can still require internal changes.

| Existing Feature | Current Implementation | SaaS Requirement | Refactoring Needed | Breaking Risk | Preservation Strategy |
|---|---|---|---|---|---|
| Accounts/sessions/reset | Global secure user identity | One identity, multiple memberships | Add context after identity, not a new auth system | Critical lockout/escalation | Keep IDs/passwords/session semantics; explicit platform authority |
| Role checks | student/instructor/admin plus ownership | Academy permissions/course assignment | Permission service with bounded legacy mapping | Critical over-grant | Never auto-promote admins; old routes only approved legacy scope |
| Catalog/previews | Published filtering, allowlisted DTOs | Academy catalog plus deliberate marketplace | Scope selection/visibility, retain cards/filters | High disclosure/broken URLs | Keep old IDs/routes and preview redaction; separate public policy |
| Course editor/status | Admin validation, embedded curriculum | Authorized tenant authors | Scoped parent/asset references and capabilities | Critical content/progress loss | Keep sections/lesson IDs/order; use current validation/status checks |
| Enrollment | Unique pair/source/status | Scoped course enrollment, multi-academy identity | Repository predicates/context | Critical lost access/duplicate records | Retain enrollment IDs and sources; do not regenerate enrollments |
| Progress/quiz | Embedded completion/attempt evidence | Same evidence isolated per academy | Scoped writes, unchanged scoring | Critical altered completion | Compare exact IDs/scores/pass/time rules; idempotent completion |
| Certificates | Embedded historical snapshot/code | Scoped issuance, controlled verification | Lookup/public DTO policy | High invalid historical codes | Preserve code/issue snapshot/revoked state; avoid reissue during mapping |
| AI Tutor | Provider adapters, user/course chats | Tenant-aware retrieval and usage | Scope retrieval/history and quota reservation | High data leak/context loss | Keep conversation/message IDs and provider attribution; reuse adapters |
| Practice/skills | Scored quizzes, advisory written feedback | Tenant-aware evidence | Scoped attempts and aggregate inputs | High false mastery | Preserve raw evidence; never reinterpret advisory feedback as passed exam |
| YouTube search | Generic server discovery/cache | Any academy/course, global quota safety | Context associations/private usage | Medium/High wrong channel/leak | Retain real IDs/filter keys/quota errors and transparent fallbacks |
| Official video assignment | Course/lesson approval/order | Tenant-authorized approval | Parent/child scopes and permissions | High mix-up | Keep IDs/status/order and paid lesson gate |
| Saved/additional learning | User-owned personal records | Personal ownership plus optional academy context | Explicit personal-vs-tenant policy | High loss/leak | Preserve topic hashes/IDs, saved/watch times/notes; no progress side effects |
| Dormant playlists | Backend retained, redirects active | Safe legacy retention | Audit dormant APIs only | Medium accidental reactivation/deletion | Keep records/redirects; owner approval for new UI/removal |
| Downloads/offline | Protected assets/ZIP/local IndexedDB | Scoped acquisition/cache | Asset/context scope; versioned local namespace | High lost cache/private file leak | Retain size/type permission limits and existing cached bytes until reviewed |
| Stripe orders/refunds | Verified one-time payments | Same legacy payments plus separate SaaS | Scoped order access and later billing boundary | Critical wrong access/money | Keep signature/raw-body/mode/amount checks, immutable provenance |
| Demo payment | Separate simulation | Same local behavior, isolated reporting | Scoped records/recipients/metrics | Critical fake revenue/access | Retain labels, production exclusion, approved/pending/rejected semantics |
| Dashboards/reports | Derived platform/user metrics | Scoped calculations | Aggregation/repository boundaries | High misleading totals | Compare identical legacy fixture totals/date/currency; no mocked metrics |
| Notifications/audit | User-based/global admin views | Tenant recipient/context isolation | Scope keys and visibility | High cross-academy notices | Preserve existing event identity/read state; no duplicate fan-out |
| Browser workspace | Local previews/preferences | Preserve UX then persist deliberately | Versioned storage adapter, later authorized APIs | High local data loss | No clearing or automatic trusted import; distinguish drafts/evidence |
| UI widgets/markdown/charts | Reusable presentation | Same design system | Usually retain; additive context labels | Low/Medium regressions | Contract-based props, accessible loading/error/empty states |
| Shared public YouTube metadata | Provider-derived public cache | Shared cache allowed if genuinely public | Separate from private associations | Medium key contamination | Keep public complete query key; never cache authorized lesson text globally |

## 4. SaaS impact and compatibility risks
### Users and permissions
Keep users global and globally unique by email. Add membership rather than cloning users or rehashing passwords. A user may be a student in one academy and an instructor in another. Existing global role must not silently imply owner/manager/Super Admin authority. Membership revocation must be rechecked server-side even with an existing valid session. Explicitly define legacy administrator permissions and separately approve trusted platform grants.

### Courses, enrollment, progress, and assessments
A course's academy is a validated ownership decision, not a client-provided field. Preserve ownerId/instructorId semantics until an explicit assignment adapter is reviewed. Do not split embedded sections/lessons merely to match a conceptual SaaS entity list. Enrollment completion arrays, quiz attempts, lastLessonId, certificate eligibility, and activity reference those IDs.

Preserve progress rounding, required-lesson rules, quizzes, and unpublished-course enrolled access. Enrollment migration must not invoke normal purchase/enrollment side effects: current enrollment() can reset demo progress when converted to a non-demo source. A tenant backfill must not accidentally trigger that conversion or alter source. Whether demo-to-real conversion should preserve more progress is a separate product decision, not a silent refactor.

### AI conversations and learning evidence
Default conversation keys currently incorporate user/course. Preserve them; an added tenant mapping must not make historical chats disappear or merge with another course. Apply tenant authorization before retrieval/ranking, PDF reads, regeneration, history, and practice evaluation. Quota expansion must not accidentally disable existing per-user limits or expose provider errors. Watch completion and AI feedback remain distinct from verified knowledge.

### Video assignments and personal learning
Validate tenant and matching course/lesson on all video reads, assignment edits, ordering, retries and background jobs. Channel titles remain display metadata; actual channel IDs are search filters. Shared public metadata can remain global, while private course associations, user history and usage require appropriate scope. Saved independent topics must not become official curriculum. Hash-based additional-learning IDs must not be recomputed just because a tenant field is introduced.

### Payments and historical records
Keep amounts in their original units/currency, original timestamps, provider IDs, livemode/environment, status/refund history, enrollment provenance, and idempotency behavior. Do not rename current orders into subscriptions or reprice historical USD records as PKR. Do not reinterpret demo amounts as real money, MRR, instructor payable, or settlement. Scope checkout, confirm, refund, webhook lookup and reporting consistently; preserve raw-body signature verification order.

### Certificates
Preserve public verification URLs/codes, historical snapshots and revoked state. Agree what academy branding/privacy fields a public verification DTO may reveal before adding them. Tenant reassignment must not regenerate completed certificates or revoke valid old ones.

### Downloads and local data
Current assets are person-owned and stored in MongoDB; adding tenant ownership requires reviewing shared/ambiguous usage, not assuming ownerId uniquely identifies an academy. Offline keys lack tenantId. Version storage gradually and preserve old entries; local browser content is not a server authorization source. Previously downloaded files cannot be promised remotely revocable. Server history status “prepared” does not prove successful device receipt.

### Administration, reporting and notifications
Global aggregates/announcements/admin access are intentional for the existing single-platform system but unsuitable as academy-manager defaults. Tenant reports must scope lookup pipelines and totals. Retain existing demo/real reporting distinctions, monthly bucket rules, read states and event deduplication. Do not send historical notifications again when adding mapping metadata.

## 5. Backward compatibility strategy

### Preservation invariants
- Exact user, course, section, lesson, enrollment, attempt, conversation, message, certificate and payment IDs remain stable.
- Passwords/session cryptography, verification/reset behavior and security headers/origin checks are not weakened.
- Existing URLs including /courses/:courseId, /learn/:courseId/:lessonId, /preview/:courseId/:lessonId and /certificates/:code remain supported.
- Existing clients keep expected API status codes, envelope shapes, pagination behavior, identifier types, dates, monetary units and error metadata, including YouTube code/retryAt.
- No operation creates paid access from frontend payment state; no tenant refactor bypasses current enrollment/preview controls.
- Legacy unpublished/archived handling is preserved according to actual existing endpoint rules, not a blanket new status rule.
- Local drafts, notes, discussions, messages, preferences and offline data are not erased during academy switching.

### Gradual compatibility path
1. Capture current route contracts and representative read-only data diagnostics in a later approved environment. Use synthetic fixtures for sensitive evidence.
2. Design an explicitly named legacy academy mapping. Do not assign live records during security design.
3. Keep global identity; resolve the legacy academy only for approved old-route compatibility. New private tenant routes reject missing/invalid context rather than searching globally.
4. Add context through adapters around existing services; initially compare pure policy decisions/DTOs on synthetic or read-only fixtures. Avoid duplicated side-effecting requests.
5. Scope data access module by module behind disabled academy rollout. Do not enable multi-academy access until every reachable private path passes isolation tests.
6. Introduce additive, optional response fields only after checking clients; version genuinely breaking contracts with an explicit deprecation plan. Keep old routes forwarding through the same authorization/validation service.
7. A later migration requires a tested backup/restore, ID mapping manifest, dry-run report, owner approval and rehearsed rollback. No migration is authorized here.
8. Reconcile before/after record counts, reference IDs, source/status/currency totals, progress evidence, certificates and course access.
9. Roll out gradually with stable compatibility paths and monitoring. Do not implement rollback by removing tenant checks or restoring an old database over unreconciled new writes.

### Compatibility policy to approve
Legacy admin scope; marketplace versus academy publication; multiple-academy memberships; student access after subscription expiry; status-code information disclosure; historical certificate visibility; personal saved-learning scope; offline migration behavior. No implicit policy changes inside a “security refactor.”

## 6. Refactoring recommendations
| Module | Why | Incremental approach | Behavior that must remain |
|---|---|---|---|
| server/db.js and native collection callers | No tenant boundary on raw reads/writes/aggregates | Add mandatory scoped repository interfaces and small global allowlist; convert one service at a time | Existing validation, pagination, IDs, unique/TTL semantics; no generic bypass |
| server/auth.js, app.js, route guards | Global role differs from academy permission | Keep identity; add verified context and capability policy after authentication | Cookies, crypto, reset, throttle, CSRF/origin protections; webhook raw body stays before JSON |
| courses.js, course-models.js | Nested IDs and owner/asset references underpin existing content | Wrap queries/reference validation; retain embedded model and status state machine | Publishing, assigned roster, preview redaction, upload bounds, optimistic edit behavior |
| learning.js | Central access/enrollment/progress side effects | Preserve access service; scope predicates; isolate pure scoring/policy only where helpful | Demo source gate, revoked access, attempt limits, idempotence, completion/certificate rules |
| billing.js, demo-payments.js, payment-config.js | Financial verification and history are high impact | Add scoped lookups around existing fulfillment; separate future subscription service | Server price, currency/mode checks, replay protection, refund revocation, demo labels |
| tutor.js, tutor-context.js, ai-providers.js, practice.js | Context/history/usage can cross boundaries if unscoped | Keep adapters; scope retrieval and history before adding tenant usage | Provider selection, fallback policy, citations, answer-key protection, advisory semantics |
| youtube.js, video-recommendations.js, course-videos.js | Private job/assignment state differs from public cache | Separate scopes/cache keys and verified job context; later durable worker review | Correct channel IDs, quotas, retryAt, real empty states, approval/order |
| video-library.js, additional-learning.js, playlists.js | User-owned and course-linked data overlap | Policy-driven personal/academy associations; retain existing IDs and hidden route behavior | Notes/history/resume, uniqueness, ownership, no official progress effects |
| course-downloads.js, offline-public/* | Owner reference and user-only local keys lack academy context | Scoped asset manifest; versioned storage adapter with tested legacy reads | ZIP/type/size checks, saved files, explicit account guard, YouTube restriction |
| admin.js, insights.js, skill-activity.js | Global aggregations/recipient keys unsuitable for academy | Distinct scoped and platform queries, bounded pipelines/recipient rules | Exact metric definitions, evidence, read state and no duplicate notifications |
| AppContext.jsx, AppRoutes.jsx, WorkspaceLayout.jsx | Role routing and browser storage assume one workspace | Add context boundary/switcher only after backend contract; retain route aliases | Existing routes, deep links, state/drafts, accessible navigation |
| Browser preview pages and src/data/workspace.js | Local drafts are not shared backend truth | Separate later persistence projects with ownership validation | Current preview behavior and labels until complete replacement is approved |

Retain pure formatting, markdown/code display, reusable common controls, chart rendering, query normalization and ZIP helpers unless tests show a concrete need to change them. Do not refactor every file simply because SaaS is being introduced.

## 7. Regression testing strategy

### Execution status for this task
Tests were designed/documented, not executed. Existing suites were inspected:
- server/flows.test.js: database-backed integration coverage, with seeding/startup and dropDatabase cleanup.
- server/tutor-sdk.test.js: provider request/response and safe-error contracts.
- server/video-query.test.js: generic query generation.

Do not run the aggregate npm test command under this documentation-only authorization: the flow suite writes a database and changes process configuration during setup. Builds and server startup also have side effects and were not run. Earlier task results are not new execution evidence for this document.

### Future fixture and execution safety
Use an explicitly approved disposable database/environment with no production credentials. Capture a sanitized legacy fixture plus academy A/B, the same user in multiple academies, separate owners/instructors, inactive memberships, free/paid/unpublished/archived courses, preview/non-preview assets, quiz evidence, revoked certificates, real-provider-shaped orders and separate demos.

Use deterministic clocks for time limits, expiry, monthly buckets and retries. Provider mocks validate contracts and failure handling; separately label approved sandbox/live integration tests. Never claim mocked YouTube responses prove actual embedding or mocked payment events prove merchant readiness. Do not create real charges or send external mail/messages without specific authorization.

### Test cases and expected invariants
| IDs | Area | Regression cases / required assertions |
|---|---|---|
| AUTH-01..06 | Authentication | Register/verify/login/logout/reset; invalid/expired/replayed token; password/session unchanged after tenant mapping; disabled user rejected; origin/content-type checks retained; no admin auto-promotion |
| STUD-01..05 | Student journey | Old deep link and login return path work; My Learning totals stable; existing lesson opens/resumes; previews show only allowed content; custom discovery leaves curriculum/progress/enrollment unchanged |
| INST-01..04 | Instructor | Assigned course/roster still available; unassigned IDs rejected; editor UI cannot bypass backend write permission; browser-only assignments retain honest preview labels until persistence exists |
| ADMIN-01..05 | Admin | Legacy course/user/access/status/report/certificate workflows preserved; no implicit Super Admin; manager cannot read platform data; scope enforced in exports/aggregations; confirmation/validation maintained |
| COURSE-01..06 | Course lifecycle | Create draft, edit/reorder preserving IDs, publish validation, archive/restore rules, unused-draft deletion guards, asset owner/size/type checks; stale edit does not overwrite newer content |
| ENR-01..06 | Enrollment | Free published enrollment idempotent; paid course denies free endpoint; revoked record not silently reopened; valid local demo unlocks once; demo excluded in production; mapping never calls enrollment conversion/reset side effects |
| PROG-01..06 | Progress | Required-lesson percentage/rounding; optional lesson behavior; repeat completion no duplicate activity; attempts/time/pass limits; quiz key never in learner DTO; certificate issued once when current rules satisfied |
| AI-01..07 | Tutor/practice | Historical chat continuity; user/course/tenant owner checks; authorized references/PDF only; explicit GPT/Claude/Groq honored including later feedback; safe errors and fallback labels; regenerate/clear/feedback semantics; written assessment stays advisory |
| YT-01..08 | Discovery/videos | Any course/custom topic; actual channel ID; display name never ID; filters/sort/pagination; empty results and labeled alternatives; cached results match channel/query; quota cooldown/retryAt and no request storm; approved/official videos obey paid access |
| LIB-01..05 | Personal learning | Save/remove/resume/notes persist; another user denied; custom topic ID/history stable; no progress effects; dormant playlist records and redirects preserved without UI reactivation |
| PAY-01..09 | Stripe/demo | Server amount/currency/environment; checkout reuse; valid signature raw bytes; bad signature/mode/amount denied; duplicate/out-of-order callbacks; confirm ownership; refund/access revocation; demo approved/pending/rejected compatibility; actual/demo monthly totals separate |
| CERT-01..04 | Certificates | Old code/URL and historical fields unchanged; revoked certificate rejected as before; tenant mapping does not issue new codes; public DTO respects approved visibility |
| OFF-01..05 | Downloads/offline | Authorized manifest/individual/ZIP; no YouTube file; size cap/invalid kind/foreign asset denied; old IndexedDB entries readable under approved policy; academy/account switch cannot expose another user's private cached material |
| LOCAL-01..04 | Browser previews | Existing notes/drafts/preferences survive upgrade; no cross-academy local key collision; no local role/payment trust; no automatic import as official grades or approved instructor status |
| DATA-01..07 | Compatibility | Exact IDs and embedded references, counts and source/currency totals, attempts/scores/timestamps, certificate snapshots, unique constraints, TTL configuration, idempotent dry-run mapping/rollback manifest |
| ISO-01..08 | Tenant security | Two-tenant CRUD/list/count/export; mixed parent/child IDs; forged selector/host; revoked membership with valid session; aggregates/lookups; background jobs/notifications; asset/download paths; tutor/practice/history/administrative queries |
| UI-01..04 | Frontend | Old route aliases and role redirects; mobile/no overflow; keyboard/focus/error/loading states; multi-academy switching does not retain stale unauthorized results |
| OPS-01..04 | Operations | Startup/port-conflict behavior retained; worker retry/lease recovery later; backup restore in isolation; rollback with post-cutover write reconciliation |

### Database compatibility assertions
Compare before/after snapshots on the approved isolated fixture. Check exact identifiers, parent references, completed arrays and attempt records rather than only aggregate counts. Compare money grouped by currency, provider environment, status and source. Preserve private metadata internally while excluding it from public test reports. Verify missing/ambiguous mappings fail closed; do not fill them opportunistically at request time.

### Release gates
1. Capture a trustworthy pre-refactor test baseline in an approved test environment.
2. Add contract tests before each touched service is refactored.
3. Run module tests and the complete existing regression suite after related changes.
4. Require all Critical/High preservation and tenant-isolation cases to pass before academy rollout.
5. Review changed API/data contracts and synthetic migration diffs; document expected policy changes separately.
6. Run frontend build and actual student/instructor/admin browser journeys when implementation testing is authorized.
7. Report commands, environment class, pass/fail counts, skipped cases and external integration limits. A UI screenshot alone is not completion evidence.

## 8. Highest-risk areas
1. **Critical — native queries and aggregates:** adding tenants without complete predicate/reference coverage can leak data; requiring fields before mapping can hide valid history.
2. **Critical — payment and enrollment coupling:** webhook/mode/price changes or accidentally calling demo-to-real conversion can alter paid access or erase progress.
3. **Critical — authority mapping:** automatically converting existing admins/instructors into platform-level authority is unacceptable.
4. **High — nested curriculum IDs:** replacing lesson IDs breaks completions, quiz evidence, videos, notes, links and certificates.
5. **High — AI/private resources:** context retrieval, conversation history, PDF/assets, jobs and caches must share the same authorization boundary.
6. **High — local preview/offline state:** clearing browser storage loses real user notes/drafts; trusting it imports unverifiable grades/roles. No promise of remote deletion of downloaded files.
7. **High — financial analytics:** demo amounts, actual revenue and future subscription recurring revenue must remain distinct and currency-correct.
8. **High — historical access/public surfaces:** a blanket publication/membership restriction can break enrolled access or old certificate links; unrestricted marketplace/sharing can expose new academy data.
9. **High — rollout/rollback:** a backup alone cannot safely undo new production writes. Existing dirty Git state is not a rollback plan.

## 9. Recommended implementation order
No implementation step is authorized by this document.

1. Owner approves Phase 1 SECURITY DESIGN REVIEW only.
2. Review threat model, trust boundaries, global-versus-tenant collections, endpoint/query matrix and legacy policy; resolve decisions below.
3. Approve the proposed design and specific additive source changes separately.
4. Establish isolated regression fixtures and baseline; preserve existing source/Git changes.
5. Implement verified context and permission abstractions behind disabled academy onboarding.
6. Convert course/asset/learning/enrollment access, then payments, AI/practice, videos/personal learning, analytics/notifications and background paths; retain original validators.
7. Prove complete isolation and backward contracts before introducing memberships/onboarding to users.
8. Prepare a concrete data inventory, mapping, backup/restore rehearsal and migration/rollback plan; obtain separate approval before any live migration.
9. Introduce tenant-aware navigation and storage transitions, then later subscriptions, persisted preview workflows, live classes, branding and financial expansion in their already gated phases.

Suggested review artifacts are sections within this plan or later approved documents, not permission to create additional files during this task. Each implementation change must explain the technical reason, protected behavior, tests, data impact, rollback and remaining uncertainty.

## 10. Items requiring owner approval
| Decision/action | Approval needed before | Default in this plan |
|---|---|---|
| Phase 1 SECURITY DESIGN REVIEW | Beginning that next task | Await explicit approval; no source implementation |
| Actual Phase 1 source changes | Editing application/security modules | Separately authorize reviewed design |
| Legacy academy ownership mapping and ambiguous records | Assigning tenant ownership | Preserve records, do not infer automatically |
| Trusted Super Admin grants and legacy admin scope | Any privilege mapping | No automatic promotion |
| Public academy/marketplace/certificate/sharing policy | Changing visibility/access | Preserve current legacy behavior pending explicit policy |
| Subscription expiry and student continued access | Enforcing new entitlements | Never delete data or silently revoke historical access |
| Demo-to-real progress behavior | Altering existing conversion semantics | Document risk; do not change in this task |
| Local notes/assignments/messages/offline migration | Importing, clearing or replacing browser records | Preserve local data; drafts are not trusted server evidence |
| Production backup, backfill, index migration, rollback | Any database operation | Requires prepared reviewable plan and explicit approval |
| Payment provider/subscription/settlement/currency changes | External financial integration or money movement | Preserve verified one-time checkout; demo remains simulation |
| Playlist UI/reactivation or retained-record deletion | Changing removed navigation or old records | Keep existing redirects/data |
| Packages/environment/hosting/domains/storage limits | Changes outside approved source scope | No changes |

## Final readiness statement
Ready to request approval for Phase 1 SECURITY DESIGN REVIEW: **Yes**, as a review task with the unresolved decisions and evidence limits above.

Ready to implement tenant isolation, migrate records, or launch SaaS academies: **No**. No design approval, isolation test execution, database mapping/restore evidence, or commercial-release verification is established by this documentation-only task.

Only this new preservation plan is an authorized deliverable. Stop and wait for explicit owner approval before implementation changes.
