# EduNex Phase 1 Security Design
Date: 23 November 2026
Status: SECURITY DESIGN PROPOSAL ONLY — no implementation, migration, or security certification.

## 1. Executive summary
The inspected application is a single-platform Express modular monolith with global user identity and student/instructor/admin roles. Existing controls include secure password/session handling, explicit role and instructor ownership checks, enrollment checks, DTO redaction, signed Stripe verification, demo/real separation, upload limits, and server-side provider configuration. Preserve them.

No tenant resolver, academy memberships, tenant-scoped repositories, or tenant-owned schemas currently enforce an academy boundary. Native MongoDB operations in server/db.js bypass Mongoose query middleware. Validating a Course/Enrollment/Review document with validateRecord does not secure its native reads, updates, lookups, or bulk writes.

The recommended design retains global identity and all historical IDs while introducing verified academy context, resource-level capability checks, scoped repositories, explicit public/global exceptions, and separately reviewed legacy mapping. New academy onboarding must remain disabled until all reachable private paths are covered.

**Outcome:** ready for an implementation-review discussion of this design; not ready to execute implementation or migrations. Owner decisions in section 12 and test execution in an approved isolated environment remain gates.

### Evidence and scope
Read the four requested documents before source tracing: [current audit](EDUNEX_CURRENT_SYSTEM_AUDIT.md), [architecture](EDUNEX_SAAS_ARCHITECTURE.md), [roadmap](EDUNEX_IMPLEMENTATION_ROADMAP.md), [preservation plan](EDUNEX_FUNCTIONALITY_PRESERVATION_PLAN.md). Source behavior takes precedence over earlier summaries.

Repository: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.
No application source, schema, database record, environment, dependency, payment integration, or configuration was changed. No application server, migration, test suite, provider call, financial operation, or database inspection was run. Collection names represent source references, not verified production inventory. Existing Git changes are preserved.

### Files inspected
Backend route handlers: server/app.js, auth.js, courses.js, learning.js, admin.js, billing.js, demo-payments.js, youtube.js, course-videos.js, tutor.js, video-tutor.js, video-library.js, playlists.js, additional-learning.js, practice.js, insights.js, skill-activity.js, discovery.js, course-downloads.js.

Supporting paths inspected or traced: server/db.js, course-models.js, payment-config.js, tutor-context.js, ai-providers.js, curriculum-templates.js, video-recommendations.js, youtube-catalog.js; provider adapter references to openai-tutor.cjs; download packaging through download-zip.js; shared/video-search.js, shared/youtube.js, shared/skills.js; startup/maintenance boundaries in dev.js, local.js, seed.js, add-foundation-courses.js, upgrade-curriculum.js. Maintenance excerpts were inspected without execution; they are not HTTP endpoints.

Frontend/storage context: src/routes/AppRoutes.jsx and active route inventory from the preservation plan, src/context/AppContext.jsx, offline-public/offline-store.js; browser-preview pages and their boundaries documented in the preservation plan. Existing test definitions: server/flows.test.js, tutor-sdk.test.js, video-query.test.js. Test behavior is not execution evidence.

## 2. Existing backend route inventory

### Mount and middleware order
Verified from server/app.js:
1. Helmet/CSP and no-store API headers.
2. POST /api/webhooks/stripe with raw JSON bytes and signature validation in billing.webhook; mounted before ordinary identity/origin/JSON processing.
3. Mutation origin, fetch-site, and JSON content-type checks.
4. identity() reads sessions/users for requests with a session cookie.
5. POST /api/studio/assets admin guard and larger JSON parser; this registration continues to the courses router handler, not a second upload endpoint.
6. Normal JSON parser/body initialization; health and signed-in announcements.
7. /api/auth mounts auth; 16 ordinary /api routers plus other mounted modules as inventoried below; /api/admin mounts admin with router-level role('admin').
8. API catch-all 404. Conditional static dist serving and GET /{*path} SPA fallback. Central error handler preserves safe messages and YouTube retry metadata.

additionalLearning has router-level role('student') on its path prefix; all admin.js routes inherit role('admin'). Do not infer public access from a missing inline role() without tracing these guards. Conversely, public-preview helpers authenticate/authorize inside access(req,true).

### Counting convention
The matrix contains **124 unique explicit API method/path pairs**, including four expanded verify/reset loop routes. Source extraction found 126 registrations after loop expansion: one extra is the upload parser-stage registration for the same POST endpoint; one is the non-API SPA fallback. Both are documented separately. Eighteen Router modules are mounted. This is a static source count, not an Express runtime stack interrogation.

Express-generated HEAD handling for GET and automatic OPTIONS behavior are not separately registered application handlers; future tests must verify they inherit equivalent authorization and do not disclose private response headers. The /api 404 handles all unmatched methods/paths and has no business collection operation. Static serving must never become a private upload location.

### Matrix conventions
Every row is an existing route, not a proposed API. Source locations are server/<file>:<registration line>. Controller logic is usually inline; named helpers in the Service column show the traced call chain.

Current authentication abbreviations: P = no sign-in required (conditional behavior stated); U = any signed-in user; S = student; I/A = instructor or admin; A = global admin; SIG = verified Stripe signature/provider state, not a browser session. All ordinary routes inherit the middleware above.

Proposed scope: G = global identity/platform operation; T = verified tenant plus active membership/capability and resource association; E = tenant-scoped student enrollment plus user ownership; PUB = deliberately public published academy/marketplace DTO; PERSONAL = authenticated user-owned independent learning, without academy privilege; YT = shared public YouTube metadata with abuse/quota controls; SYS = trusted backend system context derived from verified records. Mixed routes must branch explicitly, never default to global private access.

DB notation: F=find, O=findOne, C=countDocuments, D=distinct, AG=aggregate including lookup pipelines, I=insertOne, U=updateOne, M=updateMany, FU=findOneAndUpdate, FD=findOneAndDelete, X=deleteOne/deleteMany, B=bulkWrite. “upsert” is explicit. These operations use the native driver unless stated otherwise.

**Ancillary calls apply to every relevant row:** identity adds sessions.O/users.O when a cookie is present; throttle adds limits.FU(upsert); audit adds audit.I or route-specific audit.U(upsert); notify adds notifications.U(upsert); activity adds activity.I/U(upsert). The matrix lists substantive route collections plus these side effects where material. A read-only HTTP GET can still write discovery/cache/quota state.

Required permissions below are proposed names. Regression references point to section 8. Refactoring codes:
- R1 identity/context and scoped repositories; R2 course/asset/reference policy; R3 enrollment/evidence; R4 private AI/context/usage; R5 public/private discovery/cache separation; R6 personal ownership/associations; R7 verified payment system context; R8 scoped reports/recipients/platform split.
All rows require contract preservation and no secrets in responses.

## 3. Route → Service → Collection Security Matrix


### auth — 9 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-001 | GET /api/auth/me | Optional session; current user only | server/auth.js:57 → identity → userView | sessions.O; users.O | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |
| API-002 | POST /api/auth/register | P; always creates student; verification required | server/auth.js:58 → passwordHash → deliver | users.I; tokens.I; limits.FU upsert | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |
| API-003 | POST /api/auth/login | P; verified active user, demo eligibility | server/auth.js:70 → matches → rotate session | users.O; sessions.X/I; limits.FU upsert | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |
| API-004 | POST /api/auth/logout | P; only presented hashed session | server/auth.js:86 → token hash → revoke current session | sessions.X | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |
| API-005 | POST /api/auth/request-verify | P; eligible email, throttled | server/auth.js:92 → deliver(verify/reset) | users.O; tokens.I; limits.FU upsert | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |
| API-006 | POST /api/auth/request-reset | P; eligible email, throttled | server/auth.js:92 → deliver(verify/reset) | users.O; tokens.I; limits.FU upsert | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |
| API-007 | POST /api/auth/verify | P; valid expiring purpose-bound token | server/auth.js:100 → consume token → verify/reset → audit/notify | tokens.FD/X; users.U; sessions.X on reset; audit.I; notifications.U upsert | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |
| API-008 | POST /api/auth/reset | P; valid expiring purpose-bound token | server/auth.js:100 → consume token → verify/reset → audit/notify | tokens.FD/X; users.U; sessions.X on reset; audit.I; notifications.U upsert | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |
| API-009 | PATCH /api/auth/profile | U; _id=req.user._id | server/auth.js:116 → userView/self update | users.FU | global identity | G | identity.self | Identity or token misuse; no membership authority | R1 | AUTH + ISO route parameterization |

### courses — 19 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-010 | POST /api/studio/curriculum-template | A | server/courses.js:142 → curriculumTemplate → discoveryAI/provider | limits.FU upsert; process outline cache; no course save | course/asset owner or public catalog | T | ai.generate | Title-only outline cache can share description-derived content | R1/R2 | COURSE + ISO route parameterization |
| API-011 | GET /api/catalog-stats | P | server/courses.js:146 → public published IDs → stats/showcase | courses.F; enrollments.AG/C; reviews.F | course/asset owner or public catalog | PUB | catalog.public | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-012 | GET /api/catalog | P | server/courses.js:155 → publicMetrics → instructors | courses.AG/D; enrollments/reviews lookup AG; users.F | course/asset owner or public catalog | PUB | catalog.public | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-013 | GET /api/catalog/:courseId | P; optional own active enrollment | server/courses.js:190 → publicMetrics → enrollment/reviews → checkout status | courses.AG; enrollments.O + lookup; reviews.F/O + lookup; users.O | course/asset owner or public catalog | PUB + own E branch | catalog.public | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-014 | GET /api/catalog/:courseId/thumbnail | P | server/courses.js:203 → published course → thumbnail bytes | courses.O; assets.O | course/asset owner or public catalog | PUB verified course/asset tenant | catalog.public | Thumbnail read does not currently recheck ownerId | R1/R2 | COURSE + ISO route parameterization |
| API-015 | PUT /api/catalog/:courseId/reviews | S; published course + own active enrollment | server/courses.js:209 → active enrollment → Review validation | courses.O; enrollments.O; reviews.U upsert | course/asset owner or public catalog | E | reviews.self | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-016 | GET /api/studio | I/A; assigned instructor filter, admin all | server/courses.js:227 → instructorFor → counts/revenue/instructors | courses.F/C; enrollments.AG/F; orders.AG; users.F | course/asset owner or public catalog | T + course assignment | courses.read | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-017 | GET /api/studio/:courseId/roster | I/A; assigned instructor or admin | server/courses.js:254 → instructorFor → roster | courses.O; enrollments.F; users.F | course/asset owner or public catalog | T + course assignment | students.progress.read | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-018 | PATCH /api/studio/:courseId/catalog | A | server/courses.js:267 → published catalog fields → audit | courses.U; audit.I | course/asset owner or public catalog | T | courses.catalog | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-019 | GET /api/studio/instructors | A | server/courses.js:276 → active instructor list | users.F | course/asset owner or public catalog | T membership join; global identity projection | team.read | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-020 | GET /api/studio/:courseId | I/A; assigned instructor or admin | server/courses.js:281 → instructorFor → full course | courses.O | course/asset owner or public catalog | T + course assignment | courses.read | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-021 | POST /api/studio/assets | A | server/courses.js:286 → forCourseId → byte validation → asset insert | courses.O optional; assets.I | course/asset owner or public catalog | T | assets.upload | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-022 | GET /api/studio/:courseId/lessons/:lessonId/recommendations | A | server/courses.js:312 → adminLessonRecommendations → lessonRecommendations | courses.O; lessonVideoRecommendations.FU/U/O upsert; courseVideoAssignments.F; YT caches/usage/limits | course/asset owner or public catalog | T | videos.read | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-023 | POST /api/studio/:courseId/lessons/:lessonId/recommendations | A | server/courses.js:313 → adminLessonRecommendations(refresh) → discovery | courses.O; lessonVideoRecommendations.FU/U/O upsert; courseVideoAssignments.F; YT caches/usage/limits | course/asset owner or public catalog | T | videos.refresh | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-024 | PUT /api/studio/:courseId/lessons/:lessonId/video | A | server/courses.js:319 → lesson/asset checks → Course validation → queue | courses.O/U; assets.O; audit.I; lessonVideoRecommendations.F/U/X upsert | course/asset owner or public catalog | T | courses.edit | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-025 | POST /api/studio | A | server/courses.js:348 → courseData/details → validateRecord → queue | assets.F/O; users.O; courses.I; audit.I; lessonVideoRecommendations.F/U/X upsert | course/asset owner or public catalog | T | courses.create | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-026 | PUT /api/studio/:courseId | A | server/courses.js:356 → courseData/details → optimistic update → queue | courses.O/FU; assets.F/O; users.O; audit.I; lessonVideoRecommendations.F/U/X upsert | course/asset owner or public catalog | T | courses.edit | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-027 | DELETE /api/studio/:courseId | A | server/courses.js:388 → linked-record checks → unused draft delete | enrollments/orders/reviews/demoPayments.O (dynamic db(collection)); courses.X; audit.I | course/asset owner or public catalog | T | courses.delete | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |
| API-028 | POST /api/studio/:courseId/status | A | server/courses.js:417 → setCourseStatus → publish checks → queue | courses.O/FU; audit.I; lessonVideoRecommendations.F/U/X upsert | course/asset owner or public catalog | T | courses.publish or lifecycle capability | Global IDs/joins can cross academy boundary | R1/R2 | COURSE + ISO route parameterization |

### learning — 14 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-029 | POST /api/courses/:courseId/enroll | S; published price=0 | server/learning.js:69 → enrollment → validateRecord/notify | courses.O; enrollments.U/O upsert; notifications.U upsert | student + course | E | enroll.self | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-030 | POST /api/demo/courses/:courseId/enroll | S; seeded demo student + local demo mode | server/learning.js:77 → canSimulateCheckout → enrollment | courses.O; enrollments.U/O upsert; notifications.U upsert | student + course | E + local simulation | demo.self | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-031 | GET /api/courses/:courseId/player | S; access() enrollment | server/learning.js:85 → access → lessonVideoCounts/States | courses.O; enrollments.O; lessonVideoRecommendations.F; courseVideoAssignments.F | student + course | E | learning.read | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-032 | GET /api/courses/:courseId/lessons/:lessonId | P only published preview OR active student enrollment | server/learning.js:93 → access(req,true) → safeLesson | courses.O; enrollments.O if student | student + course | PUB or E | learning.read | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-033 | GET /api/courses/:courseId/lessons/:lessonId/recommendations | P only published preview OR enrollment | server/learning.js:98 → access(req,true) → lessonRecommendations | courses.O; enrollments.O; lessonVideoRecommendations.O/U/FU upsert; courseVideoAssignments.F; YT caches/usage | student + course | PUB or E | learning.read | GET queues/retrieves discovery; publication alone is not tenant authorization | R1/R3 | LEARN + ISO route parameterization |
| API-034 | POST /api/courses/:courseId/lessons/:lessonId/visit | S; access() enrollment | server/learning.js:102 → access → visit | courses.O; enrollments.O/U | student + course | E | progress.self | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-035 | GET /api/courses/:courseId/lessons/:lessonId/file | P only preview OR active enrollment | server/learning.js:107 → access(req,true) → bytes/range | courses.O; enrollments.O; assets.O | student + course | PUB or E asset relation | learning.read | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-036 | POST /api/courses/:courseId/lessons/:lessonId/complete | S; quiz completion rules | server/learning.js:123 → access → complete → certificate/notify | courses.O; enrollments.O/FU/U; activity.U upsert; users.O; notifications.U upsert | student + course | E | progress.self | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-037 | POST /api/courses/:courseId/lessons/:lessonId/attempts | S; attempt/time limits, atomic length predicate | server/learning.js:134 → access → attempt allocation | courses.O; enrollments.O/U | student + course | E | assessments.take | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-038 | POST /api/courses/:courseId/lessons/:lessonId/attempts/:attemptId | S; own attempt nested under lesson/enrollment | server/learning.js:147 → access → grade → complete/activity | courses.O; enrollments.O/FU/U; activity.I/U upsert; users.O; notifications.U upsert | student + course | E | assessments.take | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-039 | GET /api/me/learning | S; own learning | server/learning.js:170 → activeEnrollment → summary/ratings | enrollments.F; activity.F; courses.F; users.F; reviews.AG/F | student + course | E or verified unified-self federation | learning.self | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-040 | GET /api/certificates/:code | P; valid code + active enrollment source + not revoked | server/learning.js:199 → certificate-code lookup | enrollments.O | student + course | PUB certificate DTO only | certificates.verify | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-041 | GET /api/me/notifications | U; own userId | server/learning.js:204 → own notifications | notifications.F | student + course | G account + scoped T notifications | notifications.self | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |
| API-042 | POST /api/me/notifications/read | U; own userId | server/learning.js:205 → own unread notifications | notifications.M | student + course | G account + scoped T notifications | notifications.self | Unscoped parent and child evidence | R1/R3 | LEARN + ISO route parameterization |

### admin — 12 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-043 | GET /api/admin/overview | A; router-level global role | server/admin.js:8 → overview → counts/trends/revenue/AI | users.C; enrollments.C/AG; courses.AG; activity.AG; orders.AG/C; tutor.AG; settings.O; demoPayments.C/AG/F | platform-wide records | T scoped analytics or explicit G platform | analytics.read or explicit platform.analytics | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-044 | GET /api/admin/learning-progress | A | server/admin.js:51 → course check → submitted practice summary | courses.O; practiceAttempts.AG | platform-wide records | T | students.progress.read | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-045 | GET /api/admin/users | A | server/admin.js:63 → bounded user search → userView | users.F | platform-wide records | T membership-derived directory; G only explicit platform | team.read | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-046 | POST /api/admin/users | A; student/instructor only | server/admin.js:70 → passwordHash → insert → audit → deliver | users.I; audit.I; tokens.I | platform-wide records | T invite/member creation; G account rules separated | team.invite | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-047 | GET /api/admin/certificates | A | server/admin.js:82 → certificate snapshots | enrollments.F | platform-wide records | T | certificates.manage | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-048 | POST /api/admin/certificates/:code/revoke | A | server/admin.js:86 → revoke → audit/notify | enrollments.FU; audit.I; notifications.U upsert | platform-wide records | T | certificates.revoke | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-049 | PATCH /api/admin/users/:id | A; cannot modify current admin-role users | server/admin.js:93 → user role/status → session invalidation | users.FU; sessions.X; audit.I | platform-wide records | G platform account action OR separate T membership action | platform.users.manage / team.manage | Tenant manager must never disable global identity or other memberships | R1/R8 | ADMIN + ISO route parameterization |
| API-050 | PATCH /api/admin/access | A | server/admin.js:104 → user/course → enrollment/access → audit | users.O; courses.O; enrollments.U/O upsert; audit.I; notifications.U upsert | platform-wide records | T | enrollments.manage | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-051 | GET /api/admin/configuration | A | server/admin.js:120 → platform settings/configuration flags | settings.O; env presence flags only | platform-wide records | G platform configuration | platform.integrations.read | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-052 | PATCH /api/admin/settings | A | server/admin.js:126 → validate AI limits/rates → audit | settings.U upsert; audit.I | platform-wide records | G platform settings; separate T preferences | platform.ai.manage | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-053 | GET /api/admin/audit | A | server/admin.js:138 → audit feed | audit.F | platform-wide records | G platform or separate scoped T audit view | platform.audit.read / audit.read | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |
| API-054 | POST /api/admin/announcements | A | server/admin.js:139 → platform announcement → audit | announcements.I; audit.I | platform-wide records | G platform or separate T broadcast | platform.announce / announcements.manage | Global user mutation/aggregates expose unrelated academies | R1/R8 | ADMIN + ISO route parameterization |

### billing — 6 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-055 | POST /api/courses/:courseId/checkout | S; own order | server/billing.js:13 → server price → Stripe session create/reuse | courses.O; enrollments.O; orders.O/FU/U upsert; limits.FU upsert | student order + course | E | orders.self | Cross-academy order/fulfillment mismatch | R1/R7 | PAY + ISO route parameterization |
| API-056 | GET /api/me/orders | S; own order | server/billing.js:109 → own order projection | orders.F | student order + course | E | orders.self | Cross-academy order/fulfillment mismatch | R1/R7 | PAY + ISO route parameterization |
| API-057 | POST /api/me/orders/:id/confirm | S; own order | server/billing.js:110 → own order → Stripe retrieve → fulfill | orders.O/FU; enrollments.O/U upsert; notifications.U upsert | student order + course | E | orders.self | Cross-academy order/fulfillment mismatch | R1/R7 | PAY + ISO route parameterization |
| API-058 | POST /api/me/orders/:id/refund-request | S; own order | server/billing.js:125 → refund request → audit | orders.U; audit.I | student order + course | E | orders.self | Cross-academy order/fulfillment mismatch | R1/R7 | PAY + ISO route parameterization |
| API-059 | GET /api/admin/orders | A | server/billing.js:131 → admin orders projection | orders.F | student order + course | T or explicit G finance | payments.read | Cross-academy order/fulfillment mismatch | R1/R7 | PAY + ISO route parameterization |
| API-060 | POST /api/admin/orders/:id/refund | A; eligible paid refund decision | server/billing.js:132 → refund decision → Stripe refund → audit/notify | orders.FU; audit.I; notifications.U upsert | student order + course | T + payment account authority | payments.refund | Cross-academy order/fulfillment mismatch | R1/R7 | PAY + ISO route parameterization |

### demoPayments — 5 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-061 | GET /api/demo-payments | S; own record | server/demo-payments.js:35 → list(user) | demoPayments.F/C | student/course simulation | E | demo.self | Global recipients or demo provenance lost | R1/R7/R8 | PAY + ISO route parameterization |
| API-062 | GET /api/demo-payments/course/:courseId | S; own record | server/demo-payments.js:37 → course payment lookup | demoPayments.O | student/course simulation | E | demo.self | Global recipients or demo provenance lost | R1/R7/R8 | PAY + ISO route parameterization |
| API-063 | POST /api/demo-payments | S; local demo + published paid course + exact price | server/demo-payments.js:43 → server amount/mode → grantDemoAccess → admins notify | courses.O; enrollments.O/U upsert; demoPayments.U/FU/O upsert; users.F; notifications.U upsert | student/course simulation | E + demo policy | demo.self | Global recipients or demo provenance lost | R1/R7/R8 | PAY + ISO route parameterization |
| API-064 | GET /api/admin/demo-payments | A | server/demo-payments.js:80 → list(status) | demoPayments.F/C | student/course simulation | T | payments.read | Global recipients or demo provenance lost | R1/R7/R8 | PAY + ISO route parameterization |
| API-065 | PATCH /api/admin/demo-payments/:id | A; pending-only decision | server/demo-payments.js:86 → review → grantDemoAccess → audit/notify | demoPayments.FU/O/U; courses.O; enrollments.U/O upsert; audit.U upsert; notifications.U upsert | student/course simulation | T; preserve production no-demo-access | demo.review | Global recipients or demo provenance lost | R1/R7/R8 | PAY + ISO route parameterization |

### youtube — 7 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-066 | GET /api/youtube/status | P | server/youtube.js:120 → settings → configured/default flags | settings.O | public provider metadata/platform settings | YT public allowlisted defaults | discovery.public | Public cache/quota vs private associations must remain separate | R5 | YT + ISO route parameterization |
| API-067 | GET /api/admin/youtube-api | A | server/youtube.js:124 → settings + usage window | settings.O; youtubeUsage.F | public provider metadata/platform settings | G provider configuration | platform.youtube.read | Public cache/quota vs private associations must remain separate | R5 | YT + ISO route parameterization |
| API-068 | POST /api/admin/youtube-api/test | A | server/youtube.js:128 → youtubeData fresh connection test | limits.FU upsert; youtubeUsage.U upsert; youtubeSearchCache.U upsert | public provider metadata/platform settings | G provider operation | platform.youtube.test | Public cache/quota vs private associations must remain separate | R5 | YT + ISO route parameterization |
| API-069 | PUT /api/admin/youtube-api | A | server/youtube.js:134 → settings validation → audit | settings.U upsert; audit.I | public provider metadata/platform settings | G provider config; separate T allowed preferences | platform.youtube.manage | Public cache/quota vs private associations must remain separate | R5 | YT + ISO route parameterization |
| API-070 | GET /api/youtube/channels | U | server/youtube.js:186 → findChannels → youtubeData/cached metadata | youtubeSearchCache.O/U upsert; youtubeVideoMetadata.F; youtubeUsage.U upsert; limits.FU upsert | public provider metadata/platform settings | YT authenticated public search | discovery.search | Public cache/quota vs private associations must remain separate | R5 | YT + ISO route parameterization |
| API-071 | GET /api/youtube/videos/:id | P; anonymous gets available:null; signed-in metadata | server/youtube.js:307 → getPublicYouTubeVideo | youtubeSearchCache.O/U upsert; youtubeVideoMetadata.U/X upsert; youtubeUsage.U upsert; limits.FU upsert | public provider metadata/platform settings | YT public DTO | discovery.public | Public cache/quota vs private associations must remain separate | R5 | YT + ISO route parameterization |
| API-072 | GET /api/youtube/search | P catalog fallback; U catalog=1/live=1; optional signed-in provider search | server/youtube.js:321 → catalog OR channel resolution/discover/cached fallback | settings.O; youtubeSearchCache.O/U upsert; youtubeVideoMetadata.F/U/B upsert; youtubeUsage.U upsert; limits.FU upsert | public provider metadata/platform settings | YT public search; private context text never globally cached | discovery.public / discovery.search | Public cache/quota vs private associations must remain separate | R5 | YT + ISO route parameterization |

### courseVideos — 7 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-073 | GET /api/courses/:courseId/lessons/:lessonId/videos | P published preview OR enrollment | server/course-videos.js:34 → access(req,true) → assigned/classify | courses.O; enrollments.O; courseVideoAssignments.F | course/lesson assignments | PUB or E | learning.read | Native bulk filters only IDs; no academy check | R1/R2/R5 | VIDEO + ISO route parameterization |
| API-074 | GET /api/studio/:courseId/video-overview | A | server/course-videos.js:40 → course → assignment group/count | courses.O; courseVideoAssignments.F | course/lesson assignments | T | videos.read | Native bulk filters only IDs; no academy check | R1/R2/R5 | VIDEO + ISO route parameterization |
| API-075 | PUT /api/studio/:courseId/discovery-settings | A | server/course-videos.js:58 → findChannels → optimistic course update → queue | courses.O/FU; lessonVideoRecommendations.F/U/X upsert; audit.I; YT caches/usage | course/lesson assignments | T | videos.manage | Native bulk filters only IDs; no academy check | R1/R2/R5 | VIDEO + ISO route parameterization |
| API-076 | GET /api/studio/:courseId/lessons/:lessonId/videos | A | server/course-videos.js:74 → studioLesson → assigned/classify | courses.O; courseVideoAssignments.F | course/lesson assignments | T | videos.read | Native bulk filters only IDs; no academy check | R1/R2/R5 | VIDEO + ISO route parameterization |
| API-077 | PUT /api/studio/:courseId/lessons/:lessonId/videos | A; global admin | server/course-videos.js:79 → studioLesson → metadata → batch approval/replacement | courses.O; lessonVideoRecommendations.O; courseVideoAssignments.F/B upsert/delete; audit.I; YT caches/usage | course/lesson assignments | T | videos.manage | Native bulk filters only IDs; no academy check | R1/R2/R5 | VIDEO + ISO route parameterization |
| API-078 | PUT /api/studio/:courseId/lessons/:lessonId/videos/order | A; global admin | server/course-videos.js:113 → studioLesson → validate full order → bulk updates | courses.O; courseVideoAssignments.F/B; audit.I | course/lesson assignments | T | videos.manage | Native bulk filters only IDs; no academy check | R1/R2/R5 | VIDEO + ISO route parameterization |
| API-079 | DELETE /api/studio/:courseId/lessons/:lessonId/videos/:videoId | A; global admin | server/course-videos.js:123 → studioLesson → delete assignment | courses.O; courseVideoAssignments.X/F; audit.I | course/lesson assignments | T | videos.manage | Native bulk filters only IDs; no academy check | R1/R2/R5 | VIDEO + ISO route parameterization |

### tutor — 7 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-080 | GET /api/courses/:courseId/tutor/conversations | S; access + user/course conversation | server/tutor.js:103 → access → conversations/provider flags | courses.O; enrollments.O; tutorConversations.F; settings.O | private student/course chat | E | tutor.self | Cross-academy context/history or usage leakage | R1/R4 | AI + ISO route parameterization |
| API-081 | POST /api/courses/:courseId/tutor/conversations | S; access + user/course conversation | server/tutor.js:111 → access → conversation limit/create | courses.O; enrollments.O; tutorConversations.C/I | private student/course chat | E | tutor.self | Cross-academy context/history or usage leakage | R1/R4 | AI + ISO route parameterization |
| API-082 | DELETE /api/courses/:courseId/tutor/conversations/:conversationId/messages | S; own conversation | server/tutor.js:121 → access → resolveConversation → clear cutoff/anonymize | courses.O; enrollments.O; tutorConversations.O/U upsert; tutor.M pipeline | private student/course chat | E; retained usage policy required | tutor.self | Clear uses $replaceWith retaining only _id/provider/tokens; cannot infer tenant later | R1/R4 | AI + ISO route parameterization |
| API-083 | GET /api/courses/:courseId/tutor | S; access + user/course conversation | server/tutor.js:140 → access → resolveConversation → cursor/history | courses.O; enrollments.O; tutorConversations.O; tutor.O/F | private student/course chat | E | tutor.self | Cross-academy context/history or usage leakage | R1/R4 | AI + ISO route parameterization |
| API-084 | POST /api/courses/:courseId/tutor | S; access + user/course conversation | server/tutor.js:152 → access → resolveConversation/ask → ensureCurrent | courses.O; enrollments.O; settings.O; tutorConversations.O/U; tutor.F/I/X; assets.F; limits.FU upsert; optional recommendations/YT | private student/course chat | E | tutor.self | Cross-academy context/history or usage leakage | R1/R4 | AI + ISO route parameterization |
| API-085 | POST /api/courses/:courseId/tutor/:messageId/regenerate | S; access + user/course conversation | server/tutor.js:169 → access → previous/ask → atomic regenerate | courses.O; enrollments.O; settings.O; tutorConversations.O; tutor.O/F/FU; assets.F; limits.FU upsert; optional recommendations/YT | private student/course chat | E | tutor.self | Cross-academy context/history or usage leakage | R1/R4 | AI + ISO route parameterization |
| API-086 | PATCH /api/courses/:courseId/tutor/:messageId | S; access + user/course conversation | server/tutor.js:186 → access → resolveConversation → feedback | courses.O; enrollments.O; tutorConversations.O; tutor.U | private student/course chat | E | tutor.self | Cross-academy context/history or usage leakage | R1/R4 | AI + ISO route parameterization |

### videoTutor — 1 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-087 | POST /api/youtube/videos/:id/tutor | S; optional access() context | server/video-tutor.js:11 → exam guard → optional access/courseMaterials → provider | enrollments.O; settings.O; courses.O/assets.F optional; limits.FU upsert; YT caches/usage; no video-chat persistence | public metadata; authorized course input | PERSONAL or E | ai.personal or tutor.self | Context selector and exam guard span academies | R4/R5 | AI + ISO route parameterization |

### videoLibrary — 4 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-088 | GET /api/videos/course-options | S | server/video-library.js:11 → activeEnrollment → published/enrolled options | enrollments.F; courses.F | personal library with optional course | PUB + E catalog options | learning.self | Composite key cannot establish course tenant ownership | R6/R5 | PERSONAL + ISO route parameterization |
| API-089 | GET /api/videos/library | S; user or composite ID | server/video-library.js:21 → owned saved/recent → videoSnapshots | studentVideos.F; youtubeVideoMetadata.F/B upsert; YT caches/usage | personal library with optional course | PERSONAL; verified T association | library.self | Composite key cannot establish course tenant ownership | R6/R5 | PERSONAL + ISO route parameterization |
| API-090 | GET /api/videos/library/:videoId | S; user or composite ID | server/video-library.js:37 → composite user/video → snapshot | studentVideos.O; youtubeVideoMetadata.F/B upsert; YT caches/usage | personal library with optional course | PERSONAL; verified T association | library.self | Composite key cannot establish course tenant ownership | R6/R5 | PERSONAL + ISO route parameterization |
| API-091 | PUT /api/videos/library/:videoId | S; user or composite ID | server/video-library.js:45 → learning/enrollment checks → metadata → save | studentAdditionalLearning.O; enrollments.O; studentVideos.O/FU upsert; YT caches/usage | personal library with optional course | PERSONAL; verified T association | library.self | Composite key cannot establish course tenant ownership | R6/R5 | PERSONAL + ISO route parameterization |

### playlistRoutes — 12 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-092 | GET /api/student/playlists | S; user-owned | server/playlists.js:64 → owned list → shaped/videoSnapshots | videoPlaylists.F; YT caches/metadata/usage | personal playlist; optional course/topic | PERSONAL; verified T association | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-093 | POST /api/student/playlists | S; user-owned | server/playlists.js:78 → fields/course/learning checks → create | enrollments.O; studentAdditionalLearning.O; videoPlaylists.C/I | personal playlist; optional course/topic | PERSONAL; verified T association | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-094 | GET /api/student/playlists/:id | U; own OR public to any signed-in user | server/playlists.js:83 → read(owner OR privacy:public) → shaped | videoPlaylists.O; YT caches/metadata/usage | personal playlist; optional course/topic | PERSONAL explicitly shared policy; no tenant-private fields | playlists.readShared | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-095 | GET /api/student/playlists/:id/cover | U; own OR public | server/playlists.js:84 → read(owner OR public) → cover bytes | videoPlaylists.O | personal playlist; optional course/topic | PERSONAL explicit sharing; private no-store | playlists.readShared | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-096 | PUT /api/student/playlists/:id | S; user-owned | server/playlists.js:110 → editable → fields OR membership helper | videoPlaylists.O/U; enrollments.O; studentAdditionalLearning.O; studentVideos.O/U upsert; optional YT caches | personal playlist; optional course/topic | PERSONAL; verified T association | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-097 | POST /api/student/playlists/:id/videos | S; user-owned | server/playlists.js:118 → membership(add) | videoPlaylists.O/U; studentAdditionalLearning.O; studentVideos.O/U upsert; YT caches/metadata/usage | personal playlist; optional course/topic | PERSONAL; verified T association | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-098 | DELETE /api/student/playlists/:id/videos/:videoId | S; user-owned | server/playlists.js:119 → membership(remove) | videoPlaylists.O/U; studentAdditionalLearning.O optional | personal playlist; optional course/topic | PERSONAL; verified T association | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-099 | PUT /api/student/playlists/:id/reorder | S; user-owned | server/playlists.js:120 → editable → full order/revision check | videoPlaylists.O/U | personal playlist; optional course/topic | PERSONAL; verified T association | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-100 | POST /api/student/playlists/:id/duplicate | S; user-owned | server/playlists.js:129 → editable → create private copy | videoPlaylists.O/C/I | personal playlist; optional course/topic | PERSONAL; verified T association | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-101 | GET /api/student/playlists/:id/share | S; owner AND privacy:public | server/playlists.js:135 → owned public share path | videoPlaylists.O | personal playlist; optional course/topic | PERSONAL approved sharing policy | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-102 | POST /api/student/playlists/:id/play | U; owner OR public; only owner timestamps change | server/playlists.js:140 → read(shared) → owner-only play timestamp | videoPlaylists.O/U only owner | personal playlist; optional course/topic | PERSONAL approved sharing policy | playlists.readShared | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |
| API-103 | DELETE /api/student/playlists/:id | S; user-owned | server/playlists.js:148 → editable → delete playlist only | videoPlaylists.O/X | personal playlist; optional course/topic | PERSONAL; verified T association | playlists.self | Dormant API still active; public sharing policy unresolved | R6/R5 | PERSONAL + ISO route parameterization |

### additionalLearning — 5 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-104 | GET /api/student/additional-learning | S; prefix guard + owned() | server/additional-learning.js:20 → owned list/page | studentAdditionalLearning.F/C | personal topic/notes; optional course | PERSONAL; verified T association | additional.self | Course associations and AI usage need verified context | R6/R4 | PERSONAL + ISO route parameterization |
| API-105 | POST /api/student/additional-learning | S; prefix guard + owned() | server/additional-learning.js:30 → optional published/enrolled course → topic hash/upsert | enrollments.O; courses.O; studentAdditionalLearning.FU upsert | personal topic/notes; optional course | PERSONAL; verified T association | additional.self | Course associations and AI usage need verified context | R6/R4 | PERSONAL + ISO route parameterization |
| API-106 | GET /api/student/additional-learning/:id | S; prefix guard + owned() | server/additional-learning.js:53 → owned topic → linked personal videos/playlists | studentAdditionalLearning.O; studentVideos.F; videoPlaylists.F; YT snapshots/cache/usage | personal topic/notes; optional course | PERSONAL; verified T association | additional.self | Course associations and AI usage need verified context | R6/R4 | PERSONAL + ISO route parameterization |
| API-107 | PATCH /api/student/additional-learning/:id | S; prefix guard + owned() | server/additional-learning.js:62 → owned → note update | studentAdditionalLearning.O/U | personal topic/notes; optional course | PERSONAL; verified T association | additional.self | Course associations and AI usage need verified context | R6/R4 | PERSONAL + ISO route parameterization |
| API-108 | POST /api/student/additional-learning/:id/recommendations | S; prefix guard + owned() | server/additional-learning.js:69 → owned → exam guard → provider → suggestions | studentAdditionalLearning.O/U; enrollments.O; settings.O; limits.FU upsert | personal topic/notes; optional course | PERSONAL; verified T association | additional.self | Course associations and AI usage need verified context | R6/R4 | PERSONAL + ISO route parameterization |

### practice — 5 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-109 | GET /api/me/practice | S; owned/studyScope/access | server/practice.js:73 → activeEnrollment distinct → owned attempts/providers | enrollments.D; practiceAttempts.F; settings.O | student/course practice evidence | E | practice.self | Private attempt and copied context lack tenant scope | R3/R4 | AI + ISO route parameterization |
| API-110 | GET /api/me/practice/:id | S; owned/studyScope/access | server/practice.js:81 → owned → studyScope/access → safe view | practiceAttempts.O; courses.O; enrollments.O | student/course practice evidence | E | practice.self | Private attempt and copied context lack tenant scope | R3/R4 | AI + ISO route parameterization |
| API-111 | POST /api/me/practice | S; owned/studyScope/access | server/practice.js:86 → studyScope → courseMaterials/provider → newAttempt | courses.O; enrollments.O; settings.O; assets.F; practiceAttempts.I; limits.FU upsert | student/course practice evidence | E | practice.self | Private attempt and copied context lack tenant scope | R3/R4 | AI + ISO route parameterization |
| API-112 | POST /api/me/practice/:id/retry | S; owned/studyScope/access | server/practice.js:108 → owned/studyScope → copy series retry | practiceAttempts.O/I; courses.O; enrollments.O; limits.FU upsert | student/course practice evidence | E | practice.self | Private attempt and copied context lack tenant scope | R3/R4 | AI + ISO route parameterization |
| API-113 | POST /api/me/practice/:id/submit | S; owned/studyScope/access | server/practice.js:116 → owned → grading lease/score → save/release | practiceAttempts.O/U/FU; courses.O; enrollments.O; settings.O; limits.FU upsert | student/course practice evidence | E | practice.self | Private attempt and copied context lack tenant scope | R3/R4 | AI + ISO route parameterization |

### insights — 2 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-114 | GET /api/me/insights | S; active enrollment/user | server/insights.js:64 → activeEnrollment → topic evidence/streak/week | enrollments.F; courses.F; activity.AG; users.O; practiceAttempts.C/F | student learning evidence | E or explicit unified-self federation | insights.self | Cross-course aggregation can mix academy scopes | R3/R8 | REPORT + ISO route parameterization |
| API-115 | PATCH /api/me/learning-goal | S; own user | server/insights.js:92 → goal validation → self update | users.U; limits.FU upsert | student learning evidence | G personal goal unless explicit tenant goal introduced | profile.self | Cross-course aggregation can mix academy scopes | R3/R8 | REPORT + ISO route parameterization |

### skillActivity — 1 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-116 | GET /api/me/ai-activity | S; enrolledCourseIds/user | server/skill-activity.js:10 → enrolledCourseIds → tutor grouping → course/chat names | enrollments.D; tutor.AG; courses.F; tutorConversations.F | student AI activity | E or explicit unified-self federation | tutor.self | Conversation joins lack academy context | R4/R8 | REPORT + ISO route parameterization |

### discovery — 1 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-117 | GET /api/discovery | P; published OR own enrollment | server/discovery.js:8 → enrolledCourseIds → published/owned search → popular topics | enrollments.D; courses.F; practiceAttempts.F; activity.AG; limits.FU upsert; static video catalog | public catalog + own learning results | PUB + individually authorized self branch | discovery.public / learning.read | One mixed OR filter risks exposing private results globally | R2/R5/R8 | PUBLIC + ISO route parameterization |

### courseDownloads — 4 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-118 | GET /api/courses/:courseId/downloads | S; access() then owner assets | server/course-downloads.js:57 → access → manifest | courses.O; enrollments.O; assets.AG | student/course resource | E | downloads.self | Asset owner is not tenant; byte delivery must remain protected | R2/R3 | FILE + ISO route parameterization |
| API-119 | GET /api/courses/:courseId/downloads/:id | S; access() then owner assets | server/course-downloads.js:62 → manifest/read → prepared history → bytes | courses.O; enrollments.O; assets.AG/O; downloadHistory.I | student/course resource | E | downloads.self | Asset owner is not tenant; byte delivery must remain protected | R2/R3 | FILE + ISO route parameterization |
| API-120 | POST /api/courses/:courseId/download-package | S; access() then owner assets | server/course-downloads.js:71 → manifest/read → makeZip → prepared history | courses.O; enrollments.O; assets.AG/O; downloadHistory.I | student/course resource | E | downloads.self | Asset owner is not tenant; byte delivery must remain protected | R2/R3 | FILE + ISO route parameterization |
| API-121 | GET /api/student/offline-materials | S; own userId | server/course-downloads.js:85 → own bounded download history | downloadHistory.F | student/course resource | PERSONAL history; verified T resource association | downloads.self | Asset owner is not tenant; byte delivery must remain protected | R2/R3 | FILE + ISO route parameterization |

### app — 3 endpoints

| ID | Method and existing endpoint | Current authentication / authorization | Handler → service/module | Native collections / operations | Data ownership | Proposed scope | Required future permission | Cross-tenant risk | Required refactoring | Regression |
|---|---|---|---|---|---|---|---|---|---|---|
| API-122 | POST /api/webhooks/stripe | SIG; raw body, environment/order/session/amount checks | server/app.js:47 → billing.webhook → Stripe verify/retrieve → fulfill/refund | orders.O/FU/U; enrollments.O/U upsert; audit.U upsert; notifications.U upsert | operational/public | SYS from verified provider + stored order; never caller tenant | system.payment.event | Metadata orderId must resolve to verified account/environment/tenant | R7 | PAY + ISO route parameterization |
| API-123 | GET /api/health | P; no user data returned | server/app.js:64 → health probe | users.O projection _id | operational/public | G operational exception | system.health | Explicit exception must not become general bypass | R1 | AUTH + ISO route parameterization |
| API-124 | GET /api/announcements | U | server/app.js:68 → signed-in global announcements | announcements.F | operational/public | G platform broadcasts + separately filtered T branch | announcements.read | Explicit exception must not become general bypass | R1 | AUTH + ISO route parameterization |


### 3.1 Non-route and infrastructure paths that must not be omitted
| Path | Current trace and operations | Proposed boundary / preservation |
|---|---|---|
| app.js identity middleware | sessions.O → users.O, including ordinary public endpoints with cookie | Global identity only; do not infer academy permission |
| app.js POST upload parser stage | role('admin'), 11 MB JSON parser then courses upload handler | One endpoint already counted; preserve validation and parser order |
| app.js API catch-all/static/SPA | API 404; static dist files; GET /{*path}; no business collection handler | Public app shell only; never place private asset bytes under static serving |
| Express HEAD/OPTIONS | Framework behavior from existing methods, not extra business handlers | Confirm no protected content/metadata is exposed; no permissive cross-origin policy introduced |
| start/connect | createIndex across db.js collections; syncApprovedDemoPayments | Trusted maintenance context; not ordinary HTTP and not run in this review |
| primePublishedVideoDiscovery/runVideoDiscoveryBatch | courses.F; lessonVideoRecommendations.F/O/U/FU/X upsert; courseVideoAssignments.F; YT caches/usage/limits | System job stores verified tenant and scope version; revalidate tenant/course before provider call and result write |
| queueCourseVideos/queueLesson | Native upsert/version/lease keys from course/lesson; delete obsolete recommendations | Include tenant in all filters/lease claims; preserve old _id/version and avoid deleting another tenant's job |
| discoverLessonJob/requestLessonDiscovery | course reload; leased job; external YouTube; conditional update/delete | Trusted system or authorized student context; tenant suspension/revocation and stale-result guard |
| tutor-context.courseMaterials | assets.F with owner/type/binary-size checks, at most one bounded PDF | Verify tenant + course/lesson asset association before ranking/reading bytes |
| curriculumTemplate/discoveryAI | Process Map keyed only by normalized title; AI call uses description; no per-tenant generation accounting | Shared static templates may stay global; description-derived generated cache must key tenant + full input/policy/provider versions; preserve draft-only outcome |
| db.throttle/audit/notify/activity | limits.FU upsert; audit.I; notifications.U upsert keyed user/event; activity.I/U | Separate global account/provider quotas from scoped usage; add verified scope to new events; do not reissue historical notifications |
| seed/foundation import/curriculum upgrade/local launcher | Native identity/course writes/index initialization; local launcher can manage Mongo process | No automatic runtime SaaS migration. Scripts require explicit environment, scope and migration approval; existing scripts must not become tenant backdoors |

### 3.2 Native-operation guard design
All matrix data calls flow through native collections, including collection() and records()/attempts()/library() aliases. Dynamic db(collection) during draft deletion resolves to enrollments, orders, reviews and demoPayments; no untraced dynamic collection name was found in mounted handlers.

| Operation | Required future invariant | Existing examples |
|---|---|---|
| find/findOne/distinct/countDocuments | Trusted scope in predicate before returning any data, counts, facets, or distinct values | Catalog languages/categories; studio totals; practice enrolledCourseIds; user search |
| update/findOneAndUpdate/updateMany | Scope in atomic write predicate as well as prior read; version/lease/status guards retained | Lesson complete, quiz positional update, refunds, feedback, notification read |
| insert/upsert | Server supplies immutable tenantId; scope in match and insertion values; compound unique checks; reject mismatched existing _id rather than rebinding | Enrollment upsert, course video composite IDs, caches, AI chats |
| delete/findOneAndDelete/deleteMany | Scope in deletion predicate; token consumption is explicitly global/self; preserve linked-record guards | Draft deletion, recommendation cleanup, playlist deletion, logout/reset |
| bulkWrite | Validate every sub-operation and parent-child relation; enforce same scope on update/delete/upsert filters | Video approval/replacement/reorder, public metadata cache |
| aggregate/$lookup/$facet | Initial tenant match and each foreign tenant-owned branch; filters cannot be cancelled by client OR; scope before count/group/sample | publicMetrics enrollments/reviews lookups; admin trends; insight activity; discovery popularity |
| update pipeline/$replaceWith | Preserve required ownership/tenant invariants or move anonymous summary into explicitly global aggregate data | Tutor clear currently removes all identifiers except _id/provider/tokens |
| raw connection / maintenance | Restricted trusted module boundary, explicit audited system authorization | connect/indexes, scripts; no client-supplied collection/pipeline or generic skipTenant flag |

Where users is global, tenant directory access must derive permitted user IDs from current memberships or authorized enrollment/course relationships and return minimal DTOs. It must not become a global email directory or allow academy operators to change global account status/password.

No user-supplied Mongo filter, pipeline, $where, $out, $merge, lookup collection, or update operator should be accepted. Allowlisted repository methods build predicates themselves. A tenant prefix in an ID or storage key is supplementary; it is not authorization.

### 3.3 Shared service dependencies and collection closure
YT helper references in the matrix mean youtubeData/loadYouTubeData → settings.O where needed, youtubeSearchCache.O/U(upsert), youtubeUsage.U(upsert), limits.FU(upsert), and videoSnapshots/getPublicYouTubeVideo → youtubeVideoMetadata.F/B/U(upsert)/X. These contain provider-derived public metadata; private course content and personal notes must not enter this shared cache.

AI generation references mean ai-providers/openai-tutor adapter calls with authorized material → limits.FU(upsert); settings.O; tutor-context assets.F as indicated; optional lesson recommendations use the discovery closure above. External providers are not database collections. Video Tutor uses bounded client-supplied history and does not persist a dedicated video conversation.

enrollment() performs validateRecord then native enrollments.U(upsert)/O, notification upsert, and a source=demo conversion update that resets progress/attempts/certificates when called with a non-demo source. Tenant mapping must not call enrollment() as a migration helper.

All 27 source-referenced existing collections are classified in section 4.8. No mounted API endpoint or runtime helper collection remains unresolved in static tracing. Live records, orphan references, deployed indexes, provider response behavior and actual host configuration remain unverified.

## 4. Proposed tenant database schemas
Everything in this section is a proposal. No schema, collection, index, field, or record was created. Use the existing string ID convention where practical; never remap existing identifiers. Server validation is mandatory even if later schema middleware is used. References need service-level consistency checks because MongoDB references are not relational foreign keys.

Common fields for tenant-owned entities: string _id, verified tenantId, createdAt, updatedAt where mutable, revision for optimistic concurrency, createdBy/updatedBy where appropriate, and schemaVersion. New IDs are server-generated. Strict DTO allowlists prohibit client assignment of tenantId, platform role, financial status, owner transfer, or provider verification fields.

### 4.1 Tenants / Academies (proposed tenants)
**Fields:** _id; normalized slug; displayName; status (pending/active/suspended/closed); ownerUserId; safe branding tokens/asset references; approved public visibility policy; membershipPolicyVersion; billingCustomerRef (opaque, no credential); createdBy; revision; suspension metadata and reason category. Custom domain ownership/provisioning is a later separate design, not arbitrary host trust.

**Indexes/uniqueness:** unique normalized slug; (status, createdAt, _id); (ownerUserId, status). Domain uniqueness must later apply to verified normalized domains with takeover protection. Global _id remains unique.

**Relationships/ownership:** ownerUserId references a global user who must have one active owner membership. Owner transfer requires compare-and-set/transactional consistency and explicit capability; only trusted platform authority can suspend an academy. A tenant has memberships, subscriptions and owned resources.

**Retention:** suspension/expiry is not deletion. Retain educational and financial history; closure/export/erasure retention needs approved policy and legal review. No default TTL on academy records.

### 4.2 Tenant Memberships (proposed tenantMemberships)
**Fields:** _id; tenantId; userId; role enum owner/manager/instructor/teaching_assistant/student; status invited/active/suspended/left; invitedBy; joinedAt; permissionPolicyVersion; explicit bounded grant references if needed; revision; revokedAt/revokedBy. Course assignment is a separate bounded association or existing instructor assignment, not unrestricted ownerId substitution.

**Indexes/uniqueness:** unique (tenantId,userId), retaining a membership record across lifecycle transitions; (userId,status,tenantId) for academy selection; (tenantId,status,role,_id) for directory. If policy is one owner per academy, partial unique tenantId for active role=owner; verify database support and existing data before implementation. The owner pointer/membership cross-document invariant still requires transaction or a fail-closed transfer workflow.

**Relationships/ownership:** global user identity; membership cannot create platformRole. Owner/manager can act only within delegated permission ceiling; managers cannot grant owner or permissions exceeding theirs. Last owner cannot leave without approved transfer. Assignment references must resolve inside tenant.

**Retention:** retain role/status history through audit; avoid deleting membership evidence merely because a student leaves. Only minimal user fields in tenant directory DTOs. No TTL on active/historical membership records until policy approval.

### 4.3 Tenant Invitations (proposed tenantInvitations)
**Fields:** _id; tenantId; normalized targetEmail (restricted field); tokenHash only; intendedRole; bounded courseAssignments; inviterUserId; status pending/accepted/revoked/expired; expiresAt; acceptedBy/acceptedAt; revokedBy/revokedAt; purgeAt; revision; invitation policy version.

**Indexes/uniqueness:** unique tokenHash; unique partial (tenantId,targetEmail,status=pending), requiring expired pending invitations to transition/revoke before replacement; (tenantId,status,createdAt); optional TTL purgeAt after approved audit retention, not expiresAt when acceptance evidence must remain. Email normalization matches existing identity rules.

**Relationships/ownership:** inviter must still be permitted at redemption; tenant active; verified signed-in recipient email must match; atomic pending + unexpired claim; one-use token; membership upsert unique pair; do not elevate an existing member implicitly. Public acceptance validates token, then constructs verified target context; no general unauthenticated tenant lookup. Owner transfer must not use ordinary instructor invitations.

**Retention:** short validity and later purge interval are configurable proposals requiring owner approval. Never store raw token, log invite URL, or reveal whether an unrelated user exists. Audit accepted/revoked events without full secret.

### 4.4 SaaS Plans (proposed saasPlans)
**Fields:** _id; immutable planKey+version; displayName; status draft/published/retired; feature flags; typed entitlement map (courses/students/team/storage/AI/live limits); price integer minor units; currency; billingInterval; providerPriceRefs per environment/account; trial/grace policy; effectiveAt; supersedesPlanId; createdBy; revision while draft. Unlimited is explicit, not confused with zero.

**Indexes/uniqueness:** unique (planKey,version); (status,effectiveAt,_id); unique partial provider/environment/account/price association where populated. Published versions immutable; price change creates a version. Provider identifiers are references, never API credentials.

**Relationships/ownership:** global platform configuration, no tenantId. Only platform plan capability can publish/retire. Tenant subscription pins a verified version and reviewed overrides; tenant owner cannot edit plan limits.

**Retention:** retain referenced versions indefinitely for contract/financial traceability. Retirement prevents new purchases, does not rewrite existing subscriptions. Public catalog DTO omits provider/internal configuration.

### 4.5 Tenant Subscriptions (proposed tenantSubscriptions)
**Fields:** _id; tenantId; planId/version; entitlement snapshot/hash; state trial/pending/active/past_due/cancelled/expired/suspended; effective/trial/period/grace dates; cancelAtPeriodEnd; provider/environment/account/customer/subscription references; verifiedAt; providerStateVersion/lastEventTime; renewal policy; revision; predecessorId; source trial/provider/admin_grant with grant reason/audit. No frontend-derived paid=true.

**Indexes/uniqueness:** (tenantId,createdAt,_id); partial unique tenantId for isCurrent=true; unique partial (provider,environment,providerAccountId,providerSubscriptionId) when present; (state,periodEnd); (tenantId,state). isCurrent is not computed from the client's active flag; updates must prevent two current subscriptions. Pending upgrade objects should not accidentally displace a still-valid subscription.

**Relationships/ownership:** tenant and immutable plan version; owner may request checkout/change/cancel, server verified events decide state. Course orders/enrollments remain separate. Subscription expiry cannot delete historical learning data. Read-only/continued student access is a product decision pending approval.

**Retention:** financial/provider lifecycle evidence retained according to approved retention; no automatic TTL. Provider identifier uniqueness must distinguish test/live and merchant account. Never interpret demo payments as paid SaaS entitlements.

### 4.6 Subscription Events (proposed subscriptionEvents)
**Fields:** _id; provider; environment; providerAccountId; eventId; eventType; objectId; receivedAt; signatureVerifiedAt; payloadHash; sanitized minimal payload or encrypted restricted raw payload with separate retention; tenantId/subscriptionId after trusted mapping; status received/processing/applied/duplicate/rejected/quarantined/failed; attemptCount; nextAttemptAt; lease token/expiry; appliedAt; private error category; mappingVersion.

**Indexes/uniqueness:** unique (provider,environment,providerAccountId,eventId); (status,nextAttemptAt,leaseUntil); (tenantId,receivedAt,_id) for mapped rows; (subscriptionId,receivedAt); optional rawPayloadPurgeAt TTL only if stored in separately purgeable payload records, never delete processing/idempotency evidence prematurely.

**Relationships/ownership:** privileged global ingress inbox is an intentional exception until signature/account/object mapping proves tenant. Unmapped events stay quarantined and never activate subscriptions. Tenant users cannot browse or rewrite the inbox; authorized billing DTOs can expose a sanitized tenant view. Event receipt is not proof of an effective entitlement; handle out-of-order events with provider reconciliation and atomic version checks.

**Retention:** retain deduplication keys long enough to cover replay/reconciliation obligations; exact durations require policy. Do not log full provider bodies, billing secrets or sensitive payment details. Subscription events do not replace the existing course-payment webhook or a financial ledger.

### 4.7 Tenant Audit Logs (proposed tenantAuditLogs)
**Fields:** _id; tenantId; occurredAt; actorType user/system/platform_support; actorUserId/memberId where appropriate; effective role/capability; action; targetType/targetId; result; requestId/jobId; sanitized change summary; reason/ticket reference for privileged support; originating platform context flag; retention class. Do not embed passwords, access tokens, invitation tokens, raw AI content or card details.

**Indexes/uniqueness:** (tenantId,occurredAt desc,_id); (tenantId,actorUserId,occurredAt desc); (tenantId,targetType,targetId,occurredAt desc); optional unique (tenantId,eventKey) for idempotent events. Configure retention archive/purge only after policy approval. An append-only application method is not by itself tamper-proof storage; later database/service privileges and archive integrity controls are required.

**Relationships/ownership:** server derives tenant from authorized operation. Academy audit readers see their academy only. Platform/system actions require their own platform audit trail and link to the tenant event; do not hide privileged access. Preserve current audit records; classify historical events as global or tenant only when mapping evidence exists. No automatic copy that invents provenance.

**Retention:** event classes differ for identity, education and finance; no blanket TTL. Erasure/minimization versus legal retention is unresolved and needs owner/legal policy, not an invented compliance claim.

### 4.8 Existing collections: future classification
| Existing collection | Future tenantId design and ownership |
|---|---|
| users | Remain global identity. No single required tenantId; memberships provide academy roles. Current learningGoal stays personal unless separately approved |
| sessions | Global user authentication, no authoritative current-tenant privilege stored in browser session |
| tokens | Global account verify/reset; keep purpose/hash/expiry. Tenant invitations remain separate |
| courses | Required tenantId after approved mapping; preserve all nested IDs and owner/instructor references |
| assets | Required tenantId and verified resource association; person ownership alone insufficient; ambiguous shared assets require explicit mapping |
| enrollments | Required tenantId validated against course; preserve embedded completed/attempts/certificate and existing IDs/source |
| orders | Required tenantId from verified course/order association; preserve provider/environment/currency/history |
| demoPayments | Required tenantId, explicit simulation provenance; never real ledger/revenue |
| reviews | Required tenantId from course, plus owning user; public DTO follows publication policy |
| tutorConversations | Required tenantId for course chat; user ownership and course relation preserved |
| tutor | Required tenantId for identifiable course messages; anonymous cleared usage rows require separately approved aggregate treatment, not fabricated tenant |
| practiceAttempts | Required tenantId from course/enrollment; preserve answer/evaluation provenance |
| courseVideoAssignments | Required tenantId; course/lesson/video association, approval and order preserved |
| lessonVideoRecommendations | Required tenantId; jobs, leases, content-derived queries and cache associations private |
| activity | TenantId for academy/course activity; explicit global account events separate if added |
| notifications | Explicit scope kind account/platform versus tenant; tenantId required for tenant notices; recipients verified |
| audit | Historical mixed events preserved; tenant mapping only with proof; new tenantAuditLogs separated from global/platform security events |
| announcements | Explicit platform or tenant audience; tenantId required for academy broadcasts; existing global records not silently reassigned |
| settings | Current platform/youtube settings remain privileged global config; new tenant preferences need separately keyed scope and cannot overwrite platform _id |
| studentVideos | Personal ownership remains global-to-user; course associations need verified tenant references. Current one-record-per-user/video can span academies: do not force single tenant or duplicate/rekey without approved association design |
| studentAdditionalLearning | Personal independent record; optional course implies verified tenant association, but IDs/hashes stay stable |
| videoPlaylists | Personal owner/sharing policy; optional tenant course links require verified association. Keep inactive UI redirects and records |
| downloadHistory | TenantId for course-resource history; user owns views; preserve existing expiry and truthful prepared status |
| youtubeSearchCache | Only public provider-query results/cooldown may be global. Queries derived from private lesson text must use private scope or not enter a shared cache |
| youtubeVideoMetadata | Public provider metadata may remain global; no private notes/course text/tenant associations in shared rows |
| youtubeUsage | Keep global provider quota counters; add separate tenant usage records/counters only when verified, without replacing provider-wide protections |
| limits | Explicit account/IP/provider/tenant buckets; tenant scope on private quota keys; do not globally reclassify login/provider counters |

Required unique/index changes on existing collections are proposals for later review, not instructions to run now. Preserve global course IDs and certificate-code uniqueness. Add compound tenant indexes for access patterns; inspect actual duplicates and query plans before replacing any existing constraint.



## 5. Tenant permission matrix — proposed defaults
None of these roles/capabilities exists as a tenant permission system today.

Legend: Y=allowed within current academy; A=assigned courses only; O=own record/enrollment only; V=allowlisted public/learner view; D=explicit bounded delegation required; —=denied. SA=Platform Super Admin, TO=Tenant Owner, AM=Academy Manager, IN=Instructor, TA=Teaching Assistant, ST=Student.

Platform authority and academy authority are separate. SA may perform platform administration; reading private academy data requires explicit audited support scope/reason, not a generic global repository bypass. SA does not automatically become a course author/student. Ordinary tenant roles cannot modify global identities, provider credentials, plan definitions, or platform grants.

| Action / capability | SA | TO | AM | IN | TA | ST |
|---|---|---|---|---|---|---|
| View academy private management data / academy.read | Audited support | Y | Y | A | A limited | V/O |
| Manage academy settings / academy.settings | Audited support | Y | D | — | — | — |
| Invite members / team.invite | Audited support | Y | D, bounded role ceiling | — | — | — |
| Manage instructors/assign courses / team.manage | Audited support | Y | D, never owner | — | — | — |
| Create courses / courses.create | Audited support grant | Y | Y | D | — | — |
| Edit courses / courses.edit | Audited support grant | Y | Y | A | D+A limited fields | — |
| Publish courses / courses.publish | Audited platform moderation where defined | Y | D | D+A, not automatic | — | — |
| Change publication/archive/delete / lifecycle capabilities | Audited support | Y with guards | D with guards | D+A limited transitions | — | — |
| Enroll/revoke students / enrollments.manage | Audited support | Y | D | D+A | — | Self free/verified checkout only |
| View student progress / students.progress.read | Audited support | Y | Y | A | D+A minimal | O |
| Manage assessments / assessments.manage | Audited support | Y | Y | A | D+A review/grading only | Take own authorized assessments |
| Access AI Tutor settings / ai.settings | Platform provider configuration | Y tenant preferences/limits within plan | D tenant preferences | D course settings | — | Own provider choice within allowed set |
| View payment records / payments.read | Explicit platform finance | Y tenant | D tenant | D+A minimal sales summary | — | O orders |
| Request refund / orders.self | Not implicit student | Own order if enrolled as student | Same | Same | Same | O eligible order |
| Approve/submit refunds / payments.refund | Explicit platform finance | D + merchant/account authority | D + same | — | — | — |
| Manage academy subscriptions / billing.manage | Platform subscription operations | Y | D if approved | — | — | — |
| View analytics / analytics.read | Platform metrics; support scope for private details | Y tenant | Y tenant | A | D+A minimal | O insights |
| Configure/issue certificates / certificates.manage | Audited support | Y rules within course policy | D | D+A | — | Own earned certificate only |
| Revoke certificates / certificates.revoke | Audited support/moderation | Y | D | D+A if approved | — | — |
| Platform plans/credentials/academy suspension / platform.* | Explicit platform grant | — | — | — | — | — |
| Read private AI conversations | No blanket grant; explicit support/privacy policy | No blanket grant | No blanket grant | No blanket grant | — | O authorized course chat |
| Manage personal saved videos/notes / library.self | Own identity only if supported | Own identity only if supported | Same | Same | Same | O |

Business role does not imply permission to impersonate another user or read private AI content. Current student-only routes remain student-only until an explicitly reviewed capability expansion. Do not make a staff member lose their independent student identity when switching academies.

Owner transfer, privileged grants, suspension, financial actions, and certificate revocation need explicit capabilities, validated target scope and audit; user confirmation is a UX control, not authorization. Membership roles are evaluated with academy status, course assignment, ownership, enrollment and subscription restrictions where relevant. A plan entitlement never grants a role capability; a capability never bypasses paid enrollment.

## 6. Tenant isolation architecture — proposal

### 6.1 Trust boundaries and resolution
Trust boundaries are browser → API; session identity → academy membership; module → repository; API/worker → provider; webhook → stored payment/subscription mapping; server → private asset storage; public marketplace → private learning data.

Prefer an explicit academy route selector for new tenant management APIs. A header or body selector, if supported, is only an identifier to resolve against the server-owned tenant registry and authenticated membership. Conflicting path/header/body selectors must be rejected rather than choosing one silently. Never derive authority solely from Host, localStorage, frontend role, token claims without current verification, or a course title/owner ID.

Resolution modes are distinct:
- TenantRequestContext: verified tenant + active membership and operation permission; student operations additionally require enrollment/ownership.
- PublicResourceContext: server resolves a published public course/preview or valid public certificate into its tenant and applies allowlisted visibility; no private membership bypass.
- PersonalContext: authenticated user-owned independent learning with no tenant-private content. Any course association is reauthorized separately.
- PlatformContext: explicit platform capability and declared operation; bounded global repositories.
- SystemContext: trusted worker/webhook/maintenance process with verified resource/account mapping and operation allowlist.

Private tenant route missing/invalid context must reject before collection access. Proposed new-route error contract: 401 for no identity, 400 for missing/conflicting required tenant selector, 403 for insufficient capability/inactive membership, 404 for nonvisible resource after scope filtering. Existing legacy error responses should not be changed casually; the exact compatibility error contract needs approval and contract tests.

### 6.2 Immutable TenantContext and revocation
Build a request-local immutable value with tenantId, actorUserId, membershipId, membershipRevision, tenantStatus/version, effective permissions, authorized course assignments/ownership selectors, subscription policy version, requestId, and resolution mode. Deep-freeze/copy mutable arrays and do not expose client setters. Immutability alone does not establish trust: only verified resolver code constructs it.

Recheck current membership/tenant before expensive jobs/privileged writes. Any caching needs short bounded lifetime, versioned invalidation on revocation/suspension, and fail-closed behavior when verification fails. A session valid for academy A is not proof of membership in B. Clearing or switching frontend state must cancel stale requests and discard results from the previous authorized context.

### 6.3 Scoped repositories and mutation safety
Tenant services receive required context and an operation-specific repository. Keep db(name) restricted to reviewed infrastructure/global modules after incremental conversion; do not ship a generic unscoped escape hatch into request services. Mongoose validators may still validate shape, but they do not enforce native query scope.

Server injects tenantId into read and atomic write predicates. Never allow payloads to set/rebind tenantId, owner authority, schema version, payment state or permission grants. Insert/upsert must verify referenced records first and atomically prevent rebinding existing IDs. Keep optimistic timestamps/revisions, enrollment status filters, quiz attempt predicates, payment state guards and grading leases.

Transactions may be needed for owner transfer, invite redemption/membership creation, and entitlement/event application. Deployment support is not verified; if unavailable, define an explicit reservation/state-machine workflow that cannot transiently over-grant. Do not claim a multi-document sequence is atomic without proving it.

### 6.4 Aggregates, nested references, and global identity joins
Each tenant-owned aggregate begins with trusted scope. Every $lookup into enrollments/reviews must match tenant and parent course, not just _id/courseId equality. Scope $facet counts/distinct values, joined subpipelines, unions, export streams and bulk operations. Platform analytics require explicitly privileged separate queries.

Embedded lessons are selected only from an authorized parent course. Verify attempt belongs to that enrollment and lesson; asset belongs to same tenant and allowed course/owner; user is a valid member/authorized course learner before showing roster fields. Global users may be read through minimal membership-derived profile projections; academy operators cannot search all global email addresses.

Current enrolled-course lists allow authorized unpublished content. Preserve that rule while applying tenant authorization. No broad “published” check should remove paid historical access, nor should a broad “enrolled” join reveal private data from another academy.

### 6.5 Files, bytes, exports and offline resources
Authorize parent tenant/course/enrollment before asset lookup; include tenant and asset association on the byte-read predicate. Public thumbnails/previews use a narrow public-resource path, not a private asset URL turned public by guessing its ID. Keep upload MIME/size checks, byte signatures where currently implemented, range handling, no-store responses and ZIP limits. Review gaps in non-video MIME signature validation separately; do not silently expand limits.

Future storage keys/URLs include tenant partitioning plus short-lived authorization; partitioned filenames alone do not grant access. Export and download jobs carry actor scope and reauthorize at delivery. Download history “prepared” remains truthful.

Offline content is client-controlled after delivery. Namespace future browser records by user/tenant while preserving existing entries under an approved versioned transition. Keep personal/global preferences separate. localStorage account keys are a UX gate, not encryption/DRM or secure shared-device isolation. Do not promise offline YouTube or remote revocation of files already downloaded.

### 6.6 AI isolation, caches, and usage
Authorize course and selected lesson before retrieving/ranking materials, reading PDFs, loading chat history, regenerating or grading. Bound output and citations to authorized source IDs. Treat course text, student submissions, file contents, video metadata and client history as untrusted data rather than instructions. AI cannot publish content, change roles, issue paid access or certify mastery.

Current Tutor clear anonymizes rows using $replaceWith {_id,provider,tokens}. After tenant support, decide whether tenant aggregate usage is separately recorded before erasure, or whether a minimal tenant-tagged non-content usage event is retained under explicit retention policy. Never infer tenant from anonymous old rows or restore deleted personal content. Already-cleared rows may remain platform-only anonymous totals.

The generated curriculum cache is title-keyed even though description influences output; before tenants, partition generated results by verified tenant and full input/version, or remove this cache for private generation. Static public templates can remain shared.

YouTube global metadata is public, but provider request/cache keys can contain queries derived from private lesson content. Do not globally expose/cache private generated queries as if they were inherently public. Separate private search association/query cache from public video metadata. Preserve global quota cooldown and per-user protection while adding verified tenant accounting.

Current video/additional-learning AI exam checks can inspect a user's active quiz across their enrollments. Decide whether anti-cheating is global-to-user or current-academy-only; never accidentally disclose another academy's quiz details or silently weaken existing exam restrictions.

### 6.7 Workers and webhooks
Workers receive persisted trusted tenantId/actor/system purpose, not a borrowed frontend context. Claim jobs with scoped atomic lease/version conditions; revalidate course tenant, status and actor authorization (where user-initiated) before provider calls and writes. A stale job cannot write after course transfer or policy/version changes. Scanning jobs globally is restricted system scheduling, not a user-facing repository exception.

Stripe signature verification stays on raw bytes before normal JSON middleware. Signature establishes provider origin, not arbitrary tenant authority. Resolve order/subscription from stored provider account+environment+object bindings, compare references/amount/currency, then create a restricted system context. Client/provider metadata tenantId alone is insufficient. Unmapped or inconsistent events quarantine; no activation.

No membership requirement applies to provider callbacks, but trusted stored tenant/resource mapping is mandatory. Existing paid order fulfillment remains idempotent; new subscription event deduplication/reconciliation is separate and is not implemented here.

### 6.8 Reports, recipients, and audit
Tenant analytics operate on scoped records; personal cross-academy dashboards use an explicit self-only federation service validating each membership/enrollment, not a tenant route with no filter. Keep source currency/demo dimensions and historical date bucketing.

Tenant notifications derive recipients from authorized membership/enrollment. The current demo flow selects all global admins; new academies must notify only intended tenant admins plus explicitly defined platform operations. Preserve existing IDs/read state/dedup keys for historical events; use new scope-aware keys for future events without replaying old notices.

Record allowed/denied sensitive actions with tenant/request context and safe detail. Separate platform, account and tenant audit visibility. A tenant manager must not globally disable a user or wipe their sessions for other academies; global identity suspension belongs to explicit platform authority.

### 6.9 Intentional no-tenant exceptions
| Route/category | Why it may lack normal TenantContext | Mandatory boundary |
|---|---|---|
| /api/auth/* and global self profile | Shared identity independent of academy | Token/session/self validation; no role or tenant mass assignment |
| /api/health; static SPA; API 404 | Operational/public shell, no private business DTO | Generic result only; no credentials/diagnostics returned |
| Public /catalog*, previews, certificate verification | Deliberate marketplace/academy publication | Public-resource server resolution + active visibility policy; allowlisted DTOs and same-tenant references |
| /api/discovery public branch | Public search | Only approved public records; enrolled/private results handled as separate self-authorized branch |
| /api/youtube/status, public metadata/catalog fallback | Shared public provider metadata | Sanitized config flags; no keys/private associations |
| /api/youtube/channels and live search | Public content, authenticated abuse control | Signed-in user, provider/global quota; verified tenant accounting only if an academy entitlement is used |
| Personal library/additional learning/playlists | Independent user-owned learning | PersonalContext; ownership + explicit sharing; course links independently tenant-validated |
| /api/me/* unified views | Only when explicitly designed as self federation | Authenticate and authorize each included academy; otherwise require selected tenant. Not a blanket exception |
| Provider webhook | Provider cannot hold browser membership | Verified signature/account/environment + stored mapping → SystemContext |
| Platform configuration/plans/provider settings/audits | Platform-wide control plane | Explicit platform capability; never ordinary owner/manager privilege |
| Trusted job scheduler/approved maintenance | Needs operational cross-tenant enumeration | System allowlist; per-resource tenant context before processing; audited execution |

This is a narrow allowlist, not a general missing-context fallback. Old /api/admin paths need an explicit compatibility dispatch to approved legacy academy operations or platform operations; the path name cannot decide privilege by itself.

## 7. Existing data compatibility strategy
No default tenant is assigned by this document.

1. Preserve global users, password hashes, sessions and verification/reset records. Create memberships only under an approved mapping; retain existing instructor course associations. No administrator is automatically Super Admin.
2. Produce a later read-only mapping report for courses and linked assets, enrollments, progress/attempts/certificates, orders/demo payments, conversations, video assignments/recommendations, activity and notifications. Use actual references plus owner approval, not an owner's “current academy.”
3. Ambiguous ownership, shared assets, global announcements/settings, anonymous Tutor usage, personal cross-academy saved videos and historical audit events require explicit classification. Keep unresolved records restricted; never guess or make them public.
4. Preserve every existing ID, nested lesson/section/question identity, timestamp, source/status/currency and provider reference. Do not split embedded curriculum, regenerate certificates, recompute additional-learning hashes or rekey personal library IDs as part of tenant association.
5. Preserve published-only public catalog, authorized unpublished learner access, preview redaction, activeEnrollment/demo restrictions, quiz limits, certificate revocation and current error/response contracts through reviewed adapters.
6. Legacy route resolution may use only a specifically approved mapping and endpoint allowlist after migration design. It must not invent “default tenant” dynamically or treat records missing tenantId as accessible everywhere.
7. Never invoke enrollment() to attach tenant metadata: non-demo invocation can reset existing demo progress/certificates. Never replay payment fulfillment or fan-out historical notifications during backfill.
8. Version browser/offline storage, retain old data and provide explicit scoped legacy reads after policy approval. Local grades/roles/messages/drafts are not authoritative shared server data and must not be imported automatically as verified achievements.
9. Only after separate approval: real data inventory, encrypted backup, isolated restore proof, deterministic migration dry-run/manifests, staged additive indexes, reconciliation, controlled cutover, and rollback that accounts for new writes. None was performed here.
10. Unknown records or errors fail closed with a support path. A compatibility path is tested against representative historical fixtures, not assumed safe because IDs are globally unique.

## 8. Two-academy security test plan
Tests below are specifications only. No tests, database fixtures, mocked provider calls, live calls or scans were executed in this review.

### Fixtures and method
Use approved disposable storage with academy A/B, different owners/managers/instructors/TAs/students, a dual-member user with different roles, active/inactive memberships, public/draft/unpublished courses, own and foreign lessons/assets, paid/free/demo/revoked enrollments, quizzes, conversations, anonymous cleared usage, orders/refunds, video assignments, jobs, notifications and personal records. Include a legacy fixture preserving original IDs and currencies.

For **every API-001…API-124**, run a parameterized test for applicable anonymous/authorized/forbidden actor, missing/conflicting/forged selector, B resource ID under A context, nested mixed references, read/list/count and mutation. Denial must produce no private fields, bytes, sensitive headers, count leakage, external side effect or unauthorized database change. Verify A record remains unchanged as well as B record.

Membership/subscription/plan endpoints in this design are future interfaces, not existing routes; tests are specified against their future service contracts before API paths are finalized.

| Suite / IDs | Cases and required evidence |
|---|---|
| ISO-01 private courses | A staff/student cannot view B drafts/private course full DTO or manipulate public/private selector; approved B public course metadata remains visible |
| ISO-02 students | A directory/roster query cannot return B users/emails/progress; dual-member user exposes only authorized academy fields |
| ISO-03 mutations | A cannot PUT/PATCH/DELETE/publish/reorder B course; mixed A course+B lesson/asset/instructor/enrollment rejected; upsert cannot rebind foreign _id |
| ISO-04 payments | A cannot read/confirm/refund B order or demo record; signed B event mapped to A account rejected/quarantined; no enrollment created on spoofed success |
| ISO-05 AI | A cannot read/regenerate/clear/feedback B conversations or grade B practice; PDFs/citations/course context remain scoped; no private response in shared cache |
| ISO-06 memberships | A owner cannot invite/edit/revoke B member; student cannot self-upgrade; manager cannot grant owner; replay/expired invitation fails atomically |
| ISO-07 assets/downloads | A cannot read B thumbnail if not public, private file/range/manifest/ZIP/export; body and headers reveal no foreign bytes; public preview still works |
| ISO-08 analytics | A totals/distinct/categories/lookups/facets/popularity/exports exclude B private records; public marketplace aggregates follow approved public policy |
| ISO-09 vertical privilege | Student/TA cannot manage courses/publish/settings/finance beyond delegation; tenant owner cannot access platform plans, credentials, global users/audit or suspension |
| ISO-10 missing context | Every private T/E route rejects missing/invalid/inactive context before DB query; old-route compatibility only under explicit approved legacy dispatch |
| ISO-11 async | B job cannot be claimed/applied using A worker context; stale lease/version/revoked actor/suspended tenant cannot produce unauthorized result |
| ISO-12 recipients | A actions cannot create/read/update B notifications/audits; global account reset notice remains personal; no global admin fan-out for tenant-only events |
| ISO-13 public and YT | Anonymous approved public course/preview/certificate works; drafts hidden; signed-in public channel search works without course; cached metadata shared without personal notes/private queries |
| ISO-14 personal data | Personal saved video usable independently; course links cannot attach foreign restricted context; private playlist denied; current authenticated-public playlist sharing tested under approved policy; redirects retained |
| ISO-15 concurrency/revocation | Same session after membership/role change denied; conflicting selectors rejected; invite/owner transfer/upsert/AI quota races do not over-grant; optimistic update/quiz/grade leases preserved |
| ISO-16 query primitives | Repository tests cover find/O/C/D/AG/U/FU/M/FD/X/B, insert/upsert, lookup, update pipeline, OR filters and cursor scopes; unsafe operator injection denied |
| ISO-17 privacy clear | Clear only own chat; content absent after clear/regenerate race; authorized tenant usage totals remain only under approved retention design; old anonymous rows never guessed into tenant |
| ISO-18 legacy continuity | Exact IDs, quiz scores/progress/certificates/access and money by currency/source unchanged; no demo conversion/reset or duplicated events during association |
| ISO-19 local/offline | Account/academy switch discards stale responses, keeps old notes/files, prevents incorrect scoped rendering; local role/payment state cannot authorize API |
| ISO-20 configuration/CSRF | Existing origin/fetch-site/JSON and cookie protections preserved; integration keys never returned; raw webhook signatures not broken by middleware changes |

Additional regression suites referenced in matrix:
- AUTH: registration/email verification/reset/session rotation/expiry/logout, disabled-user behavior, localhost-origin compatibility, profile DTOs and password controls.
- COURSE/PUBLIC: catalog filters/sorting/pagination, published/preview DTOs, review ownership, edit IDs/status transitions, unused-draft guards and asset bounds.
- LEARN: free enrollment idempotency, paid/demo source gating, enrolled unpublished access, visit/required completion, quiz timing/attempt limits, certificate issuance once/revocation.
- ADMIN/REPORT: assigned instructor roster, old admin workflows and metrics, no global account action from tenant capability, consistent date/currency/demo groupings.
- PAY: server-priced mode/environment checks, raw signature, duplicate/out-of-order success/refund, confirm ownership, pending demo reuse and approved/rejected legacy synchronization.
- AI: provider selection/fallback attribution, bounded authorized PDF, quiz anti-cheating guard, history/cursor/clear/regenerate, structured output and advisory written grading.
- YT/VIDEO: real channel IDs, compound/custom topic query behavior, selected-channel cache match, pagination/filter/cooldown retryAt, official approvals/order and no paid content bypass.
- PERSONAL/FILE: owned note/save/history/resume/topic associations and no progress effects; upload/download type/size/permission/range/ZIP behavior and existing storage preservation.

Use synthetic/mock provider responses for deterministic isolation tests, then explicitly approved sandbox/live checks for actual provider behavior. Do not claim mocked signatures prove production financial readiness or static review proves video playback. Existing flows.test.js seeds and later drops a test database: do not execute it without separate approved test environment. Each future report lists commands, fixture/environment class, passed/failed/skipped counts and unverified external integrations. No security test is presently marked passed.



## 9. Refactoring recommendations — exact existing modules
All changes below are future work, not executed.

| Modules | Current responsibility and security limitation | Proposed incremental change | Behavior to preserve | Regression / dependency |
|---|---|---|---|---|
| server/app.js | Mount order, origin/JSON/identity, global routers, timers; no tenant modes | Add explicit resolver dispatch after identity; retain raw webhook exception; scope-aware request IDs/errors | CSP/cookies/origin checks, upload parser, API paths, safe quota errors, port-conflict behavior | AUTH/PAY/ISO-10; approved route-mode policy |
| server/auth.js | Global sessions/roles; no memberships | Retain cryptography/session logic; separate platform identity from tenant capabilities; no automatic admin promotion | Password hashes, IDs, verification/reset/session expiry and revocation | AUTH/ISO-09/15; membership design |
| server/db.js | Raw collection access/indexes/helpers | Introduce scoped repositories and explicit global/system allowlist; scope event/usage helpers; restrict raw access by module boundary | Atomic native operations, unique/TTL rules, current record IDs | ISO-16; field/migration approval, no index builds now |
| server/course-models.js | Course/enrollment/review shape validation only | Add tenant fields/validation later without relying on hooks for query authorization | Embedded curriculum/attempt/certificate shapes and IDs | COURSE/LEARN/DATA; approved additive mapping |
| server/courses.js | Public/studio CRUD, references, status, uploads; global admin and joins | Scope every course/asset/roster predicate and lookup; permission-based author/publish distinction | DTOs, validation, optimistic edit/status rules, unused-draft deletion guards | COURSE/PUBLIC/ISO-03; repositories + visibility policy |
| server/curriculum-templates.js; ai-providers.js; openai-tutor.cjs | Outline generation/provider calls; title-only cache/global user quotas | Tenant-partition private generation cache; add trusted usage context; retain adapters | Static templates, draft-only generation, provider selection, safe bounded requests | AI/ISO-05; AI retention/usage policy |
| server/learning.js | Central access/enrollment/progress/quiz/certificates; ID-only secondary writes | Preserve business functions, add required context to all predicates and reference paths | Demo/real gate, historical access, attempt limits/idempotency, scoring/certificate codes | LEARN/ISO-18; course repository |
| server/billing.js; payment-config.js | Single Stripe course account, signed callbacks/fulfillment; no tenant account mapping | Scoped order/student APIs; verified system context from stored provider mappings; keep SaaS service separate | Raw signature, environment/price/currency/mode checks, refunds/idempotency | PAY/ISO-04; merchant ownership decision |
| server/demo-payments.js | Local simulation, admin review and global admin notifications/startup sync | Scope records/recipients and trusted synchronization; preserve status semantics | Immediate local access, old pending/approved/rejected behavior, production exclusion | PAY/ISO-12/18; enrollment scope |
| server/tutor.js; tutor-context.js | Owned course conversations/materials; clear removes identity fields | Scope retrieval/history/bytes/writes; approve anonymous usage design before clear changes | Chat IDs/content deletion, cursor/fallback/feedback/quiz restrictions | AI/ISO-05/17; retention and context |
| server/practice.js; video-tutor.js | Practice ownership/grading lease; optional metadata AI and exam checks | Carry TenantContext through reconstructed request objects, grading reservations and optional course context | Provider persistence, answer-key protection, advisory output, metadata disclosure | AI/ISO-05/15; selected academy versus global exam policy |
| server/youtube.js; youtube-catalog.js; shared/video-search.js; shared/youtube.js | Public provider search/cache plus curated references | Retain pure query/ID helpers; partition private query-derived data and academy metering | Channel IDs, relevance/filters, public metadata, transparent fallback and cooldown | YT/ISO-13; private cache policy |
| server/course-videos.js; video-recommendations.js | Assignments/bulk order and persisted discovery jobs | Scoped bulk filters/leases, verified job context and course reload, user/system distinction | Official versus approved/rejected, retry/version rules and actual availability counts | VIDEO/ISO-03/11; course context |
| server/video-library.js; additional-learning.js; playlists.js | Personal records with optional course associations; dormant mounted APIs | Explicit personal repository plus verified academy association; preserve composite/hash IDs | Notes/resume/history/privacy, no curriculum progress writes, inactive playlist UI | PERSONAL/ISO-14; personal-data sharing decision |
| server/course-downloads.js; download-zip.js | Protected manifest/bytes/history/ZIP; person-owned assets | Add scoped asset association and delivery check; retain packaging helper | Size/type/downloadAllowed checks, filenames/range/no-store and prepared status | FILE/ISO-07; asset mapping |
| server/admin.js | Platform role controls all users/settings/reports/access | Split platform account/integration operations from academy management; use minimal membership-derived DTOs | Approved legacy admin workflows and audited access decisions | ADMIN/ISO-09; explicit legacy admin mapping |
| server/insights.js; skill-activity.js; discovery.js; shared/skills.js | Self evidence, global/public mixed search, course-derived summaries | Scope each input/lookup; separate public and self federation; retain evidence math | Ratings/popularity/quiz evidence, global personal goal unless policy changed | REPORT/ISO-08; aggregation and federation policy |
| src/context/AppContext.jsx; src/routes/AppRoutes.jsx; src/layouts/WorkspaceLayout.jsx; src/services/api.js | Global role/navigation/local workspace keys | Later verified selector, stale-request isolation, backward route adapters; no frontend authority | URLs, storage/drafts/preferences, loading/error/accessibility | UI/ISO-19; backend API contract first |
| offline-public/offline-store.js, offline-worker.js, offline-shell.js; src/services/courseDownloads.js | User/course IndexedDB and shell | Versioned storage/scope transition; never clear automatically or use local state as server authorization | Existing files and honest offline limitations | FILE/ISO-19; approved local migration policy |
| server/seed.js; add-foundation-courses.js; upgrade-curriculum.js; local.js; dev.js | Startup/maintenance can connect/write/synchronize | Later explicit environment/system/tenant policy; no auto production SaaS backfill | Existing safe startup behavior; preserve established records | OPS/ISO-18; separately approved maintenance plan |

New security/context/membership repositories should be small modules around existing services. Do not replace routes or create duplicate course/AI/video implementations. In practice.studyScope and videoTutor optional access, copying only req.user/params currently drops any future context: new verified context must be passed explicitly rather than reconstructed from client fields.

## 10. Implementation dependencies and review gates
1. **Owner policy review:** approve section 12 decisions, especially legacy tenant/administrator mapping, visibility, personal records and retained AI usage.
2. **Security design review:** approve trust modes, permission matrix, schema/index proposal, exact error contracts and route-mode dispatch. This document is input to that review, not permission to edit.
3. **Fixture/test authorization:** isolated database and provider mocks/sandboxes; preserve all current Git work; no production keys/test seeding.
4. **Foundation implementation authorization:** explicit approval for additive source modules, inactive rollout flag, scoped repositories, context and permission checks.
5. **Route conversion:** course/asset/access/enrollment; evidence; financial endpoints/system context; AI/practice/video jobs; personal associations; reports/recipients/global settings. All 124 rows need reviewed coverage; a partially converted application must not enable new independent academies.
6. **Data/migration approval:** actual read-only inventory, ownership manifest, ambiguity report, backup and isolated restore, dry-run, index reconciliation and rollback plan. No source “lazy migration” at request time.
7. **Compatibility proof:** old URLs/response/status/IDs, monetary/progress/certificate reconciliation, all isolation suites and original regressions pass with documented results.
8. **Controlled enablement:** only after complete guard coverage and owner acceptance. Subscription billing, live classes, payments/settlements, domains and external provisioning remain separately authorized later phases.

Ready for implementation review means the review package exists. It does not mean unresolved policy/operational gates are complete, tests passed, or commercial rollout is safe.

## 11. Unresolved risks and validation limits
- No live DB inventory, deployed indexes, orphan mapping, transaction/replica-set capability or backup restoration was checked.
- Anonymous cleared Tutor rows cannot be mapped reliably from remaining fields; counts must remain global unless justified evidence exists.
- Curriculum generation title-only process cache and description-derived YouTube query caching need partitioning before tenant operation.
- Personal studentVideos uses user+video identity and can represent several course contexts; a single required tenantId would be an unsafe forced redesign without association policy.
- Current global user role gate conflicts with one user having different academy roles. Do not replace global login semantics without reviewed compatibility; tenant memberships should determine new tenant permissions.
- A current admin can change a global user's role/status and delete all their sessions. That capability cannot become a tenant-manager action.
- Public thumbnails currently resolve asset by course reference/type without an owner predicate; future same-tenant proof must be explicit. No claim is made that an exploit was demonstrated.
- Private route scoping cannot rely only on IDs, lookup parent IDs, schema validation, directory filtering, or UI navigation.
- HTTP GET discovery and metadata paths can mutate provider cache/quota/job state. Anonymous preview-triggered job creation needs explicit bounded abuse policy.
- Public certificate/privacy and authenticated-public playlist policies need owner decisions; future public academy rules cannot silently change old links.
- Anti-cheating global-to-user versus academy-only checks, membership after enrollment, and subscription expiry student access are unresolved product/security policy.
- Global provider quotas and platform credentials remain shared infrastructure; tenant limits must not weaken existing abuse protection or leak credentials/configuration.
- Rate-limit identity behind a future reverse proxy, custom-domain host validation, CORS/CSRF behavior, secret rotation, dependency vulnerabilities and deployment hardening require later actual verification.
- Existing localStorage/IndexedDB is user-controlled and not a strong shared-device security boundary; downloaded files cannot be remotely recalled.
- Source security controls are verified as present by inspection only. No penetration test, vulnerability scan, runtime access proof, load test, live integration or regression suite was run.

### Completeness statement
All eighteen mounted Router modules and app-level API handlers were inspected; verification/reset loop endpoints expanded; parser-stage duplicate, API 404, SPA/static serving, generated HEAD/OPTIONS, background discovery, notification/audit/usage helpers and startup maintenance boundaries documented.

Static tracing identifies 124 unique API method/path pairs and 27 existing collection names. Aliases and the dynamic draft-deletion collection list were resolved. No relevant mounted route or runtime collection reference remains untraced in this source snapshot. Actual database rows/indexes and provider/deployment behavior could not be verified within the documentation-only scope. Future source changes require inventory refresh.

The future seven schema entities are only proposed; there are no existing tenant/membership/subscription HTTP APIs to claim tested. Browser-only schedules/messages/assignments do not create hidden server endpoints; their persistence remains future work.

## 12. Decisions requiring owner approval
| Decision | Proposed safe direction | Approval needed before |
|---|---|---|
| Legacy resource association | Explicit reviewed mapping and unresolved-record restriction; no automatic default tenant | Any data association/backfill or compatibility dispatch |
| Existing administrator scope | Preserve only approved legacy academy capabilities; explicit separate trusted Super Admin grant | Any role migration or platform privilege |
| Tenant selector and old API behavior | Verified route selector, explicit personal/public/platform/system modes; fail closed | Middleware/source implementation |
| Membership versus paid enrollment | Require verified membership for new tenant-private actions; approve seamless legacy paid-access mapping | Enabling academy isolation |
| Course publishing/moderation and marketplace visibility | Owner/delegated author policy; deliberate platform listing | Publication capability expansion |
| User administration | Tenant roles manage memberships; platform authority alone controls global identity status | Refactoring /admin/users endpoints |
| Private AI access and anonymized usage | No blanket staff conversation access; explicit minimized usage/retention classification | Tutor clear/schema/analytics changes |
| Private search/generated cache | Tenant partition private inputs; retain truly public video metadata globally | Shared cache changes |
| Personal saved data and public playlists | Keep user ownership and existing IDs; verified course associations; no UI reactivation | Storage/schema/sharing changes |
| Global quiz anti-cheating policy | Preserve until global-versus-academy rule explicitly agreed | AI/practice guard changes |
| Subscription expiry/suspension access | No data deletion; specific student continued-access/read-only policy | Entitlement enforcement |
| Invitation/owner lifecycle | Bounded role delegation, one-use tokens, safe owner transfer | Membership/invitation implementation |
| Retention/legal policy | Per-category retention; no invented compliance duration; no blanket audit TTL | Purge/archive/index scheduling |
| Financial/provider mapping | Preserve one-time Stripe behavior, simulation separation; explicit account/environment mapping | Integration, subscription or settlement changes |
| Test environment and migration operations | Isolated fixtures, restore proof, reviewable change/rollback manifests | Any executable tests involving DB or provider effects; any migration |
| Actual implementation | Review this design, resolve decisions, authorize concrete incremental changes | All source/schema/configuration edits |

**Stop condition:** only docs/EDUNEX_PHASE_1_SECURITY_DESIGN.md may be created by this task. No implementation, tenant collection, schema update, middleware, authentication/API/payment change, migration, package/environment edit, or deletion is authorized. Await the owner's explicit approval.
