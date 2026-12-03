# EduNex One-click AI Course Creator — Implementation Report

Date: 24 November 2026 (Asia/Karachi). Scope: additive LMS authoring feature, not SaaS activation or P1-C remediation.

## Result and operating instructions

The existing instructor workspace now includes **AI Course Creator** at `/studio/ai-course`. Enter a course name, generate an original draft, review/edit the existing course editor, inspect or replace videos, save, then submit to the existing administrator review queue. No automatic publication occurs. Administrators retain the existing approval/rejection/publication workflow. Rejected drafts can be edited and resubmitted.

After closing the old development process with Ctrl+C in its own terminal, start normally from the project directory:

```powershell
npm.cmd run dev
```

Do not run `npm run local` or seed commands for this feature. The existing running development backend was not restarted by this task. A backend restart is needed to load the new routes. Sign in as an existing verified instructor or administrator, then select AI Course Creator. If no AI provider is configured, the UI reports that configuration is required. No credentials or environment files were changed.

## Audit and reuse

Verified React/Vite, Express ESM and MongoDB/Mongoose from the actual package and source files. Existing course authoring was administrator-only; the instructor view of assigned courses was intentionally read-only. Existing Course schema supports nested sections/lessons, markdown, challenges, a final quiz, certificate rules, draft/review/rejected/published states and instructor assignment. Existing official video associations are in `courseVideoAssignments`.

Reused `server/courses.js` courseData validation and setCourseStatus; `server/course-models.js` Course/validateRecord; `server/auth.js` identity and roles; `server/ai-providers.js` provider configuration/usage accounting; `server/openai-tutor.cjs` structured OpenAI responses; `server/youtube.js` discovery and public embeddability checks; the existing CourseEditor, Dialog, LessonReading, YouTubeLesson, useLoad/useAction, workspace styles and navigation.

The existing administrator and instructor course builders remain. Assigned legacy courses remain read-only to instructors. Only newly generated, owned AI drafts get the new scoped edit workflow. Existing payment, authentication, enrollment, learning and certificate logic was not replaced.

## Files created

| File | Responsibility |
| --- | --- |
| `server/ai-course-content.js` | Structured generation instructions/schema, content validation, existing-schema draft construction and conservative topic/language video scoring. |
| `server/ai-course-creator.js` | Authorized reference retrieval, job lifecycle, provider orchestration, media validation/ranking, scoped draft APIs and mutation guards. |
| `server/ai-course.test.js` | 22 new tests using actual disposable MongoDB and HTTP routing with real identity/session middleware; external transports injected. |
| `src/pages/instructor/AICourseCreator.jsx` | Name-only entry, actual job stages, saved drafts, editable preview, lesson/video review, regeneration and submission. |
| `docs/EDUNEX_AI_COURSE_CREATOR.md` | This audit, design, implementation and verification report. |

## Existing files modified

| File | Minimal change |
| --- | --- |
| `server/app.js` | Mount the new router before existing LMS routes. |
| `server/courses.js` | Export the existing course validator; guard review/publication of AI drafts while generation/editing is active; permit neutral course artwork. |
| `server/ai-providers.js` | Optional bounded generation token budget for Groq/Claude; existing Tutor defaults preserved. |
| `server/openai-tutor.cjs` | Same optional bounded token budget for structured course responses; Tutor default preserved. |
| `server/youtube.js` | Include language metadata only when supplied by YouTube; unknown-language response shape remains compatible. |
| `src/routes/AppRoutes.jsx` | Lazy-loaded, role-protected AI creator routes. |
| `src/layouts/WorkspaceLayout.jsx` | Instructor/admin AI Course Creator navigation. |
| `src/pages/instructor/Studio.jsx` | Reuse/export CourseEditor with scoped AI-draft save; retain legacy instructor read-only behavior; redirect AI draft editing to its scoped UI. |
| `src/styles/product.css` | Neutral course artwork variables. |

No dependencies, lockfiles, configuration, environment variables or existing test assertions were changed by this feature. Git status already contained substantial modified/untracked user work; task attribution is against the fresh pre-task snapshot, not against old Git HEAD.

## APIs

Routes below are relative to the existing API router mount. All require existing authenticated, verified instructor/admin authority. Draft ownership is checked server-side; another instructor receives 404. Existing administrator authority remains.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/instructor/ai-course/references?title=...` | Bounded authorized references. |
| POST | `/instructor/ai-course/generate` | `{title,retry?}` returns 202 plus job/course identity. |
| GET | `/instructor/ai-course/jobs/:jobId` | Owner-scoped genuine stage/status and recovery. |
| POST | `/instructor/ai-course/jobs/:jobId/cancel` | Cancel before persistence begins. |
| GET | `/instructor/ai-course/drafts` | Owner's latest 25 job/draft records. |
| GET | `/instructor/ai-course/drafts/:id` | Owned draft and reference/media provenance. |
| PUT | `/instructor/ai-course/drafts/:id` | Validated save with stale-revision/ownership guards. |
| POST | `/instructor/ai-course/drafts/:id/submit` | Enter existing review state. |
| POST | `/instructor/ai-course/drafts/:id/regenerate` | Regenerate full curriculum or one specified study lesson. |
| GET | `/instructor/ai-course/drafts/:id/videos/existing?lessonId=...` | Authorized existing media suggestions. |
| POST | `/instructor/ai-course/drafts/:id/videos/search` | Existing YouTube discovery for that lesson. |
| PUT | `/instructor/ai-course/drafts/:id/videos` | Reverify/select a candidate or remove association. |

There are no changes to existing payment API contracts. New endpoints reject academy headers/client tenant selectors and exclude tenant-tagged resources. This does not activate or complete multi-tenancy.

## Reference and generation behavior

1. Retrieve at most 40 recent eligible course metadata records, rank by requested subject, select up to six references and bound reference text to 14,000 characters.
2. Owned/assigned course lessons may be referenced. Other published courses contribute public preview lessons only. Private foreign drafts and tenant-tagged records are excluded. Quiz topics may inform prerequisites; private answer keys are not supplied as references.
3. Retrieve authorized official/approved public video metadata, never private uploaded file contents. The whole database, user/payment records and student progress are not sent to AI.
4. Prefer configured Groq, otherwise an available adapter under the existing provider architecture. Generate structured original curriculum and content gaps, then validate before persistence. Untrusted database/video text is explicitly treated as data, not instructions.
5. Preserve the instructor-entered subject/title and create fresh IDs only for new course content. Reject malformed output, duplicate lesson titles/bodies, duplicate section names, empty sections and invalid quiz answers. New drafts start free in USD; instructors review pricing before submission.
6. Course objectives/outcomes/prerequisites use existing fields; lesson objectives and practical activities use existing markdown/challenge fields. Estimated duration derives from lessons. Neutral artwork is suggested through the existing theme system, not a generated image.

Configured provider availability, account quota and output quality remain operational prerequisites. Provider compatibility is covered by mocked adapter regressions; no live model output was claimed in this task.

## Video discovery and review

Authorized existing media has priority, then the existing YouTube integration is used for gaps. A conservative topic filter requires title/description evidence and channel metadata; explicit known language mismatch is rejected. Availability is checked through the existing public/embeddable-video service. AI then reviews only supplied candidate IDs against lesson objectives/content, language, level, description, channel and available duration. Invalid IDs, low/invalid scores or a ranking failure cannot create automatic media associations. A score is a heuristic, not proof of pedagogical accuracy.

At most four automatic external lesson searches and 16 verification attempts occur per generation. Search uses strict mode with one attempt and up to five results. Remaining lessons visibly need instructor attention; manual lesson search is available. No API keys, invented video IDs, stream downloads or private file copies are introduced. Unknown language requires instructor review. Availability checks use the existing service/cache and cannot guarantee future playback, regional access or that a viewer has watched the video.

Selected associations use existing `courseVideoAssignments` records on the private draft; `official` here means the course's authoring association, not automatic public approval. Instructor removal/replacement revalidates candidates. Duplicate selected IDs are blocked. Editing/removing topics prunes stale associations for that AI draft only. Existing video records remain intact.

## Database compatibility and jobs

No Course schema changes or destructive migrations. New sidecar collection `aiCourseJobs` stores owner/course IDs, status, timestamps, deadline, references/gaps, selected media metadata, provider/tokens and edit-lease/recovery information. Indexes are lazily created when generation is first requested: `(ownerId, createdAt desc)` and unique `courseId`. Existing normal Course, courseVideoAssignments, audit and rate-limit collections are reused.

Job IDs deterministically hash owner plus normalized requested title; course IDs use a separate `ai-` prefix. Repeated/concurrent generation requests reuse identity. Exact authorized duplicate course names are rejected. Three generation requests per hour and existing AI limits apply. Generation allows an 8,000-token structured response and optional 1,800-token media ranking, both under existing provider accounting. Deadline: 180 seconds. Draft POST/PUT operations use a 120-second database edit lease plus optimistic course revisions. Existing enrollments prevent draft replacement. Review/publication is blocked while a new AI job/edit lease is active.

Jobs execute asynchronously in-process with persisted state. Queued jobs can resume when polled; expired running jobs fail safely for manual retry. Recovery can reconcile a valid saved draft without repeating AI. Cancellation prevents a later provider response being saved, but cannot promise an already-sent provider request is unbilled. No fake percentage/progress timer is presented.

The task itself wrote only newly generated disposable test databases. No existing development/production database was connected to for feature verification, migrated, seeded or backfilled. No tenant activation, ownership migration, live charges or P1-C patches were applied.

## Test evidence

| Check | Actual result |
| --- | --- |
| Pre-feature `npm.cmd test` | 74 total: **73 passed, 0 failed, 1 skipped**. |
| Final `npm.cmd test` | 96 total: **95 passed, 0 failed, 1 skipped**, ~28 seconds. |
| New feature tests | **22 passed**, included in final suite. Real MongoDB/native operations, Express HTTP and identity/session middleware; AI/YouTube transports mocked. |
| `npm.cmd run build` | Passed. Existing-style >500 kB chunk warning remains; main bundle approximately 552 kB. |
| Browser desktop | Isolated built frontend: instructor navigation, name-only generation, draft opening, editing/saving and persistence after reload, existing review submission confirmation. |
| Browser mobile | 390 x 844 viewport; submitted review state visible; document scroll width 375, no horizontal overflow. Viewport override reset. |

The existing skip is explicitly: multi-document transactions require a separately provisioned disposable replica set. No replica-set/P1-C work was undertaken and the skipped test is not a pass. No dedicated frontend unit-test framework exists in the current package; the actual browser workflow and production build provide frontend evidence here.

Covered negative scenarios include unauthorized/student/foreign author and tagged selectors; reference isolation; invalid provider output; provider failure; unavailable/quota-limited YouTube; invented AI-ranked IDs; cancellation/deadline; actual MongoDB validation-induced insert failure; post-save audit failure/recovery; stale edits; review/rejection/resubmission; duplicate request/name handling; video replacement/removal; regeneration; stale associations and mutation leases. Original source course fixture records remain byte-equivalent in the generation test.

An intermediate run caught a backwards-incompatible empty language property in existing YouTube metadata and was corrected without weakening old tests. Browser verification caught the inherited instructor read-only preview branch; only verified AI-owned draft editing was enabled. Final results above are after these corrections.

Evidence directory (private local, excludes credentials):

`C:\Users\ALAM PC\AppData\Local\Temp\edunex-ai-course-88eee5f49e924156a13ee16068684a0c`

Files include `before/`, `baseline.json`, `baseline-tests.log`, `regression-final.log`, `build-final.log`, `change-manifest.json` and `preservation-evidence.json`. Native test cleanup confirms exact owned disposable database deletion. Browser fixture cleanup confirmed removal of `edunex_test_0f4ed288cc704f0ba7b075cdc386e4e6`. Final AI suite cleanup confirmed removal of `edunex_test_13fd482b275a4571bc4b30d01de6d88f`. Existing LMS processes/databases were not targeted.

## Limitations and release checks

- No real Groq/OpenAI/Claude/YouTube calls or live playback were exercised. An authorized real-provider smoke test remains required before claiming production readiness. Browser generation used explicitly synthetic fixture content in a disposable environment, not fake production results.
- Video relevance and prompt-injection defenses reduce risk but cannot prove educational correctness or semantic originality. Instructors and administrators must review content and videos. Exact-name/body duplication checks do not prove absence of paraphrased overlap.
- Reference selection is bounded lexical retrieval over recent eligible metadata, not an exhaustive semantic search of all historical courses. ASCII topic scoring may miss non-Latin topic titles; such lessons can remain without a video.
- Existing schemas do not have separate module entities, quiz answer-explanation fields or a course-builder assignment entity. This feature uses sections, existing quizzes and practical challenge fields; it does not claim unsupported persisted entities or a new grading system.
- Multi-collection draft/media/job/audit writes are not transactionally atomic. New-route leases and revision checks plus recovery cover tested failures, but arbitrary process/database failures and concurrent legacy administrator raw edits are not a distributed-transaction guarantee. A dedicated transaction/queue hardening package would require separate scope.
- Full tenant isolation remains outside this legacy-mode feature; tagged courses/selectors fail closed. Do not activate tenant authoring based on this package.
- No public student checkout, paid records, existing certificates or production accounts were exercised against an existing database. Regression evidence uses disposable fixtures. Existing SaaS/dashboard/subscription features were not added.
- No persistent distributed worker or automatic background recovery daemon was introduced. Poll/retry behavior and finite provider/search budgets are intentional.
- The production build warning remains a performance optimization opportunity, not a failed build.

## Preservation and rollback

All changed existing files were compared against the fresh current-source snapshot, which includes pre-existing user changes. No baseline file is missing. Critical auth/database/payment/enrollment/learning/schema files, existing tests, dependencies, lockfiles and the earlier course-price helpers are hash-checked unchanged in `preservation-evidence.json`. No Git reset/clean/checkout or P1-C copy merge was used.

Rollback must be file-specific and reviewed: compare current hashes with `change-manifest.json`; restore a changed file from `before/` only if it still matches this task's recorded final hash, otherwise merge manually to preserve later user changes. Remove new feature files/router/navigation only after reviewing references. Do not reset the repository or restore the entire folder.

No existing-data rollback is required for this implementation task. If real users later create AI drafts, preserve their course/job/audit/media records; disable new generation/routes or archive through approved lifecycle operations rather than deleting collections. Never remove enrollments, courses, certificates or payment data as a code rollback. Deployment, source rollback and data retention are separate actions; none was executed here.

## Generation failure repair — 24 November 2026

A user screenshot showed `Generation stopped` with a generic provider-unavailable message. A direct configured Groq request using only the public title `Complete Python programming course` reproduced HTTP 400 with code `json_validate_failed`. A subsequent real response also failed local course-content validation. The earlier mocked suite did not reproduce these variable provider responses; its passing results were not evidence of live-provider reliability.

The fix preserves strict structured output and all local Course validation. Course generation opts into at most one additional Groq attempt for explicit structured JSON rejection/unreadable custom JSON. Quota, credential, unrelated server failures and truncated responses are not automatically retried. Ordinary Tutor requests retain one attempt and their existing response behavior. Local invalid curriculum can trigger one bounded regeneration with explicit validation-repair instructions. The exact existing field limits are now included in the model instructions. No corrupted output is persisted or replaced with canned content. At most two curriculum generations, each with at most two Groq structured attempts, can occur; existing usage limits and the job deadline still apply.

Jobs now record safe enumerated errors for configuration, quota, temporary provider availability, structured output, response truncation and invalid course content. Raw provider error bodies, failed generated output and credentials are never displayed. The genuine repair stage appears only while a repair attempt is running. Existing users' failed jobs were not edited; use the existing Retry safely / Resume / retry control after restarting the normal development backend.

Changed for this repair: `server/ai-providers.js`, `server/ai-course-content.js`, `server/ai-course-creator.js`, `server/tutor-sdk.test.js`, `server/ai-course.test.js`, and this report. No frontend redesign, schema migration, credentials change, payment change, data reset or service restart was performed.

Verification:

- Current-feature baseline: 96 total, 95 passed, 0 failed, 1 pre-existing skipped.
- Final regression: 100 total, 99 passed, 0 failed, 1 pre-existing skipped. Four added tests cover bounded structured retry, non-retry failures/Tutor compatibility, safe job error categorization, and valid regeneration after invalid content.
- Production build passed; the existing large-chunk warning remains.
- Actual configured Groq smoke check passed full local Course schema validation: four sections including the final assessment, six total lessons, two HTTP attempts, approximately 5.6 seconds. No database connection/writes were used for this smoke check. This proves one successful live curriculum/validation run, not guaranteed future provider availability or live YouTube success.
- All database tests used newly generated disposable test instances under the existing guarded harness. Existing database records and the user's failed job were left untouched.

Official provider reference: [Groq structured outputs](https://console.groq.com/docs/structured-outputs). Strict decoding does not remove the application's responsibility to handle provider errors and enforce local business validation.

Private repair evidence and pre-repair file copies: `C:\Users\ALAM PC\AppData\Local\Temp\edunex-ai-generation-fix-cf1e03503aad4cf09932cee42466fbc6`. Contains `baseline.log`, `final-tests.log`, `build.log`, `live-provider-smoke.json`, pre-repair source copies and `repair-manifest.json`. Any rollback must merge only these task changes against their hashes; do not reset Git or delete course/job data. The previous full-feature manifest predates this repair; use the repair manifest for the updated files.

## Five-course daily allowance — 24 November 2026

Owner requested capacity for five courses per day after seeing `Usage limit reached`. The previous three-attempt/hour generation throttle also charged retries. It is replaced by five distinct new course job identities per user per UTC day. Atomic daily reservations in the existing limits collection count concurrent duplicate clicks only once. Same-job retries reuse their slot. Regeneration/retries have a separate bounded 15-attempt/hour guard. Day reset is 00:00 UTC (05:00 Pakistan time).

Course generation now has its own 15-provider-operation/day budget: five courses can each require two curriculum calls and one optional video review. It no longer consumes the student's Tutor budget or Tutor burst counter. The existing administrator AI pause (`aiLimit: 0`) still blocks provider calls. Actual provider/YouTube account quotas can independently prevent successful generation; this local allowance cannot override them. Repeated failed retries/regeneration can consume the separate provider-operation budget and do not promise unlimited requests.

The existing role permissions, owner checks and admin review/publication policy are unchanged. Five daily generation slots provide capacity to publish five reviewed courses; this is not permission for instructors to publish without administrator approval. No new publication cap was imposed on legacy manually authored courses.

Changed: server/ai-course-creator.js, server/ai-course.test.js, src/pages/instructor/AICourseCreator.jsx and this report. No existing user/database records, roles, payment settings, credentials or dependencies were edited. The running LMS was not restarted. Restart normally with npm.cmd run dev, then refresh and use Retry safely.

Verification: full suite 104 total, 103 passed, 0 failed, 1 existing replica-set skip; production build passed with the existing large-chunk warning. Four new tests verify five generated/submitted/admin-published courses and rejection of a sixth; independent user allowance; safe retries; concurrent duplicate slot accounting; separate course/Tutor provider usage and preservation of the AI pause. External providers are mocked in these quota tests; databases are newly generated disposable instances only.

## Explicit GPT/OpenAI course generation — 24 November 2026

Added an AI provider selector to AI Course Creator using existing adapters. GPT (OpenAI), Groq and configured Claude are advertised through the protected GET /instructor/ai-course/providers endpoint with id/label/configured only. Configuration presence is not proof of valid credentials or available provider quota. No API keys reach the browser.

Generate, retry and regeneration accept an optional provider identifier validated server-side. Automatic preserves Groq preference. Explicit GPT routes curriculum and video ranking through OpenAI without silently falling back to Groq or another paid provider. Failed/cancelled jobs can retry with GPT using their existing job/course identity and daily slot. Running jobs cannot change provider. Regeneration retains the stored selection unless explicitly changed. Existing five-course daily admission, ownership, draft validation, review and admin publication remain unchanged. No additional one-course GPT cap was introduced.

Files changed: server/ai-course-creator.js, server/ai-course.test.js, src/pages/instructor/AICourseCreator.jsx and this report. No environment, credentials, dependencies, existing database data, payment settings or role grants changed; no running service was restarted.

Tests: 108 total, 107 passed, 0 failed, 1 existing skipped. Four added tests cover GPT generation/ranking/submission/admin publication, Groq-to-GPT failed-job retry, protected provider options and rejection of unsupported/unconfigured selection, and GPT regeneration retaining provider/course identity. MongoDB and HTTP checks are actual isolated tests; external provider success responses are mocked. Production build passed with the existing chunk-size warning.

Live verification: a configured OpenAI request using only the public title Complete PHP Course returned HTTP 429. No database connection/write was used. Therefore the GPT feature is implemented and tested with fixtures, but successful real GPT course generation remains blocked by OpenAI rate/quota availability. Billing or quota was not changed; do not claim a real GPT course was generated or published. OpenAI availability is independent of Groq availability and of the local five-course limit.

Use: restart the normal development server with npm.cmd run dev; open AI Course Creator; select GPT (OpenAI); enter a name or retry the failed job. A successful draft still needs review and existing admin publication. If OpenAI continues returning 429, resolve OpenAI account quota/rate limits before retrying; no amount of local course-limit changes bypasses provider limits.

Private source copies, regression/build logs and file-hash manifest are under the fresh edunex-gpt-course-* directory recorded in the local temporary evidence pointer. Roll back only reviewed file diffs against its pre-change copies; do not reset Git or delete course/job data.
