# EduNex — Testing, QA and Evidence Strategy

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Status

No test, build, browser session, API call or database process was run to create this handbook. Source inspection and document/link preservation checks are not runtime regression tests.

The existing test command is npm.cmd test → node --test server/*.test.js. Do not run it casually: the suite includes disposable MongoDB processes, fixture writes, local HTTP servers and cleanup. No dedicated frontend/browser test script is declared in package.json.

## Existing suite inventory

| File | Coverage indicated by inspected source/name; verify before execution |
|---|---|
| server/lms-authorization.test.js | Permission/context/projection/ID unit behavior |
| server/lms-authorization-http.test.js | Real router and isolated DB authorization compatibility |
| server/lms-governance.test.js | Protected pure synthetic identity/governance core |
| server/flows.test.js | Auth/catalog/learning/payments/Tutor and integrated fixture flows |
| server/ai-course.test.js | AI creator ownership, references, jobs, provider/media fixtures |
| server/tenant-foundation.test.js | Dormant foundation policy/repository behavior |
| server/tenant-mongo.test.js | Native Mongo A/B isolation; transaction placeholder skipped |
| server/tenant-routes.test.js | Existing route/legacy boundary integration |
| server/tutor-sdk.test.js | SDK/adapter behavior with fixture/error coverage |
| server/video-query.test.js | Query/media matching logic |
| server/course-price.test.js | Existing price conversion behavior |

File presence does not establish current passing counts. Historical counts are in [Evidence](EVIDENCE_DECISION_REGISTER.md).

## Test authorization and isolation

Database-bearing tests require separate written authorization. Current harness: newly generated edunex_test_<32 lowercase hex> database; dedicated loopback mongod and temporary directory; exact host/port/name checks; p1bRunOwnership marker and local ownership receipt; drop only when exact marker/connection ownership matches.

Current executable path is hardcoded to MongoDB Server/9.0/bin/mongod.exe. Port selection closes its temporary listener before spawning: it does not provide an atomic reservation guarantee. Cleanup failure behavior remains M5. Retain ambiguous artifacts; never delete uncertain databases or terminate unrelated Mongo processes.

Existing LMS database/service credentials, ordinary development records and production data are excluded. Do not follow old TEST_MONGO_URL instructions as authority to reuse a real service.

## Commands — examples only, never executed here

After approving exact synthetic-only pure-test scope:
~~~powershell
node --test server/lms-governance.test.js
~~~
Protected tests are not to be edited or weakened. This command still requires the relevant current approval.

After separate isolated suite authorization:
~~~powershell
npm.cmd test
~~~
Inspect the harness/executable and inherited environment first. Clear real provider credentials in the owned test process and verify fixture transports. Merely setting NODE_ENV=test is not whole-process network isolation.

After explicit build authorization:
~~~powershell
npm.cmd run build
~~~

## Required QA matrix

| Area | Positive cases | Negative/failure cases |
|---|---|---|
| Auth | Student registration/verify/login/reset/session/logout | Bad credentials/token, expired/reused token, public elevated role |
| Permissions | Current three-role compatibility | Unknown role, forged context, blind union, missing permission |
| ID/resource | Valid legacy IDs and own/assigned resources | Encoded/double-encoded IDs, foreign course/lesson/job, nested wrong reference |
| Projections | Minimum directory, separate progress/assessment | Password/token leakage, exclusion-only projection, unauthorized field returned |
| Catalog/courses | Published discovery, valid editor/status | Private draft visibility, invalid schema, unsafe deletion |
| Enrollment/player | Free access and retained authorized learning | Paid bypass, revoked access, forged lesson/file |
| Progress/quiz/cert | Required completion, valid scoring, eligible certificate | Last-lesson-open shortcut, duplicate submit, revoked/foreign certificate |
| AI creator | Name-only draft, authorized references, retry, editable submission | Invalid output, unavailable provider, quotas, duplicate request, cancellation/save race |
| Media | Existing/relevant verified video, replace/remove | Invented ID, duplicate/unavailable/wrong-course media, quota failure |
| Course payments | Verified callback/confirmation and idempotency | Forged signature, wrong amount/currency/user, duplicate event, unconfirmed refund |
| Demo | Labeled isolated simulation and eligible synthetic account | Live revenue contamination, demo access outside supported mode |
| Governance | Synthetic valid independent decisions | Self-approval/alias conflict, stale revision, replay, expiry, audit mismatch |
| Future tenancy | A/B own read/write/report/asset/job tests | Cross-tenant mutation/reference/aggregate/context reuse |
| Marketing | Six routes, feature filter, disclosures, explanatory pricing | Fake purchase/contact claims, wrong registration promise |
| Regression | Existing Admin/Instructor/Student journeys | Missing permission-field crash, stale course data, route/CTA drift |

## Browser/accessibility matrix — blocked until authorized

Use approved external harness, fresh contexts, pre-navigation deny policy and in-memory APIs. AppProvider requests auth/me on load, so opening static UI without interception can contact the backend. Media, service workers, popups and provider traffic require containment.

Viewports 320/360/375/390/768/1024/1280/1440/1920; actual light/dark themes; keyboard/focus/menu/Escape; reduced motion; default visible content when animations fail; genuine screenshots; actual 200% zoom plus 320 CSS-pixel reflow. Device scale factor/CSS transforms are not browser zoom.

Context routing is not proof of zero DNS/UDP/browser background traffic. Required assurance level and optional independent OS/VM egress boundary remain Owner decisions.

## Replica-set transactions

Current skipped test is an empty placeholder, not a conditional success. Authorize a new disposable replica-set process/database; initialize only owned processes; wait for primary; verify native session/client ownership; test commit, abort, transient retry, unknown commit result and audit/data failure semantics. Controlled failpoints need specific approval. A single-node set does not prove multi-node failover durability.

## Reporting and acceptance

Record exact command/source hashes, fixture/provider status, DB/process ownership, pass/fail/skip counts, logs, cleanup receipts, retained artifacts and blocked checks. Separate mocked, pure synthetic, native Mongo, HTTP, browser and live/sandbox provider evidence. Never call skipped or unexecuted coverage passed. Do not weaken existing assertions.
