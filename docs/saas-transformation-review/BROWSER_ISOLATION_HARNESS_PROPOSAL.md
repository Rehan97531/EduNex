# EduNex — Browser Isolation Harness Technical Proposal

Date: 24 November 2026 (Asia/Karachi).
Project: `C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms`.
Status: documentation/investigation only. No browser, preview, test, service, installation, application API/database/account/provider interaction or configuration change is authorized by this proposal.

## 1. Recommendation and current blocker

Recommend a **separate, version-pinned Playwright harness outside the EduNex repository**, using a new owned browser process, fresh non-persistent contexts, pre-navigation default-deny routing, in-memory synthetic API responses and an owned static preview serving verified build artifacts. Never use the existing LMS launcher, API process, development proxy, real sessions or normal browser profiles.

This requires separate approval for harness files, exact package/browser versions, any package/browser download, process lifecycle and synthetic tests. Supported bundled-runtime repair is an alternative, but feasibility is unknown; do not patch bundled tools or build a custom protocol bypass under this authorization.

Application-context routing is not full OS/network isolation. If zero external packets from the entire browser process is required, also require a separately approved, independently verified process/VM egress boundary. Without it, whole-process containment is unknown and the strict test must remain blocked rather than downgrade its guarantee.

H1/H2 remain OPEN. Protected P2-A1 stays synthetic/unintegrated. Frontend fixture success would not remediate those findings, activate SaaS or certify production security.

## 2. Existing environment — verified versus unknown

Read-only methods: existing report/manifest review, package/standard-directory presence checks, Node/npm version commands, executable file-version metadata, bundled browser capability documentation and official technical documentation. No browser executable, port listener, test runner, application or service was launched. Official documentation retrieval is research, not an EduNex/backend/email/payment/provider transaction.

| Item | Observed finding | Limit |
|---|---|---|
| Node/npm | Node v24.22.3; npm11.19.1 under Program Files/nodejs | Existing tools; no harness compatibility execution |
| Project | React/Vite/Express/Mongoose and existing build/dev scripts | Preserve project source/package/lock/configuration |
| Chrome | `C:/Program Files (x86)/Google/Chrome/Application/chrome.exe`, file/product version158.0.8127.36 | File presence/version only; no browser/profile opened; automation compatibility unknown |
| Edge | `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`, product version157.0.4341.60 | Same limit; enterprise policy not inspected |
| Project automation packages | No package files for playwright, playwright-core, @playwright/test, puppeteer, puppeteer-core, selenium-webdriver | Unavailable in inspected project location, not proof about every machine directory |
| Other browser test packages | vitest, @vitest/browser, @axe-core/playwright absent in inspected project package locations | No additional framework assumed |
| Standard global Node roots | Listed automation packages absent under user npm/node_modules and Program Files nodejs/node_modules | Nonstandard installations remain unknown |
| Default managed browser cache | LOCALAPPDATA/ms-playwright absent | Alternate caches/environment overrides not inspected |
| Bundled Node REPL | Prior report records Playwright SyntaxError about './index.js' lacking default export and failed Puppeteer imports | Historical load errors, not rerun here; supported repair not established |
| Bundled Browser API | Documented browser/tab management and origin-scoped CDP; ordinary newContext/route/routeWebSocket/interception/incognito APIs not found in inspected catalogue | Not proof underlying browser products lack them; supported safe mechanism not established |
| CDP documentation | Requires navigation to intended origin before first CDP command | Does not establish pre-navigation interception; no speculative raw protocol use |
| Native Computer Use | Can control apps/screenshots in documented scope | Does not independently provide clean profile/network fixtures |
| Docker/Podman/VM | No Docker/Podman command resolved in inspected PATH; no daemon/VM/optional-feature queries | Availability/virtualization/network policy unknown |
| Built frontend | dist/index.html exists; previous completion/preservation/build evidence exists | No rebuild; verify artifact hashes before an authorized test |

Source risks: AppContext.jsx:26 automatically requests `/api/auth/me`; :33 invokes offline registration for a student. `src/services/courseDownloads.js:8–10` registers `/offline-worker.js`. A normal preview is not inherently synthetic-only. vite.config.js has a development `/api` proxy to the existing backend; npm run dev starts backend plus Vite and npm run local seeds. None is used here.

Original Phase1 implementation records and protected nine match existing hashes. Git status was inspected; pre-existing user changes remain, with no staging/reset/clean/checkout. The referenced blocked-verification report remains unchanged.

## 3. Documented capabilities, not successful local isolation

Playwright documents fresh browser contexts with separate cookies/cache and context-level routing that can be installed before application navigation. These are product capabilities, not a working local harness. [Browser](https://playwright.dev/docs/api/class-browser), [BrowserContext](https://playwright.dev/docs/api/class-browsercontext).

Service workers can bypass ordinary routing coverage; Playwright recommends serviceWorkers:'block' for interception-based testing. Native routes, not MSW/service-worker mocking, are therefore proposed. [Network](https://playwright.dev/docs/network), [service-worker limitations](https://playwright.dev/docs/service-workers).

WebSocket routing is separate; routed sockets need not contact a server. Never invoke connectToServer here. Required methods/version must be checked before app navigation, failing closed if unsupported. [WebSocketRoute](https://playwright.dev/docs/api/class-websocketroute).

Chrome/Edge channels are supported options, but enterprise policies can interfere. Prefer compatible managed Chromium for reproducibility if a separate download is approved. File presence alone is not launch/isolation evidence. [Browser support](https://playwright.dev/docs/browsers).

## 4. Proposed architecture and startup gate

```mermaid
flowchart LR
    A[Verified read-only dist artifact copy] --> S[Owned static loopback preview]
    B[Fresh browser context] --> G[Pre-navigation default-deny gate]
    G -->|allowlisted static GET/HEAD only| S
    G -->|known API contract| F[In-memory fulfillment; no transport]
    G -->|everything else| X[Abort, record, fail policy]
    B -. separately approved .-> E[Process or VM egress containment]
```

There is no path to app.js, real API ports, MongoDB, SMTP, Stripe, AI providers, YouTube or user browser profiles. Harness imports Node built-ins/approved automation packages only, never backend/test/seed modules or `.env`.

Future startup order, only after explicit authorization:

1. Verify pinned harness/browser/package versions, original source/artifact hashes and protected evidence. Abort on unknown provenance/drift.
2. Create an owned private run directory and read-only dist artifact copy; no source, environment, DB or browser-profile copying.
3. Establish approved whole-process egress containment first if required. Missing containment blocks that assurance level; no host-wide firewall or service changes are implied.
4. Atomically bind a new static listener to 127.0.0.1:0; record returned port/address and retain the server handle. Do not precheck/release a port then assume it stays free. Reject disallowed/reserved destinations under the approved policy.
5. Launch only a new owned browser process. Create fresh non-persistent contexts per scenario; no existing browser attachment/profile/storage import.
6. Install all routing, WebSocket denial, worker blocking, frame/popup/navigation containment and evidence listeners before first app page/navigation. Unknown capability or setup error aborts.
7. Run isolation preflight on a harness-controlled blank page, not EduNex. Only passing preflight permits app navigation.
8. Execute approved synthetic cases; retain actual evidence; finalize only owned contexts/browser/listener handles and verify project preservation.

No startup step was executed here.

## 5. Fresh identity/context model

Use a fresh context for anonymous/admin/instructor/student scenarios. Never load real cookies, browser history/password storage, saved authentication state or persistent user directories. Do not connectOverCDP to an existing browser. Fixture identities/resources use obviously fictional names and addresses such as fixture.invalid, never an email recipient.

Fixture login changes an in-memory current-user object for that context; `/api/auth/me` reads it. Closing context discards it. Student registration cannot choose admin privileges: privileged fixture identities come from test setup, not public form payloads. No real cookies, session, verification/reset token or credentials are issued. Fixture verification links point only to the owned origin.

Keep AppContext, Account/AuthRoute/dashboardFor untouched. The synthetic core is not imported from P2-A1. Fixture `syn-*` IDs are test labels, not proof of identity/authority. A real browser context must be empty before navigation; isolated port alone cannot isolate cookies because cookies are not port-scoped.

## 6. Default-deny network and synthetic API design

Allow transport to **one exact origin**: `http://127.0.0.1:<owned-port>`. Not all localhost, a host substring, suffix match or port range. Validate parsed scheme/host/port, method/path/resource type and redirects; deny other loopback services and ambiguous/encoded traversal.

- Permit only allowlisted static GET/HEAD requests and approved SPA document paths.
- Fulfill known `/api` method/path/query/body contracts directly from per-context fixture state. No upstream request is made.
- Unknown API/URL/resource/method/body fails explicitly and records a fixture gap. No blanket empty-success handler or exception fallback.
- Never call route.fetch for fixtures or use catch-all route.continue. Continuation is limited to proven static requests to the exact owned server. [Route API](https://playwright.dev/docs/api/class-route).
- No APIRequestContext, Node fetch/HTTP backend client, reverse proxy or provider SDK. A missed API interception hits the static server's deny/tripwire response, never forwarding.

Proposed fixture families, to be traced exactly from current source before implementation:

| UI | Synthetic response/state | Does not establish |
|---|---|---|
| GET /api/auth/me | Anonymous or minimum current-DTO fictional user/demo flag | Actual identity/session validity |
| Existing auth POST paths | Simulated login/student registration/verify/reset/resend/logout with owned-origin links | Real account/email/password/backend permission behavior |
| Catalog/stats/course/lesson/certificate reads | Fictional records and current DTO shapes, no remote media/thumbnail URLs | Actual catalog, certificate issuance or video availability |
| Studio/roster/admin/me learning/notifications | Minimal scenario-specific arrays/records or explicit denied/error response | Actual staff isolation, revenue or learning statistics |
| Everything else | Deny and stop relevant case until fixture scope is reviewed | No real fallback or provider test |

Test appropriate error/pending/success states without real credentials. Trace data contracts, do not flatten every response to success. Artifact metadata must label all role/course/financial-looking data synthetic. Do not read current user accounts to produce realistic fixtures or log passwords, cookie/authorization headers or token bodies.

## 7. Worker/frame/media/popup containment

- Block service workers at context creation and deny offline-worker.js. No MSW. Expected offline registration rejection is recorded as test-policy behavior; offline functionality is not certified. [Network guidance](https://playwright.dev/docs/network).
- Use context-wide routing for frames/new pages so popup first requests are covered before any popup-close action. Unexpected popups fail the case; closing one after it loads is not prevention.
- Deny external frames/media/fonts/images/provider scripts and unnecessary workers/downloads. No WebSocket server connection; mocked/closed routes only if supported and approved.
- Preview-response CSP is defense in depth: approved self-only scripts/styles/assets/connect; no external frames/objects, worker source or unintended form action; constrained base/frame ancestors. It lives in harness response headers, not app source/config. Preserve required local styling semantics.
- No permission prompts for camera/microphone/location/credentials are accepted. No real uploads or download reads; synthetic downloads only if separately in scope.
- HTTP routes/CSP do not prove blocking of WebRTC/UDP/DNS/browser telemetry/update/extension/proxy traffic. Whole-process assurance requires an approved independently verified OS/VM egress boundary. Browser launch flags alone are not a verified firewall.

For negative controls use only owned synthetic canary destinations, never real providers or existing backend ports. Distinguish intended-and-blocked requests from escaped transmissions; zero external transmission needs corresponding evidence.

## 8. Owned static preview and ports

Use Node HTTP/fs/path built-ins in the separate harness, serving a verified read-only dist copy. Do not import Express app, load Vite config, use npm dev/local/start or invoke a backend/seed module. No production artifact rebuild is assumed authorized by this proposal.

Node supports OS-assigned port0 and reporting the actual bound address; retain that handle to avoid reservation races. [Node v24 net server](https://nodejs.org/docs/latest-v24.x/api/net.html). Bind only 127.0.0.1, not 0.0.0.0. Validate Host and exact origin; no proxy environment forwarding.

Serve exact manifest files with correct MIME; no listings/writes/symlink escape/source maps exposing source/secrets or raw path joining. Bound request sizes/timeouts. SPA fallback applies only to approved document paths; unknown assets/API/control paths must not return index.html. `/api` is an independent deny tripwire that fails a run if interceptor fulfillment was missed. Prefer direct handle shutdown over an HTTP control endpoint.

An optional second newly bound canary listener, in the same owned harness process, needs explicit approval. It receives fictional probes only. Test that origin policy blocks it before network, but never use a real service port as a canary. A CSP-only rejection must not be miscounted as proof routing works; preflight must identify which control made the decision. No listener/port bind occurs now.

## 9. Genuine evidence and responsive verification

Future evidence must come from the actual isolated browser, not generated mockups. Record run ID, artifact/source hashes, browser/package revisions, fixture version, route, viewport, theme, scenario and timestamp beside each unedited PNG. Capture relevant console messages, uncaught page errors, request decisions, synthetic response classifications and owned static-server logs. Screenshots alone do not establish network containment. Compare browser routing evidence with server/canary observations; record blocked attempts separately from successful fixture responses and unexpected escapes.

Use 360px, 768px, 1280px and 1920px viewport widths with documented heights, in both actual application themes. The existing application uses stored theme state: color-scheme emulation alone does not demonstrate its theme switch. Exercise the existing theme control, or initialize only the fresh context's synthetic local storage with documented fixture values. Test menus, footer links, headings, card wrapping, tables, overflow, errors and loading/empty states.

Test keyboard order, visible focus, Enter/Space activation, mobile-menu Escape behavior where supported, and reduced-motion preferences. Actual 200% browser zoom needs a verified browser-supported control and evidence of zoom/reflow. Device scale factor 2 is HiDPI, reduced viewport width is a different test, and pinch scaling or CSS transforms must not be reported as browser zoom. If genuine zoom cannot be controlled or verified, label that check blocked.

Playwright documents screenshot capture and emulation capabilities; these have not been exercised locally in this investigation. [Screenshots](https://playwright.dev/docs/screenshots), [Emulation](https://playwright.dev/docs/emulation). Local traces may help debugging but can retain DOM, request and fixture details; collect only approved data, sanitize sensitive values, restrict access and never upload traces to an external viewer. [Trace Viewer](https://playwright.dev/docs/trace-viewer).

Use fictional fixture identities only. Do not record real cookies, tokens, passwords, email addresses or authorization headers. Even synthetic passwords should be omitted from logs. Preserve failed and blocked cases with truthful counts. No screenshots, browser logs or successful isolation evidence were produced by this proposal task.

## 10. Alternatives and limitations

| Approach | Current status | Assessment |
| --- | --- | --- |
| Separate pinned Playwright harness with matching managed Chromium | Package and default managed-browser cache not found at inspected locations | Recommended future approach, subject to installation, browser-download, process and network-boundary approval. Documented routing is not locally validated isolation. |
| Playwright using installed Chrome/Edge channel | Browser executables found; Playwright package absent | Avoids one browser download but exact compatibility, enterprise policy, extensions and background traffic remain unverified. Requires its own isolation preflight. |
| Repair/provision the supported bundled browser runtime | Prior import failure retained; supported API lacks verified required pre-navigation controls | Request supported runtime capabilities from its provider. Do not patch the bundled shim or assume raw CDP makes it safe. |
| Puppeteer | Not found in inspected project/global locations | Official request interception exists, but service-worker, popup, WebSocket and process containment would need a separate capability review and tests. Not an approved installation. |
| Selenium with WebDriver BiDi | Package not found; driver availability not established | Official network interception exists. Exact driver/browser versions and complete containment would require validation; more moving parts for this bounded package. |
| Native UI automation or manual browser use | UI control is available conceptually | Useful for visual inspection after a network boundary is established; insufficient alone for fresh-profile assurance and pre-navigation default-deny fixtures. |
| Disposable VM plus pinned automation | VM/container runtime availability unknown | Stronger independent egress boundary if correctly configured; greater setup cost and separate administrative/configuration approval. |
| Static source/route-contract inspection only | Existing evidence available | Safe fallback but cannot satisfy responsive rendering, keyboard, screenshots or actual browser-traffic acceptance. |

Primary references: [Puppeteer interception](https://pptr.dev/guides/network-interception), [Selenium BiDi network](https://www.selenium.dev/documentation/webdriver/bidi/w3c/network/). These references establish vendor-documented options, not local successful operation. Browser enterprise policies may affect automation. [Playwright browsers](https://playwright.dev/docs/browsers).

## 11. Exact proposed future files, dependencies and installation

No existing application, package, lockfile, Vite, environment, backend, governance or evidence file needs modification for the recommended architecture. This proposal is the only file created now.

Proposed external location, not created now:
`C:/Users/ALAM PC/AppData/Local/EduNexVerification/phase1-browser-harness/`

| Future harness path | Responsibility |
| --- | --- |
| package.json | Private package, exact reviewed automation version and bounded commands; no real-provider SDKs. |
| package-lock.json | Reproducible reviewed dependency resolution and integrity evidence. |
| run-policy.json | Allowed artifact/output roots, artifact hashes, fixture version, exact route/origin rules and required capabilities; no credentials. |
| src/run.mjs | Capability gates, owned lifecycle and failure finalization. |
| src/serve-static.mjs | Owned loopback static server, path/Host validation and API tripwire. |
| src/network-policy.mjs | Pre-navigation context routing, default deny, WebSocket containment and redacted decision ledger. |
| src/fixtures.mjs | Method/path/query/body-specific synthetic API state and safe response DTOs. |
| src/isolation-preflight.mjs | Controlled negative probes and proof collection before application navigation. |
| src/verify-ui.mjs | Approved UI/route/theme/responsive/accessibility scenarios. |
| src/evidence.mjs | Genuine screenshots, local logs, hashes and run metadata. |
| tests/policy.test.mjs | Pure policy/parser decisions and containment cases. |
| tests/fixtures.test.mjs | Fixture contracts, state and no-forwarding assertions. |
| README.md | Exact setup, execution, evidence limitations, ownership and rollback instructions. |
| results/<runId>/ | Generated owned ledgers, reports, screenshots and approved local traces. |

An exact Playwright version and matching browser revision are intentionally not invented or selected here. Owner approval should cover reviewed versions, registry/browser-download origins, integrity checks, package lifecycle effects and whether a managed browser or installed channel is used. Node built-ins can provide orchestration/unit assertions; a second runner is not inherently required. Do not install dependencies into the LMS or change its lockfile. Do not use a floating version or download a tool implicitly during execution.

An offline execution stage should be separate from any approved installation/download stage. If a VM or OS-level egress control is necessary, list its exact additional configuration artifacts and administrative effects for separate approval before creating or changing them. This document does not approve host-wide firewall edits, a proxy, container installation, browser repair or a new automation plugin.

## 12. Security/privacy risks and acceptance matrix

| Risk or requirement | Future positive evidence | Negative evidence / failure rule |
| --- | --- | --- |
| Fresh identity boundary | New owned browser process and nonpersistent contexts with no imported state | Reject real profile paths, remote attachment, storageState, existing cookies or real identities. |
| Pre-navigation default deny | Route/socket/worker gates installed before any app page; controlled preflight succeeds | Any missing capability, late registration or unhandled request blocks application verification. |
| API isolation | Every requested fixture matches explicit method/path/shape and is locally fulfilled | Unknown API fails; no fetch/continue/fallback/proxy to any LMS backend. Server API tripwire must remain untouched during successful cases. |
| Exact-origin static access | Only owned immutable artifact GET/HEAD and approved document routes work | Deny other loopback ports, external origins, redirects outside policy, traversal, symlink escapes, unknown assets and mutation methods. |
| Workers/popups/frames/media | Approved block/containment decisions logged across new pages | Reject provider frames/media, worker scripts, unapproved popup/navigation and remote sockets; distinguish route block from CSP block. |
| Whole-process egress | Independent approved network boundary and observations | HTTP interception alone cannot prove zero DNS, UDP/WebRTC, telemetry, extension or OS background traffic. Unknown assurance remains blocked. |
| Synthetic auth compatibility | Login/register/verify/reset UI and Admin/Instructor/Student navigation use matching fictional DTOs | No real auth request or frontend-derived elevated privilege claim; existing Student registration semantics remain unchanged. |
| Marketing truthfulness | Six marketing routes show informational pricing and honest unactivated capabilities/contact state | No invented customers, prices, quotas, revenue, checkout or organization provisioning. |
| Existing public LMS | /learning-hub, catalog, course details, approved preview/certificate UI covered with synthetic records | No real enrollment, certificate issuance, payment, video-provider playback or account operation. UI fixture success is not backend access verification. |
| Responsive/accessibility | Four widths, two themes, keyboard and reduced-motion cases with genuine evidence | Report actual failures and blocked 200% zoom; do not substitute DPR or screenshots for missing checks. |
| Preservation | Before/after application/protected hashes match, no project changes | Any unexpected change halts verification; no automatic repair. |
| Cleanup | Every owned resource has independently recorded shutdown outcome | Ownership uncertainty prevents deletion/termination, not evidence retention or reporting. |

Preflight probes must use an owned synthetic harness document and, if approved, an owned loopback canary. Do not probe real payment/email/provider endpoints even to demonstrate rejection. Exercise fetch/XHR, beacon, WebSocket, worker/service-worker registration, iframe/media requests, popup navigation, redirects and unrecognized API routes as supported. A failed probe must identify whether transmission escaped, an expected control blocked it, or instrumentation was insufficient. Never call insufficient instrumentation a pass.

Known risks include fixture drift masking real DTO differences, application behavior altered by restrictive CSP, stale dist output, screenshot-only false confidence, and browser background networking escaping HTTP routing. Preserve these distinctions in the execution report. Existing build/static checks are historical evidence, not substitute browser results. H1/H2 are outside this package and remain OPEN.

## 13. Process ownership, cleanup and rollback

Use a unique run ID and private run marker. Record owned server handles, actual loopback addresses, browser process identity/start time, contexts, allowed artifact/output roots and hashes. PID alone is insufficient after process reuse. Never attach to or terminate an existing Chrome, Edge, Node or LMS process. Do not use process-name kill, port-based kill, broad cleanup, npm local/dev, or a backend launcher.

Finalization must run independent cleanup steps even if an earlier step fails: flush permitted evidence, finish/close context traces where applicable, close contexts, close the owned browser and close owned HTTP/canary handles. Record each outcome with bounded timeouts. Any forced process termination needs proven ownership and explicit approved procedure. An uncertain process must be reported, not guessed.

Retain reports/evidence by default. Recursive removal of a disposable profile/cache/result directory requires separately approved cleanup, exact resolved containment inside the owned root and a matching run marker. Never delete real browser profiles, shared caches, old retained artifacts or test databases. No database cleanup belongs in this package because no database is used.

Rollback for future harness work is limited to stopping its proven owned processes and archiving/removing only approved external harness artifacts. LMS source/configuration/authentication/database rollback is unnecessary and unauthorized. Do not reset Git or restore older project files. Keep original evidence and disclose any incomplete finalization. A proposed source correction, compatibility workaround or security-policy change needs a separate approval request.

## 14. Required Owner approvals

All items below are pending; this proposal is not execution authority.

- Approve the separate harness location and exact future file list; keep the LMS and protected P2-A1 files untouched.
- Approve exact automation package/browser versions, supply-chain review, installation/download origins and managed-browser versus installed-channel choice.
- Approve the network assurance boundary. Context request interception must not silently replace a required whole-process no-external-traffic guarantee. Separately approve any VM, firewall, administrative or network configuration required to establish that guarantee.
- Approve starting only the new owned loopback static process, fresh browser process and optional owned canary. Existing services remain excluded.
- Approve fixture contracts, fictional identities, synthetic auth cases, routes and permitted static assets. No backend/provider forwarding or real session use.
- Approve evidence location, privacy controls, retention and whether local traces are permitted. No cloud upload is implicit.
- Approve exact owned-resource shutdown and optional directory-cleanup boundaries. No database, real profile or previous evidence deletion.
- Require separate authorization for any application correction, additional dependency/configuration, backend test, H1/H2 remediation, subsequent phase or deployment.

## 15. Current outcome and limits

This investigation establishes a proposed route to a verifiable harness, not an implemented or certified isolation boundary. Installed browser executable presence does not establish safe automation. Required packages were absent at the inspected locations; uninspected caches, runtimes and VM facilities remain unknown. No package version has been approved, no harness created, no service/browser started, no test executed, and no real API/provider/account/database accessed for this task.

The existing application, unrelated user changes, governance modules, accepted P2-A1 report, original SHA-256 evidence and private delivery receipt must remain unchanged. Read-only hash comparison is used only to check preservation; it does not regenerate the protected manifest. The completion response records the actual comparison result.

Only this separate proposal document is created. H1 and H2 remain OPEN. Browser verification, production readiness, security certification and implementation approval are not claimed.

BROWSER ISOLATION DESIGN PROPOSED — IMPLEMENTATION NOT AUTHORIZED.
