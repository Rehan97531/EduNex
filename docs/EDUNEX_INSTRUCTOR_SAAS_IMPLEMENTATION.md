# EduNex Instructor SaaS — Implementation aur Staging Verification

Date: 23 November 2026
Status: Source implementation aur isolated synthetic staging verification complete; real-data migration, actual Stripe checkout aur production rollout pending.

## 1. Kya implement hua

- Public home par instructor plans/sign-up entry; existing Explore Courses, public course URLs aur login links preserve hain.
- /instructor-plans: database-backed approved test-plan cards, existing identity se pending academy preparation aur test checkout.
- /saas-admin: explicit platform-grant protected dashboard; academy/owner-name search, subscription-status filtering, current/past subscription records, academy-wise invoices aur observed provider-event history.
- Plans ke naye immutable versions approved existing Stripe test Price ID se publish hote hain. Production pricing ya default quotas seed nahi hue. Is MVP mein enforced/configurable entitlement courses hai; unsupported entitlements publish nahi ho sakte.
- My Academies mein academy courses, reused course editor, academy-name settings, team read view, enrolled-student progress, Course Sales, subscription state aur paginated invoice history.
- Sign-in aur Workspace links verified platform grants/membership ke destination use karte hain. Existing global admin role automatic Platform Super Admin nahi banta.
- New academy courses draft/private aur marketplace-unlisted start hote hain. Explicit publish direct public course page/previews enable karta hai; central marketplace listing automatically enable nahi hoti.
- Existing instructor/assistant assignment checks preserve hain. Academy editor arbitrary instructor reassignment offer nahi karta; existing assigned memberships authorize access.
- Published course edits curriculum IDs aur certificate requirements preserve karte hain.
- Newly published academy courses existing video-discovery job engine use karte hain; new recommendation jobs canonical course se tenant association lete hain.
- Curriculum cache keys academy scope, title aur description separate rakhte hain. Academy course-outline generation editable templates/starter output use karti hai; unapproved academy AI spending enable nahi ki gayi. Existing legacy AI Tutor/provider behavior preserve hai.

## 2. Payment flows aur boundaries

### A — Instructor subscription

SaaS billing course orders se alag saasCheckouts, tenantSubscriptions, subscriptionEvents aur saasInvoices use karti hai.

1. Verified existing account pending academy aur owner membership prepare karta hai; global role change nahi hota.
2. Approved, published test-plan version ka provider Price amount/currency/interval verify hota hai.
3. Per-academy checkout lease, durable attempts aur provider idempotency key duplicate checkout se protect karte hain. Expired sessions fresh attempt le sakte hain; completed checkout ko success redirect se activate nahi kiya jata.
4. Separate raw-body SaaS webhook Stripe SDK se signature verify karta hai. Sirf test-environment events allowed hain.
5. Current provider subscription, checkout link, owner/academy metadata, selected Price aur initial paid invoice verify hone par academy pending se active hoti hai.
6. Duplicate event IDs/hash retries, reconciliation lease aur fresh provider-state retrieval out-of-order delivery ko handle karte hain.
7. Invoice/event history approved academy mapping par persist hoti hai. Applied event ka observedState reconciliation ke waqt current provider state hai; ise old event payload ka historical state claim nahi kiya jata.
8. Existing subscription ka agreed-price snapshot preserve hota hai. Existing subscription replace/upgrade karne ke liye reviewed billing flow chahiye; overlapping subscription creation refused hai.

### B — Student course purchase

Existing one-time course checkout, verified fulfillment, enrollment, player aur refund rules reuse hue.

- New academy order checkout ke waqt canonical course se tenantId leta hai.
- Fulfillment stored order/course association aur original amount/currency/session/environment checks verify karta hai.
- Duplicate paid events enrollment duplicate nahi banate.
- Instructor sales view verified paid/refunded orders aur buyer name minimum projection dikhata hai; doosri academy ka data accessible nahi.
- Partial refunds refunded amount update karte hain; full verified refund existing payment-source access revoke karta hai. Full refund retries idempotent hain.
- Demo payments real course sales, SaaS invoices aur subscription totals mein include nahi.
- Test academy courses live student payments accept nahi kar sakte.
- Subscription invoices ke totals gross verified paid invoice amounts hain; net profit, payouts, commission ya subscription-refund-adjusted revenue ka claim nahi.

### Approved grace behavior

Exactly **14 calendar days** apply hote hain. Verified past-due billing-period start se grace calculate hoti hai. Grace ke baad course/business growth aur new enrollment acquisition restricted hain. Existing enrolled students ka player, learning evidence aur certificate access billing expiry ki wajah se automatically revoke nahi hota. Explicit course-payment full refund ka existing access-revocation rule alag hai.

## 3. Security integration

- Existing createTenantResolver, immutable TenantContext aur membership permission policy reuse hui.
- New academy course, settings, invoices, students aur sales queries server-resolved academy scope use karti hain.
- Assigned instructors sirf assigned course progress dekhte hain. Sales/billing ko separate permissions chahiye.
- Legacy /admin aur /studio operations request-local boundary se new academy course/assets aur course-linked learning/payment records exclude karte hain. Native find/update/count/distinct/aggregate lookups/facets aur individual bulk operations scope hote hain.
- Public catalog list/detail ko explicit visibility boundary mili; legacy public courses retain hain.
- Course attachments aur download asset lookups matching tenant association verify karte hain.
- Platform finance access private student conversations, quiz answers ya learning content return nahi karta.
- Privileged platform access checks aur new administrative mutations audit records likhte hain.
- No platform grant was created, changed or revoked in either LMS source database. Test grant sirf disposable synthetic database mein tha.

Ye complete application security certification nahi. New private modules ko future mein bhi verified membership/scoped queries use karni hongi; raw native collection access ko permission boundary samajhna theek nahi.

## 4. API additions

| Method | Endpoint | Protection |
|---|---|---|
| GET | /api/saas/plans | Published test-plan public DTO |
| GET | /api/saas/session | Verified identity; explicit grant/membership destination |
| GET / POST | /api/saas/onboarding | Own academy only; verified account |
| POST | /api/saas/checkout | Verified academy owner; approved test plan/provider checks |
| GET | /api/saas/platform/academies | platform.academies.read |
| GET | /api/saas/platform/finance | platform.finance.read; optional academy filter and pagination |
| POST | /api/saas/platform/plans | platform.plans.manage; immutable approved test version |
| PATCH | /api/saas/academy/:academyId/settings | academy.settings |
| GET | /api/saas/academy/:academyId/sales | payments.read; own academy |
| GET | /api/saas/academy/:academyId/students | students.progress.read; course assignment where applicable |
| GET | /api/saas/academy/:academyId/invoices | billing.manage |
| GET | /api/saas/academy/:academyId/instructors | courses.read; scoped membership directory |
| POST | /api/saas/academy/:academyId/curriculum-template | courses.create; subscription growth policy |
| POST | /api/saas/academy/:academyId/assets | assets.upload; course/academy ownership |
| POST | /api/saas/academy/:academyId/courses | courses.create; serialized quota/growth checks |
| GET / PUT | /api/saas/academy/:academyId/courses/:courseId | courses.edit and assigned-course rule |
| POST | /api/saas/academy/:academyId/courses/:courseId/status | courses.publish; reviewed transition/content checks |
| POST | /api/webhooks/saas-stripe | Raw body, signature, provider mapping and test environment |

Existing /api/academies read endpoints aur legacy LMS routes retain hue. Student course checkout/refund endpoints apne existing URLs par hain.

## 5. Database/source impact

Existing academy schema definitions extend hui; automatic collection/index creation disabled hi hai. SaaSCheckout aur SubscriptionInvoice definitions add hui. Source schema definitions update karna live schema/data migration nahi hai.

Runtime SaaS writes intended collections:
- tenants, tenantMemberships, saasPlans
- tenantSubscriptions, subscriptionEvents, tenantAuditLogs
- saasCheckouts, saasInvoices
- courses/assets, aur canonical tenant-associated new orders/enrollments/recommendation jobs

Global accounts recreate nahi hue. Existing IDs, URLs, historical payments aur learning evidence ke liye live backfill nahi hua. No indexes/migrations were applied to an LMS source database.

## 6. Snapshot aur preservation verification

Private pre-implementation snapshot:
C:/Users/ALAM PC/AppData/Local/EduNexBackups/2026-11-23_18-09-16_fb2dd17c

157 eligible working files aur one-commit Git history bundle snapshot mein hain. Credential-bearing .env.example, ignored .env/private Mongo files, dependencies/build output aur Git config/hooks snapshot se exclude hue the.

Snapshot file SHA-256 integrity rechecked hui; koi snapshot file corrupt/missing nahi mili. Current source differences is implementation ke affected files hain; original working tree reset, cleanup, checkout ya overwrite nahi hua. Pre-existing deleted files restore/delete nahi kiye gaye.

Source-change manifest:
C:/Users/ALAM PC/OneDrive/Documents/first app/edunex-saas-change-manifest.json

## 7. Migration dry run — verified aur pending

**Real-data migration/backfill apply nahi hua.**

Authoritative source abhi unresolved hai: configured MongoDB vs purani cleanly-stopped .edunex-data. Is task mein un datasets ko map, seed, merge ya migrate nahi kiya. Unka consistent backup/isolated restore abhi verified nahi; pehle source confirmation aur suitable backup tooling/procedure chahiye.

Pure read-only rehearsal module explicit reviewedCourseIds accept karta hai. ownerId/instructorId sirf ownership evidence hain. Global identities/personal learning ko blanket academy assignment nahi milta.

Synthetic rehearsal:
- 4 courses: 2 new academy courses aur 2 synthetic legacy courses.
- Reviewed legacy course aur valid enrollment ke liye 2 proposed associations.
- 5 review flags: missing nested lesson, unreviewed legacy ownership, orphan order course, missing course association, shared asset.
- Invalid lesson/account references proposed association se quarantine hote hain.
- Existing nested lesson IDs, enrollment progress/quiz-attempt/certificate fields read-only compare mein unchanged rahe.
- applied = false; academy name/slug, owner account aur platform operator unset hain.

Full synthetic JSON evidence:
C:/Users/ALAM PC/OneDrive/Documents/first app/edunex-synthetic-mapping-rehearsal.json

Neeche counts synthetic rehearsal ke specific checkpoint ke hain; real LMS counts ya final test-suite counts nahi:

| Collection | Synthetic count |
|---|---:|
| assets | 1 |
| courses | 4 |
| courseVideoAssignments | 1 |
| demoPayments | 1 |
| enrollments | 2 |
| lessonVideoRecommendations | 1 |
| limits | 1 |
| notifications | 2 |
| orders | 2 |
| platformGrants | 1 |
| saasCheckouts | 4 |
| saasInvoices | 2 |
| saasPlans | 1 |
| subscriptionEvents | 7 |
| tenantAuditLogs | 13 |
| tenantMemberships | 2 |
| tenants | 2 |
| tenantSubscriptions | 2 |
| users | 7 |

### Required migration approval package

Owner ko authoritative source, legacy academy name/slug, accountable existing owner, named platform operator aur explicit reviewed course cohort approve karna hai. Uske baad:
1. Supported consistent backup aur separate restore verify.
2. Counts plus representative reference/hash comparison.
3. Additive manifest with original tenant-field presence/value per record.
4. Guarded compare-and-set backfill; no ID regeneration or old payment-event replay.
5. Shared assets, missing references aur unknown ownership quarantine/review.
6. Separate approval before applying any manifest to live data.

### Rollback

Abhi data rollback required nahi kyunki source datasets migrate nahi hue. Code recovery ke liye verified snapshot ko separate review folder mein use karke sirf is increment ke affected files selectively restore karein; git reset/clean ya whole-folder overwrite na karein. New source files remove karne se pehle review karein.

Future additive migration rollback sirf apne manifest ke unchanged additions reverse kare; concurrent learning/payment writes aur original IDs ko touch na kare. Subscription/provider events ko blindly replay na kare. Staging cleanup exact verified isolated destination tak limited ho.

## 8. Tests aur results

- Complete backend suite: **69 passed, 0 failed, 0 skipped**.
- Ismein original/foundation regressions aur 14 new SaaS integration tests hain.
- Test databases new random local edunex_test_* names use karte hain; guarded cleanup sirf apne databases drop karti hai.
- Existing test harness ne disposable databases mein synthetic fixtures seed kiye. npm run local ya standalone live seed command nahi chalaya.
- Stripe SDK signatures actual verification function se check hui; provider retrieval/session/price/invoice responses injected fixtures hain. Actual external Stripe checkout, charge, refund ya subscription payment execute nahi hua.
- Legacy auth/reset/verification, catalog, free enrollment, paid fulfillment, progress, quizzes, certificates, Tutor providers, video discovery/assignments, downloads-related access contracts aur academy repository regressions passed.
- SaaS cases: explicit platform grant destination, ordinary-role denial, two-academy isolation, immutable test plans, pending onboarding, paid-invoice activation, retry/duplicate/out-of-order events, correct instructor sale, signed partial/full refunds, expiry continuity, private asset references, assigned instructor progress, configuration fail-closed aur owner-name/billing-history search.
- Initial boundary implementation ne 3 legacy bulk-video regressions introduce kiye. Individually scoped bulk operations se fix hua; complete final suite passed.
- Production frontend build: **passed**. Existing >500 kB chunk warning remains.
- Server syntax checks completed; no syntax errors.
- Browser-based responsive/accessibility/end-to-end hosted Stripe UI testing performed nahi hui; production UI acceptance pending hai.

Test evidence:
C:/Users/ALAM PC/OneDrive/Documents/first app/edunex-saas-test-results.txt

## 9. Current configuration aur approvals

Existing Stripe readiness check current .env ke saath null return karta hai. Test-key/signing-secret shapes present hone se usable provider configuration prove nahi hoti. Values ya credentials report mein nahi hain. Environment/configuration edit nahi hui. SaaS checkout is state mein fail closed karta hai.

Pending:
1. Actual usable Stripe test configuration aur approved existing test Price IDs; external webhook delivery/checkout verification.
2. Named platform operator account, permission set, approval reference, grant expiry/recovery/revocation procedure. No automatic promotion.
3. Approved plan versions aur courses quota. Trial policy, additional quotas, academy AI budgets, plan retirement/change/upgrade/downgrade lifecycle later reviewed increments hain.
4. Authoritative legacy source, verified consistent backup/restore, academy identity/owner aur reviewed ownership manifest.
5. Browser/mobile/accessibility QA and staging-to-production review.
6. Payment recipient, production routing, commission, settlement/payout and production subscription commercial policies remain unimplemented/unapproved as requested.

Current onboarding MVP ek owner identity ke liye ek new academy prepare karta hai; existing multi-academy memberships read/authorize ho sakti hain. Team invitation/reassignment write workflows, full branding/domain management, automated payouts aur central marketplace later scope hain.

High-volume legacy boundary queries currently tenant course IDs derive karti hain; approved tenant backfill/indexes aur bounded query/performance review production scale se pehle chahiye. Crash/timeout reconciliation aur broader security review bhi rollout gate hain.

## 10. Files created

- server/academy-course-access.js
- server/legacy-boundary.js
- server/legacy-mapping-dry-run.js
- server/saas-billing.js
- server/saas.js
- server/saas.test.js
- src/pages/academy/SaaS.jsx
- docs/EDUNEX_INSTRUCTOR_SAAS_IMPLEMENTATION.md

## 11. Existing files modified

- server/academies.js
- server/academy-entitlements.js
- server/academy-models.js
- server/app.js
- server/billing.js
- server/course-downloads.js
- server/courses.js
- server/curriculum-templates.js
- server/db.js
- server/learning.js
- server/tenant-foundation.test.js
- server/video-recommendations.js
- src/components/layout/Header.jsx
- src/context/AppContext.jsx
- src/layouts/WorkspaceLayout.jsx
- src/pages/academy/Academies.jsx
- src/pages/auth/Account.jsx
- src/pages/instructor/Studio.jsx
- src/pages/public/Landing.jsx
- src/routes/AppRoutes.jsx
- src/utils/routes.js

Build output ignored dist directory mein generate hua. Existing .env, package manifests/lockfile, dependencies aur existing documentation is increment ne change nahi ki.

## 12. Provider reference

Subscription billing-period parsing item-level current_period_start/current_period_end use karti hai, with legacy response fallback. Reference: [Stripe billing-period changelog](https://docs.stripe.com/changelog/basil/2025-03-31/deprecate-subscription-current-period-start-and-end).

Production readiness ka claim nahi: source implementation tested synthetic staging mein hai; actual source backup/restore, provider checkout, migration aur release approvals abhi pending hain.
