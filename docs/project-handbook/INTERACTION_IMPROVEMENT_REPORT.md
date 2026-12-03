# EduNex — Functional Interaction Improvement Report

Prepared: 25 November 2026 (Asia/Karachi).
Status: Frontend implementation and production build complete; browser/end-to-end acceptance NOT established.

## Scope and preservation

This package extends existing frontend controls using authorized returned records and current routes/APIs. It does not activate tenancy/subscriptions or modify backend, database, login, registration, authentication, payment behavior, API contracts or roles.

Twelve existing source files changed. One new dependency-free frontend utility was created. This report is one new documentation file. Existing reports and protected governance evidence are preserved.

## Interaction inventory

Evidence below is source inspection, not live browser execution.

| Component / area | Previous behavior inspected | Implemented behavior or preserved capability | Data / functionality boundary |
|---|---|---|---|
| Shared metrics | Informational Stat cards | Optional native Link drill-down with accessible name, real value and focus state | Only supplied existing route; informational metrics remain non-clickable |
| Student overview | Existing actual enrollment/completion/hours/activity data | Metric links and actual certificate count | Existing learning/insights APIs and completion rules unchanged |
| My Learning | Status pills and learning cards | Multi-term title/category/instructor search, combined category/instructor/status filters, title/progress/recent sorting, clear filters and result count | Client-side filtering over returned own enrollments; no new API |
| Course cards | Existing details/player/preview/enrollment actions | Preserved unchanged in this package | No fictional enrollment or progress changes |
| Instructor course list | Assigned-course rows | Search, status filter, title/status sort and counts | Returned assigned courses only; existing editor and permission checks preserved |
| Instructor metrics | Existing counts | Course/status/student drill-downs | Drafts metric links to drafts-plus-rejected filter matching existing metric |
| Instructor roster | Existing course selection and rows | Search name, progress filter, combined course selection, reset/count and omitted-field-aware progress/quiz rendering | No extra student data; visited zero-completion students classify as in progress |
| Admin overview | Existing actual aggregate cards | Student/instructor/course/learning/demo-history navigation | Financial calculations unchanged; no subscription metrics invented |
| Admin directory | Existing server search/role filter and edit/access actions | Additional loaded-result status filter, clear/reset and explicit returned-list count | Status is local; existing server q/role request and mutations unchanged |
| Admin access feedback | Earlier success could remain after a later attempt | Clear old success before submission; new success remains inside successful API callback | No change to access policy or API payload |
| Global discovery | Existing debounced results, categories, recent queries and navigation | Clear search resets query/category/external-search UI and returns focus to input | Existing discovery APIs/permissions; no fabricated results |
| Catalog | Existing server facets, sorting, search and pagination | Visible removable active filters and Clear all; focus returns to input after removal | Same existing catalog request; no extra backend filter contract |
| Marketing workflows | Labeled conceptual steps | Select/focus each existing explanatory step with pressed state and live selection feedback | Local explanation only; no real course creation, completion or publication |
| Feature/pricing/FAQ pages | Real feature filters, explanatory durations and native disclosures | Preserved | No subscription checkout or invented pricing |
| Course details / player | Existing curriculum, previews, enrollment, progress, quizzes and resources | Preserved | Access and learning mutations unchanged; no fake progress |
| Notifications | Existing own updates and mark-all-read API | Search, read/unread filter, loaded-list counts, pending text and success only after API completion | Same own-user endpoints; no invented notification target links |
| Assignments | Existing browser-local create/submission/grading preview | Preserved; not presented as a server-backed assessment service | No persistence/integration rewrite |
| Calendar | Existing Month/Week/Day, event details and reminders | Preserved | Browser-local preview limitations remain |
| Certificates | Existing preview, PDF, share and public verification | Preserved | No altered issuance/eligibility |
| Profile/settings | Existing own-profile and browser preferences | Profile function body preserved | No authentication or account behavior changes |

## Exact source inventory and SHA-256 comparison

| Path | Before SHA-256 | After SHA-256 |
|---|---|---|
| src/utils/listFilters.js | NEW | 12facb7dc9a0a0ea4d8e911780674b9ce4d564fd039f32ccb8225651cc4b8a77 |
| src/common.jsx | 868694ae2f477e7fb3c70286664818b05937d43a3356a0f69b0ba096f8493a8f | 10cfee7e4809336f6a1a67b19589b00210c629ea718e5bbe38a27b72f2ca1f72 |
| src/pages/student/Overview.jsx | 99559722ccf959ddb7a3e53410363f7b3cc74fc1747c70c0201a51c76542c922 | f18dad668538bd38bf392c8a486b88454dd3d81722c0d56140c90bb5cd6e56b1 |
| src/pages/instructor/Studio.jsx | 8d4c13c1f45541220d3c52a66f0a0b46583e6b112244f728c9adef0513ddabea | 5add3a2a12a0a757d686c00d1b8575e6b00bf5f2e5dde1938ad0e6cc521f69fb |
| src/pages/instructor/InstructorOverview.jsx | 744c3ba2225bdf5fa8621169cc12085992cfff711a790a312b336edd8939d399 | cb2cafe2940b65bf632afee842078c540e9395103ba2e9d958374cadbf15e047 |
| src/pages/admin/Reports.jsx | 4699f63d69f11d0fd6a75d9fc7fae6917acbe98e514b743b2ce33dc242b7b4d1 | 92ebb3af77fbd737cfb89dd907bc60ae0482bd1115ead778283b012df9429ed9 |
| src/pages/admin/UsersAdmin.jsx | 861c1f7791dfc5fef75fd8b977289704efb40c4db391b6a3c465a8f067cdc23b | 26fc0d2b40a0ad6a2e601c70d7ebc35d96fd077e5b3188efe7927e398bff842a |
| src/components/layout/DiscoveryPalette.jsx | 952ad8fedf65b8653929c23944355e03dbb39f67e35c68a28272d9cee2503b38 | aefcb5687028c66af96e8a81e5c28bf875886efb95e65616f38461f23103118d |
| src/pages/student/Profile.jsx | 2a96e9ab915da27fbf1d64ddc6df64dc94050f36ee0c7114d6899a570371edd2 | ed9a5d7bb36075e640840b7784ec0ed983ac4049079e58bfa6413594ffd38104 |
| src/pages/public/Explore.jsx | 6769ba0dff75c77526244026837112e4e3d1eff496297cc6d9c7f7d671fdec45 | 8a8248d1d293d961dc3b2686137ebc702c7c581803cac44f0703f4beb26af61b |
| src/pages/public/saas/SaasLanding.jsx | 8e7f54b0b05a808a1f31d761a99c86b28c627498ae79885180b0e86bfe575d29 | 81d027419fc510aa48fa3325cab182882716315309f36c22963b7c070fb668d1 |
| src/styles/product.css | df079ee6db82d898286594d007f55ac70f4fe2051abd9dfc30763e02e1ffc090 | ab4463dd81ba6123a94b21fae42b547da8460296e2af04f0ef2168e97ab84625 |
| src/styles/saas-marketing.css | e3545074a267b016e6c3816ceab59cc5b68dd6596a2ea6a786dea9b9dbf197ec | 15b365aa5b6fa59001ba03a111e37fe1c325a80e58c8ef7dee47873156ec7449 |

The new report itself is not included in a self-referential hash table. Original P2-A1 SHA manifests were not regenerated.

## Implementation details

- src/utils/listFilters.js normalizes Unicode compatibility forms and case, matches every query term across supplied text fields, ignores missing/object/non-finite values and never mutates source records.
- ListControls reuses native labeled search/select/button controls with a polite actual-result count.
- Filters combine; status selection preserves other My Learning filters.
- Metrics use Links only where a real existing relevant destination exists.
- New actions retain visible focus and current theme tokens. Clear/remove controls return focus to their existing search inputs.
- Reduced-motion CSS applies to new hover/selection feedback. No motion library, external asset or provider was added.
- All original marketing workflow text remains present. Selection highlights an explanation; the conceptual label remains visible.
- No new toast framework was introduced. Existing inline errors/loading/empty states remain; notification/admin-access success feedback follows existing successful operations.

## Verification actually executed

| Check | Actual result | Limit |
|---|---|---|
| New pure text-matching tests | 8 passed, 0 failed, 0 skipped | Pure utility tests, not React event/browser tests |
| Final npm run build | Exit 0; 2236 modules transformed | Compilation/bundling, not runtime compatibility |
| Bundle warning | Chunk over 500 kB remains | No unsupported performance claim |
| Prepared-source comparison | All inspected non-CSS changes match reviewed patch | Static comparison only |
| Existing API call-expression comparison | Unchanged in modified existing JSX files | Not a full API or permission regression test |
| Profile/settings function comparison | Unchanged body | No live account interaction |
| Course editor/quiz code comparison | Existing tail from QuestionEditor onward unchanged | No live authoring run |
| Approved homepage headline and CTA | Preserved | No browser navigation performed |
| Existing baseline preservation | 274 of 286 pre-existing files unchanged; 12 intentionally changed; none removed | Inventory excludes secrets/build/dependencies/raw data |

Pure tests cover empty search, case/whitespace, terms across fields, nonmatching queries, absent/private fields, full-width Unicode, Urdu text and immutable numeric-field matching.

The initial test-runner discovery attempts were blocked by sandbox lstat restrictions on the owned temporary path, before assertions ran. The identical test module subsequently ran with the approved per-command sandbox override; assertions were not changed or removed. A source transport quoting error also stopped an early write before that file changed; safe UTF-8 transport and baseline verification were used to complete it.

## Checks NOT executed

- No browser navigation, screenshots, console/runtime inspection or measured overflow.
- No actual viewport runs at 320/360/375/390/768/1024/1280/1440/1920px.
- No real keyboard, screen-reader, 200% zoom or rendered contrast acceptance.
- No database/HTTP/auth/payment/AI/YouTube/SMTP regression suite.
- No live accounts, tokens, sessions, provider keys or customer records accessed.
- No Playwright installation/retry or existing service restart.
- No deployment.

Earlier source-reviewed responsive/focus fixes remain. Native labels, pressed states, responsive wrapping and reduced-motion rules are implementation evidence, not WCAG conformance.

## Remaining limitations and risks

- List filters operate on authorized records returned by existing endpoints; they do not claim to search an entire database. Admin status counts explicitly describe the returned list.
- Missing record fields cannot be searched. Progress/assessment omission is not converted into invented zero-valued data.
- Existing global-search result categories remain limited to server support.
- Admin/Instructor analytics retain existing fixed ranges where no supported date-range data contract exists.
- Assignments, calendar/messages and other browser-preview features do not become shared server services.
- Notifications without trusted target metadata remain readable/searchable; no URL is inferred from message text.
- Finance classification M2 remains open; navigation/wording does not certify verified live collections.
- H1/H2 remain OPEN. P1-C stays stopped; P2-A1 remains protected synthetic/unintegrated. No new roles/grants, approval integration, tenant activation or subscription purchasing was implemented.
- A complete every-button/every-route runtime acceptance cannot be claimed from eight utility tests and a successful build.

## Recovery and rollback

Verified original copies of the 12 modified source files are retained at:
C:\Users\ALAMPC~1\AppData\Local\Temp\edunex-interactions-8bb82faa6446426cb19d5b787257414a

The pure test module and execution evidence belong to that private package, not the application test suite.

Before rollback, compare current source with the after hashes above. Reverse only this package's owned hunks against the verified originals, preserving subsequent user changes. Remove the new helper only after reverting its imports and checking its current hash. No destructive Git operations, whole-file restore over newer work, database operations or service termination.

An old dist binary snapshot was not captured; source rollback needs a separately applicable authorized rebuild. Do not claim instant artifact recovery from hashes alone.

## Owner handoff

Source implementation is complete within the frontend package. Review the new interactions using the existing LMS when appropriate. Browser/end-to-end verification remains a separate uncompleted evidence category. No further scope or production rollout is implied.
