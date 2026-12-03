# EduNex — API Reference and Integration Contracts

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Scope

Source-inspected reference, not an executable OpenAPI contract or a claim that every endpoint has been exercised. Exact representative routes below are implemented; handler bodies are the source of truth for payload fields and current authorization. This is not a complete route-by-route security certification.

Base prefix is /api. Auth router mounts at /api/auth; admin router at /api/admin; other listed routers generally mount under /api. Client wrapper uses same-origin /api and JSON mutations. Errors expose safe message/code/retryAt where implemented.

## Middleware contracts

Existing session cookie identity; known legacy roles; selected permission/ownership checks; canonical path/ID/selectors; origin/content-type checks on ordinary mutations; private/no-store responses where defined. Some public lesson/file handlers call access() inside the handler even when no role() appears on the route line.

Stripe webhook is raw-body signature-authenticated system traffic. Do not require its browser cookie or JSON parser.

## Exact representative endpoints

| Method | Endpoint | Purpose and existing access boundary |
|---|---|---|
| GET | /api/health | Reads database availability; not safe for a no-DB task |
| GET | /api/auth/me | Current projected identity and demo mode |
| POST | /api/auth/register | Student registration; no public elevated role |
| POST | /api/auth/login | Existing credentials/session workflow |
| POST | /api/auth/logout | Revoke current session/cookie |
| POST | /api/auth/request-verify | Request verification delivery under existing throttles |
| POST | /api/auth/verify | Consume verification token |
| POST | /api/auth/request-reset | Request reset delivery |
| POST | /api/auth/reset | Consume reset token |
| PATCH | /api/auth/profile | Authenticated own profile |
| GET | /api/catalog | Public authorized catalog/filter/pagination |
| GET | /api/catalog/:courseId | Public course offer/details, not private lessons |
| GET | /api/catalog/:courseId/thumbnail | Public authorized course image |
| PUT | /api/catalog/:courseId/reviews | Student review under handler access rules |
| GET | /api/studio | Assigned/institutional course summaries under permissions |
| GET | /api/studio/:courseId | Authorized staff course detail |
| GET | /api/studio/:courseId/roster | Students/progress/assessment DTO permissions |
| POST | /api/studio | Existing admin course creation |
| PUT | /api/studio/:courseId | Existing admin editor save |
| POST | /api/studio/:courseId/status | Existing admin status transition |
| POST | /api/courses/:courseId/enroll | Student free enrollment, existing rules |
| GET | /api/courses/:courseId/player | Authorized student learning shell |
| GET | /api/courses/:courseId/lessons/:lessonId | Existing preview/enrollment access() rules |
| GET | /api/courses/:courseId/lessons/:lessonId/file | Protected file/preview rules |
| POST | /api/courses/:courseId/lessons/:lessonId/complete | Student progress update with learning validation |
| POST | /api/courses/:courseId/lessons/:lessonId/attempts | Student quiz attempt |
| POST | /api/courses/:courseId/lessons/:lessonId/attempts/:attemptId | Submit own authorized attempt |
| GET | /api/me/learning | Student own learning list |
| GET | /api/certificates/:code | Public certificate verification DTO |
| GET / POST | /api/courses/:courseId/tutor | Student authorized Tutor history/question |
| POST | /api/courses/:courseId/checkout | Student configured course checkout |
| POST | /api/webhooks/stripe | Verified signed provider event |
| GET | /api/me/orders | Student own order history |
| POST | /api/me/orders/:id/confirm | Own order, server-side provider confirmation |
| POST | /api/me/orders/:id/refund-request | Student own refund request |
| POST | /api/admin/orders/:id/refund | Existing admin refund execution; H1/H2 remain |
| GET / POST | /api/demo-payments | Existing student simulation list/create |
| GET | /api/admin/demo-payments | Admin simulation review |
| PATCH | /api/admin/demo-payments/:id | Existing admin demo review |
| GET | /api/admin/users | Existing admin projected directory |
| PATCH | /api/admin/users/:id | Existing admin user operation |
| PATCH | /api/admin/access | Existing admin course access operation |
| GET | /api/admin/overview | Existing admin aggregates |
| GET | /api/admin/learning-progress | Existing admin learning view |
| GET | /api/admin/configuration | Existing configuration/status DTO |
| PATCH | /api/admin/settings | Existing admin settings |
| GET | /api/admin/audit | Existing admin audit list |
| GET | /api/youtube/search | Public/auth-aware search according to handler |
| GET | /api/youtube/videos/:id | Verified video metadata |
| GET / PUT | /api/admin/youtube-api | Existing admin backend configuration |
| POST | /api/admin/youtube-api/test | May contact provider; never use in read-only review |
| POST | /api/courses/:courseId/download-package | Authorized student offline package |

## AI Course Creator

Prefix: /api/instructor/ai-course. Router requires verified instructor/admin, rejects unsupported tenant-tagged operations and enforces owned draft/job rules.

| Method | Suffix | Purpose |
|---|---|---|
| GET | /providers | Configured provider availability, never keys |
| GET | /references | Authorized relevant reference information |
| POST | /generate | Queue/admit generation; returns job/course status |
| GET | /jobs/:jobId | Own job progress/recovery; not necessarily a side-effect-free read |
| POST | /jobs/:jobId/cancel | Cancel eligible own generation |
| GET | /drafts | Own generation history |
| GET / PUT | /drafts/:id | Read/save owned editable draft |
| POST | /drafts/:id/submit | Existing review submission |
| POST | /drafts/:id/regenerate | Bounded regeneration under existing checks |
| GET | /drafts/:id/videos/existing | Authorized existing video candidates |
| POST | /drafts/:id/videos/search | Existing discovery, may invoke provider |
| PUT | /drafts/:id/videos | Validate/save draft media association |

## Additional router sources

Discovery, skills/insights/practice, playlists/video library, video Tutor, course media, downloads and additional learning are mounted from corresponding server files listed in Architecture. Inspect those source routes for work in those modules; do not invent /api/organizations, /api/subscriptions or /api/platform as existing APIs.

## Compatibility and versioning

Preserve path and response shape unless a change is explicitly approved. Document field omission permissions, currency/minor-unit semantics and error/retry handling. Do not replace unknown/missing private fields with zeros. Future API additions need schema, resource authorization, idempotency, side-effect and regression contracts.
