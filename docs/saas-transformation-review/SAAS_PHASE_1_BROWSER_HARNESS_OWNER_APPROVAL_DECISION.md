# EduNex — Browser Isolation Harness Owner Approval Decision Document

Prepared: 24 November 2026 (Asia/Karachi).  
Project: `C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms`.  
Decision status: **PENDING — documentation only**.  
Implementation authorization: **NOT GRANTED**. Browser verification authorization: **NOT GRANTED**.

## 1. Sources and interpretation

The following existing documents were located and read completely before drafting:

1. [EduNex — Browser Isolation Harness Technical Proposal](BROWSER_ISOLATION_HARNESS_PROPOSAL.md), dated 24 November 2026: environment findings, isolation architecture, alternatives, file list, limitations, acceptance and ownership rules, sections 1–15.
2. [Phase 1 Isolated Browser Verification Report](SAAS_PHASE_1_BROWSER_VERIFICATION_REPORT.md), dated 24 November 2026: blocker, historical diagnostics, blocked coverage and preservation evidence, sections 1–7.
3. [Owner Review & Bounded Phase 1 UI/UX Proposal](SAAS_PHASE_1_OWNER_REVIEW_PROPOSAL.md), dated 24 November 2026: H1/H2, route compatibility, scoped frontend package, testing restrictions and preservation, sections 1–10.

Facts below are attributed to those retained reports; environment availability has not been re-tested here. Earlier proposal language about future marketing implementation is historical planning, not a claim that completed Phase 1 needs reimplementation. This decision document neither changes prior findings nor supersedes the Technical Proposal's restrictions. Current Owner instructions additionally preserve the stopped P1-C work and paused Independent Review Committee. No new policy is ratified here.

## 2. Executive decision summary

Phase 1 browser verification remains **BLOCKED BEFORE PREVIEW / BROWSER NAVIGATION — REQUIRED ISOLATION HARNESS NOT ESTABLISHED**. The browser report records zero browser tests executed, zero screenshots and no started preview. Prior successful builds and static checks are historical evidence, not browser acceptance.

The page can request `/api/auth/me` automatically when mounted. Student UI can register an offline service worker. The ordinary development configuration can forward `/api` to the real LMS backend. Opening an ordinary preview or merely choosing a new port therefore does not establish synthetic-only execution.

The bundled tools did not establish all required controls before the first application navigation. The report records a Playwright import error, failed Puppeteer imports, and a supported browser API catalogue without verified fresh-context/default-deny routing facilities. Its origin-scoped CDP guidance required prior navigation. This is a limitation of the validated supported mechanism, not a claim that browser products lack interception capabilities. No workaround should bypass the approval boundary.

A separate, version-pinned Playwright harness is proposed because its documented capabilities can support fresh contexts, pre-navigation routing and local fixtures without changing EduNex. A fresh browser process avoids attaching to the user's existing browser; fresh non-persistent contexts separate each fictional identity's cookies/cache/state and discard that state afterward. Do not import real profiles, cookies, saved sessions or storage. A new port alone does not isolate cookies.

Context-level interception controls requests seen by that browser-context mechanism. It does **not** independently prove that the entire process emits zero external traffic. If that stronger guarantee is required, an independently verified process/VM egress boundary is needed in addition to Playwright. A successful frontend preview proves only the approved synthetic UI cases. It cannot establish backend authorization, tenant isolation, durable approvals, audit integrity, production readiness or security certification.

| Evidence class | Current position |
| --- | --- |
| Reported verified local facts | Node v24.22.3/npm 11.19.1; Chrome/Edge executable files found; named automation packages absent at inspected project/standard global locations; default Playwright cache absent. These are retained findings, not newly executed checks. |
| Proposed design | External pinned harness, owned static server, fresh contexts, synthetic API fulfillment, default-deny policy, controlled preflight and genuine evidence. Not implemented or tested. |
| Unknown capabilities | Alternate runtime/cache locations, usable supported bundled repair, exact runtime/browser compatibility, enterprise-policy effects, VM availability, OS/network boundary and administrative requirements. |
| Owner decisions pending | D-01–D-10 below, exact versions, file list, fixture contracts, evidence retention and operational boundaries. |
| Future authorization | Separate explicit written implementation and verification scope required; this document grants neither. |

## 3. Security assurance options

### Option A — Playwright context-level interception

Proposed controls:

- Separate version-pinned Playwright harness, fresh browser process and fresh non-persistent contexts.
- Pre-navigation default-deny routing, synthetic in-memory API responses and an owned static frontend preview.
- External HTTP requests, unexpected APIs, sockets and resources denied according to the approved policy.
- Context-wide containment of new pages/frames/popups, blocked service workers, explicit WebSocket policy and controlled preflight before navigating to EduNex.

Known APIs must be fulfilled locally by exact method/path/query/body contracts. There must be no backend forwarding, `route.fetch`, provider SDK, real HTTP fallback or broad success response. Only approved immutable static resources at the exact owned origin may reach the static server. Missed `/api` interception must hit a deny/tripwire response, never the real backend.

**Limitation:** Option A does not independently establish that the entire browser process produces zero external network traffic. DNS, UDP, WebRTC, telemetry, browser updates, extensions and other operating-system-level activity may remain outside the demonstrated interception boundary. Its assurance is weaker than verified process/VM containment. Browser flags and screenshots do not remove this limitation.

### Option B — Independent process/VM egress containment plus Playwright

Includes every Option A control plus an independently verified OS-level or VM-level network egress boundary. Intended stronger assurance: the browser process should not be able to transmit outside the approved isolated environment.

The exact VM/container/firewall technology has **not** been selected. Local virtualization capability is **unknown**. No egress boundary has been implemented or tested. Administrative and network configuration requirements are **unknown**. No guarantee can be claimed until independent verification evidence exists. Loopback connectivity, DNS and non-HTTP traffic must be explicitly covered by the eventual design.

### Architectural recommendation — not an Owner selection

Recommend **Option B if genuine zero-external-traffic assurance is required**. Do not automatically select it. If the Owner chooses Option A, the decision must explicitly acknowledge the weaker assurance and that it does not establish zero external process traffic. This is not an implicit relaxation of previous isolation requirements. If Option B is selected but cannot be independently established, verification remains blocked; no automatic fallback to Option A.

## 4. Owner decision register

All decisions below are **PENDING**. Blank dates/remarks are intentional. Recommendations are advisory, not approvals. Costs are not estimated because no reviewed quote or measured implementation effort exists.

### D-01 — Required network assurance

- **Description:** Select the assurance boundary that future verification must demonstrate.
- **Choices:** Option A, context-level interception; Option B, independent VM/process egress containment plus Playwright; return for further design.
- **Recommendation:** Option B when zero external traffic is required; Option A only with explicit acknowledgement of its narrower assurance.
- **Security/privacy:** Option A leaves process-level traffic unproven. Option B also requires independently demonstrated rules, not configuration claims alone.
- **Cost/operations:** B adds isolation setup, administration and verification work; actual costs unknown. A has fewer infrastructure steps but retains the documented limitation.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

### D-02 — Harness location

- **Description:** Confirm the external directory `C:/Users/ALAM PC/AppData/Local/EduNexVerification/phase1-browser-harness/`.
- **Choices:** Accept proposed path; nominate another private external path for review; defer.
- **Recommendation:** Keep the harness outside EduNex, with approved private output roots and no secrets/profile copying.
- **Security/privacy:** Avoid project dependency/configuration changes and accidental user-profile/data inclusion; access and path containment still need approval.
- **Cost/operations:** Requires local storage for packages/browser/artifacts; size and access settings unknown.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

### D-03 — Automation runtime

- **Description:** Select a separately approved supported runtime.
- **Choices:** Separate pinned Playwright with matching managed Chromium; Playwright using installed Chrome/Edge subject to compatibility/policy verification; another separately reviewed supported runtime.
- **Recommendation:** Pinned Playwright and matching managed Chromium for reproducibility if installation/download is approved. Existing browser file presence is insufficient evidence of compatibility.
- **Security/privacy:** Enterprise policies, extensions or version changes can affect containment. Do not patch the bundled shim or attach to existing browser sessions.
- **Cost/operations:** Managed Chromium requires download/storage; installed channels avoid that browser download but need their own compatibility checks. Exact versions and costs unknown.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

### D-04 — Browser download and package installation

- **Description:** Explicitly authorize reviewed versions, installation steps, registry/download origins and integrity verification.
- **Choices:** Approve an exact reviewed installation/download package later; review a supported pre-provisioned runtime; defer.
- **Recommendation:** Separate installation from offline verification; lock exact reviewed versions and dependency integrity, with no implicit tool downloads or floating versions.
- **Security/privacy:** Downloads and package lifecycle effects introduce supply-chain/network exposure. No credentials or EduNex environment loading is permitted.
- **Cost/operations:** Network access and local disk required if installation chosen; exact package/browser versions, origin list and resource needs remain pending.
- **Owner decision:** `PENDING`. **No installation is currently authorized.**
- **Approval date:**
- **Owner remarks:**

### D-05 — VM/OS network boundary

- **Description:** If B is selected, approve a separate technical design before configuration.
- **Choices:** Request/review a specific isolated process/VM technology; defer pending feasibility; record not applicable only after explicit Option A selection and limitation acceptance.
- **Recommendation:** Specify exact technology, network rules/allowed destinations, DNS/non-HTTP treatment, administrative privileges, host/VM effects, independent verification, rollback and recovery.
- **Security/privacy:** No host-wide firewall modification by default. Incorrect scope can disrupt existing services or allow undetected egress. Independent verification must establish the intended boundary.
- **Cost/operations:** Virtualization support, licensing where applicable, administrator access and maintenance unknown; nothing is pre-approved.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

### D-06 — Synthetic fixture scope

- **Description:** Define fictional identities, contracts, scenarios and permitted UI routes.
- **Choices:** Approve an exact fixture/route manifest later; narrow scope and label omitted checks; return for revision.
- **Recommendation:** Anonymous visitor, fictional Student/Instructor/Administrator; marketing pages; approved existing public LMS routes; synthetic auth responses and course/learning records. Trace current frontend DTOs without reading real accounts.
- **Security/privacy:** No real accounts, credentials, sessions, database records or provider calls. Keep Student registration semantics and role destinations unchanged; fictional admin is test setup, not a registration privilege.
- **Cost/operations:** Fixture maintenance required when frontend contracts change. Unknown requests fail rather than forward or fabricate generic success.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

### D-07 — Evidence and retention

- **Description:** Approve evidence types, location, access, retention and cleanup separately.
- **Choices:** Approve named local evidence outputs with or without optional local traces; request narrower collection; defer.
- **Recommendation:** Genuine screenshots, request-decision logs, console errors, static-server logs, source/artifact hashes and run metadata. Optional local traces only with explicit approval. Storage location, access restrictions, retention duration and cleanup authority remain pending.
- **Security/privacy:** Minimize/redact secrets and credentials including synthetic passwords; traces can retain DOM/request data. No cloud upload is implied.
- **Cost/operations:** Retained images/traces require disk and review; size/retention costs unknown. Retain evidence by default, not automatically delete.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

### D-08 — Process lifecycle

- **Description:** Approve exact new owned resources and their shutdown/cleanup procedures.
- **Choices:** Owned static server/browser/fresh contexts only; additionally an owned synthetic canary listener; defer.
- **Recommendation:** Bind static server atomically to `127.0.0.1:0`, record actual port and retain handle. Record run marker, paths and process identity/start time; clean only proven owned resources. Canary optional, separately scoped.
- **Security/privacy:** Existing Chrome, Edge, Node, backend, database and LMS processes remain excluded. No mass kill, port-based kill or existing-profile deletion. PID alone is insufficient after reuse.
- **Cost/operations:** New local process memory/storage and evidence finalization; no existing-service restart needed. Failure finalization must record each resource outcome independently.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

### D-09 — Implementation scope

- **Description:** Separate design review from permission to create/install/run.
- **Choices:** Approve design only; return for revision; reject; later issue a separate exact implementation authorization.
- **Recommendation:** Require separate written authorization naming exact files, dependencies, versions, network controls, execution steps, test scope and cleanup limits. Design acceptance alone grants none of them.
- **Security/privacy:** Prevent scope expansion into application fixes, real providers, identity/database changes or governance work.
- **Cost/operations:** Implementation effort and scheduling remain unapproved; no automatic next phase.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

### D-10 — Browser verification acceptance

- **Description:** Approve exact coverage and honest pass/fail/blocked evidence rules.
- **Choices:** Approve full specified synthetic coverage later; explicitly narrow with retained gaps; return for revision.
- **Recommendation:** Widths 360/768/1280/1920px; both actual application themes; keyboard/visible focus; mobile navigation; loading/empty/error states; approved routes; reduced motion; genuine screenshots; verified browser zoom at 200% or explicitly blocked if uncontrollable/unverifiable.
- **Security/privacy:** Device scale factor, CSS transformation, pinch scaling or a smaller viewport must not substitute for actual browser zoom. UI results do not prove backend authorization.
- **Cost/operations:** Multiple scenarios/themes/viewports and evidence review required; runtime estimate unknown. No unavailable check may be counted as passing.
- **Owner decision:** `PENDING`
- **Approval date:**
- **Owner remarks:**

## 5. Proposed future file and route boundaries

No harness files are created now. Subject to D-02/D-09, the Technical Proposal section 11 names these candidates under the external harness root:

`package.json`, `package-lock.json`, `run-policy.json`, `src/run.mjs`, `src/serve-static.mjs`, `src/network-policy.mjs`, `src/fixtures.mjs`, `src/isolation-preflight.mjs`, `src/verify-ui.mjs`, `src/evidence.mjs`, `tests/policy.test.mjs`, `tests/fixtures.test.mjs`, `README.md`; generated approved evidence under `results/<runId>/`.

Any Option B configuration artifacts need their own exact reviewed list. Evidence root and retention are still pending, including whether results use the proposed subdirectory. None of these names authorizes file creation now.

Future route manifest should cover `/`, `/features`, `/solutions`, `/pricing`, `/about`, `/contact`, `/learning-hub`; existing `/login`, `/register`, `/account/verify`, `/account/reset`; approved `/explore`, `/courses/:courseId`, `/preview/:courseId/:lessonId`, `/teach`, `/certificates/:code?`; and fictional role navigation to existing `/admin`, `/studio`, `/dashboard`. These are source-documented route patterns, not calls executed now. Actual fixture contracts/selected cases require approval before use. Keep pricing informational, contact honest and current-versus-planned features clear. No real enrollment, certificate issuance, external player or payment is exercised.

## 6. Exact scope boundaries

### Potential future approved scope — only after separate authorization

External harness creation; pinned dependency installation; approved browser download or installed-browser use; owned static preview; fresh owned browser process/contexts; synthetic fixture execution; approved genuine screenshot/evidence creation; exact owned-resource shutdown/cleanup. Option B configuration requires its separate approved design. Controlled preflight must pass before application navigation.

### Explicitly excluded

- Editing EduNex application code or its package.json/package-lock.json.
- Changing Vite, Express, authentication, authorization or environment configuration.
- Starting the existing LMS backend; accessing MongoDB or existing user records.
- Real login, registration or email verification; real accounts, sessions, cookies or tokens.
- SMTP, Stripe, payment-gateway or AI-provider access; YouTube API calls or external media playback.
- Production deployment, tenant activation or SaaS onboarding.
- H1/H2 remediation, P1-C implementation, P2-A1 governance integration/modification.
- Destructive migration or cleanup of existing project data; existing browser/profile/process cleanup.

No current harness creation, installation, test, port binding, browser launch or service operation is authorized. Do not run `npm run dev` or `npm run local` for this purpose. Do not use a real provider destination even for a denial probe. Use only approved owned synthetic canaries later.

## 7. Governance and preservation protections

**H1 remains OPEN. H2 remains OPEN.** H1 concerns sensitive administration not being independently approval-bound; H2 concerns missing demonstrated audit completeness, atomicity and independent tamper evidence, as documented in Owner Review section 2. Browser verification cannot remediate or certify either finding.

**P1-C remains incomplete and stopped. P2-A1 remains synthetic/unintegrated and protected. The Independent Review Committee remains paused.** No emergency override, succession implementation, real roles/grants or later governance phase is authorized. Frontend fixture success does not establish tenant isolation, durable approvals, audit integrity or production authorization.

Nine protected P2-A1 paths must remain unchanged:

1. `server/governance/canonical.js`
2. `server/governance/registry.js`
3. `server/governance/authority.js`
4. `server/governance/models.js`
5. `server/governance/approvals.js`
6. `server/governance/audit.js`
7. `server/lms-governance.test.js`
8. `docs/EDUNEX_P2_A1_IMPLEMENTATION_REPORT.md`
9. `docs/EDUNEX_P2_A1_SHA256_MANIFEST.json`

Original SHA-256 evidence/private delivery receipt, existing application files, unrelated user changes, Phase 1 implementation evidence and preservation records remain unchanged. Do not regenerate protected evidence, copy incomplete P1-C patches, reset, clean, stage or overwrite Git changes. Read-only preservation comparison is not evidence regeneration. Current document-only work performs no compatibility or security test.

## 8. Risk register

| ID / risk | Mitigation for later approved work | Fail-closed rule |
| --- | --- | --- |
| R-01 Package incompatibility | Review exact pinned package/browser versions and required methods before navigation. | Missing/failed capability blocks run; do not patch or silently change version. |
| R-02 Enterprise policy interference | Verify approved channel policy effects or use separately approved managed browser. | Unexplained policy/extension/proxy behavior blocks relevant assurance. |
| R-03 VM/network isolation unavailable | Review feasibility and independent boundary evidence before B execution. | B remains blocked; no silent switch to A. |
| R-04 HTTP interception mistaken for process isolation | Label assurance boundary and evidence separately; explicit D-01 choice. | No zero-process-traffic claim without independent boundary proof. |
| R-05 Fixture DTO drift | Trace exact approved frontend contracts; version fixtures and scenario states. | Unknown/mismatched API contract fails, never forwards to backend. |
| R-06 Stale dist | Validate artifact provenance/hashes against approved source/build evidence. | Unknown/stale artifact blocks acceptance; rebuild requires separate authority. |
| R-07 Worker/popup gaps | Service workers blocked; context-wide pre-navigation routing and worker/socket/frame/popup preflight. | Unsupported or escaping channel stops verification; closing a loaded popup is not prevention. |
| R-08 CSP changes UI behavior | Record harness-only response policy and distinguish policy-induced failures from product bugs. | Do not relax policy or edit source to get a pass; report blocked cases. |
| R-09 Screenshots mistaken for isolation proof | Correlate real screenshots with request/server/boundary evidence. | Missing network evidence blocks network assurance even if images look correct. |
| R-10 Browser background traffic | Independently verify B boundary where required; acknowledge A limitations. | Unproven whole-process control cannot satisfy zero-external-traffic requirement. |
| R-11 Sensitive log data | Fictional state only; redact headers/tokens/passwords; restrict local evidence access/traces. | Unexpected sensitive content stops capture/use; no upload or automatic destructive cleanup. |
| R-12 Wrong-process cleanup | Record handles, run markers, exact paths and process identity/start time. | Ownership uncertain: refuse termination/deletion and report retained resource. |

No numerical costs, probability scores or proven exploit outcomes are invented. Failure must distinguish a product defect, blocked test, harness gap and escaped transmission. An incomplete network observation is not a pass.

## 9. Acceptance gates before implementation

Every gate is currently **PENDING**. A pending or failed applicable gate prevents execution. Accepting this decision document does not automatically satisfy any gate.

| Gate | Required evidence/decision | Status |
| --- | --- | --- |
| 1 | Owner explicitly selects network assurance A or B and acknowledges limitations. | PENDING |
| 2 | Exact external location and harness/generated-file list approved. | PENDING |
| 3 | Exact package/browser versions reviewed and approved, required capabilities specified. | PENDING |
| 4 | Installation/download steps, origins and integrity review approved. | PENDING |
| 5 | If B, exact VM/OS boundary specified and independently verifiable, including DNS/non-HTTP, allowed destinations, privileges, host effects and rollback. For A, only explicit recorded non-applicability after limitation acceptance. | PENDING |
| 6 | Synthetic fixture contracts, fictional identities and permitted routes approved. | PENDING |
| 7 | Evidence privacy, location, access, retention, traces and cleanup approved. | PENDING |
| 8 | New owned-process lifecycle, optional canary and precise cleanup boundaries approved. | PENDING |
| 9 | Separate explicit written implementation authorization issued; execution/test authorization boundaries named. | PENDING |

After these pre-implementation gates, future verification still requires a passing isolation preflight before navigating to the application. Report actual results; no design sign-off guarantees that preflight will succeed.

## 10. Future rollback and recovery constraints

The harness is external and should need no LMS source/database rollback. Future authorized finalization closes only owned contexts/browser/listener handles; steps run independently so one failure does not suppress remaining evidence/cleanup outcomes. Retain bounded evidence and report failures.

Archive/remove external artifacts only within specifically approved paths, matching exact ownership/run markers and resolved containment. No mass process termination, real profile/cache clearing, project restoration, Git reset, database operation or previous evidence deletion. Option B changes require their own reviewed reversible procedure; host-wide network changes are not implicit. Source corrections or changed assurance requirements need separate Owner authorization.

## 11. Owner approval page — no selection recorded

| Approval field | Owner entry |
| --- | --- |
| Selected network assurance option | PENDING |
| Approved harness location | PENDING |
| Approved browser/runtime | PENDING |
| Package/browser versions | PENDING |
| VM/OS network boundary | PENDING |
| Synthetic fixture scope | PENDING |
| Evidence retention policy | PENDING |
| Process and cleanup scope | PENDING |
| Implementation authorization | NOT GRANTED |
| Browser verification authorization | NOT GRANTED |

Final Owner decision: **PENDING**. Select only one in a later written decision:

- [ ] `APPROVED FOR DESIGN ONLY`
- [ ] `RETURN FOR REVISION`
- [ ] `REJECTED`

Owner name/signature:

Approval date:

Owner remarks/conditions:

Even `APPROVED FOR DESIGN ONLY` does not authorize installation, harness creation, browser startup, network configuration or testing. All pending decisions/gates require explicit completion and separate written execution authorization. No signature, date or decision is fabricated.

**OWNER APPROVAL DECISION DOCUMENT PREPARED — IMPLEMENTATION NOT AUTHORIZED.**
