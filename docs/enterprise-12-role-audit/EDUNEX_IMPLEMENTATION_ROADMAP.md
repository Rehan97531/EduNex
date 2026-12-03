# EduNex — Twelve-Role Implementation Roadmap Proposal

Date: 24 November 2026 (Asia/Karachi). New dedicated proposal; existing docs/EDUNEX_IMPLEMENTATION_ROADMAP.md is untouched. Every implementation/test/data/deployment phase needs separate approval. Complexity is relative effort, not a delivery-date promise.

## Phase 0 — Audit and documentation

Objective: evidence-based architecture, role/model/dashboard/security/compatibility assessment and existing API coverage.
Files: only the ten new reports in docs/enterprise-12-role-audit/.
Dependencies: source and governance records; complexity Medium.
Risks: stale documentation, source versus runtime confusion and role-count ambiguity.
Checks: static route expansion, file references/cross-links, baseline hashes; no npm/start/test/database/provider commands.
Acceptance: 137 unique API pairs/138 registrations; twelve-role matrix; scoped risks; no overwritten source/documents/data.
Rollback: no application rollback needed; new reports may be archived only under a separately authorized file action.

## Phase 1 — Central RBAC and permission registry

Objective: stable permission IDs, scoped bundles/ceilings, ABAC obligations, independent directory/progress/assessment fields, legacy compatibility.
Existing files expected: server/tenancy/{policy,platform-policy,context,route-context,read-services,own-reads,repository,mongo-adapters,references}.js; server/auth.js integration seam; src/context/AppContext.jsx, src/routes/AppRoutes.jsx, src/utils/routes.js when consuming capability DTOs.
Proposed new files: server/authorization/{registry,evaluate,legacy-policy,field-projections}.js; server/enterprise-authorization.test.js. Consolidate with existing tenancy primitives if smaller; do not duplicate registries.
Dependencies: approved role ceilings/aliases/ownership policy. Fresh reviewed remediation for P1-B findings; never merge incomplete private P1-C work. Complexity High.
Risks: blind permission union, admin promotion, encoded IDs, projections, connection rebinding and legacy lockout.
Tests: pure matrix decisions, isolated native Mongo/actual HTTP, two-academy denial, negative grants/expiry, field omission, stale connections and sessions; keep old assertions.
Acceptance: private paths fail closed; no unauthorized fields or raw fallback; legacy decision parity; no role issuance/tenant activation yet.
Rollback: additive evaluator gated off; restore reviewed diffs only; no role/data migration.

## Phase 2 — Approval and audit governance

Objective: request/approve/reject/expire/revoke, real approval lookup, no self-approval, action-bound execution, audit/outbox and step-up design.
Existing files: server/tenancy/{platform-policy,models}.js; server/db.js audit seam; server/admin.js sensitive actions; server/courses.js publication seam; server/billing.js execution-intent seam; routes/layout only for approved UI.
Proposed: server/governance/{approvals,execution,audit}.js, server/approval-models.js if not consolidated, server/approval-governance.test.js.
Dependencies: named Owner principal/bootstrap/succession, independent lanes, emergency and retention policies. Complexity High.
Risks: parameter tampering, replay, audit loss and external gateway operations outside Mongo transaction.
Tests: separately approved disposable replica-set commit/abort/retry/failure; expiry/revocation/stale digest; self-approval; concurrent single use; durable audit/external reconciliation.
Acceptance: current permission AND matching unused approval; no metadata-only grant or standing emergency bypass; committee remains paused.
Rollback: stop new execution/issuance, preserve requests/events/intents and reconcile; no payment-event replay.

## Phase 3 — Tenant isolation and role integration

Objective: complete native read/write scope, post-state/reference ownership, explicit assets, background/callback guards and reviewed legacy mode.
Existing files: server/tenancy/*.js; server/{courses,learning,admin,billing,demo-payments,tutor,tutor-context,practice,insights,discovery,skill-activity,course-videos,course-downloads,video-recommendations,video-library,playlists,additional-learning,video-tutor,youtube,ai-course-creator}.js. course-models.js/db.js only for approved additive field/index deployment; shared/video-search.js if private-cache context changes.
Dependencies: phases1-2; actual ownership manifest and verified backup/restore before any real data association. Complexity Very High: split by route family.
Risks: native lookup/count leaks, inconsistent child tags, stale authority, global private cache and learner access loss.
Tests: all 137 current API pairs, raw predicates/aggregates, signed callbacks/direct fulfillment helpers/jobs; global learner in A/B; shared assets; public catalog/preview exceptions; exact ID/progress/certificate/payment invariants.
Acceptance: no private path without scope/authority; unsupported writes denied; no unreviewed native fallback; production activation separately approved.
Rollback: gate new tenant writes; reverse only approved field manifest with conflict/reconciliation checks, preserving learner access.

## Phase 4 — Role-specific dashboards

Objective: extend existing components and preserve three current workspaces; progressively add authorized role experiences.
Existing files: src/routes/AppRoutes.jsx, layouts/WorkspaceLayout.jsx, context/AppContext.jsx, utils/routes.js, pages/admin/*.jsx, pages/instructor/*.jsx, pages/student/*.jsx, existing common components/style tokens.
Proposed src/pages/enterprise/: SuperAdmin.jsx, TechnicalAdmin.jsx, OrganizationAdmin.jsx, CourseManager.jsx, TeachingAssistant.jsx, SupportAgent.jsx, FinanceManager.jsx, SecurityAuditor.jsx, MarketingManager.jsx, Guardian.jsx. These paths are proposals, not existing files.
Dependencies: legacy Admin versus Super Admin count/mapping decision, scoped backend DTOs and actions. Complexity High.
Risks: hidden-button-only checks, cross-scope cache, fake analytics, browser preview mistaken for server evidence.
Tests: direct URL/deny/role switch, mobile/keyboard, stale/empty/loading/error states and real backend authorization.
Acceptance: every visible mutation has implemented approved authority; student player and legacy URLs preserved; no private chats in platform overview.
Rollback: gate only new navigation/pages, retain old context preferences and backend denies.

## Phase 5 — User management and Approval Center

Objective: named scoped grants, minimum lookup, request/history/expiry/revoke and guardian/support verification.
Existing files: server/{auth,admin}.js; server/tenancy/{models,policy,platform-policy,context}.js; src/pages/admin/UsersAdmin.jsx; AppRoutes/WorkspaceLayout.
Proposed: enterprise/UserAccess.jsx and ApprovalCenter.jsx; new grant/approval route names require design review and are not presented as existing APIs.
Dependencies: phases1-4, independent approvers/Owner, privacy and guardian policy. Complexity High.
Risks: mass assignment, global role replacement, self-grant, child impersonation and improper support access.
Tests: complete allow/deny matrix, expiry/revocation races, no self-approval, scoped projection/export and child consent revoke.
Acceptance: no automatic admin promotion; one global account keeps learning while adding eligible scoped roles; sensitive actions have durable evidence.
Rollback: stop new assignment, revoke only reviewed new grants with reason; preserve accounts and history, no bulk role reset.

## Phase 6 — Security and regression qualification

Objective: close all High and policy-relevant Medium activation blockers with actual evidence.
Files: existing eight server/*.test.js suites; server/test-support/isolated-mongo.js; proposed enterprise/approval tests and approved browser setup; documentation evidence.
Dependencies: reviewed packages plus separate disposable DB/replica initialization/failpoint authorization. Complexity High.
Tests: hostile direct HTTP/NoSQL/encoded IDs/projections, all scopes, replay/races, jobs/callbacks, support/guardian/finance, auth/payments/refunds/enrollment/progress/certificates/Tutor/YouTube/files; synthetic performance/query plans; UI/responsiveness. Separate mocked/skipped/blocked/live results.
Acceptance: exact totals, no weakened assertions, zero unresolved High activation findings, real replica transaction tests and responsive checks; no secrets in artifacts.
Rollback: close only exact owned test processes, drop only exact marker-proven targets, retain uncertain artifacts. Never use existing LMS DB.

## Phase 7 — Staging validation and release preparation

Objective: confirmed backup/restore, mapping/grant manifests, named operators, pilot, monitoring and rollback rehearsal.
Files: reviewed deployment/runbooks; server/app.js lifecycle only if approved; proposed server/migrations/* scripts only after data approval; no automatic role seeder.
Dependencies: previous acceptance gates, Owner decisions and separately verified financial/provider eligibility where relevant. Complexity High.
Risks: wrong DB source/destination, index collision, secret exposure, rollback with intervening writes, data loss and unfunded continuity.
Tests: isolated restore counts/links, staged role pilot, provider/payment sandbox only when authorized, rollback under synthetic writes and recovery alerts.
Acceptance: reviewed release hashes/evidence, explicit approvals, no silent privacy/finance/identity gate waiver. No production deployment is approved by this proposal.
Rollback: disable new role/tenant activation, preserve enrolled learning, reconcile external intents and restore only proven changes under operator approval.

## Separate authorization required

Source implementation; disposable database tests/replica/failpoints; initial operator grants/role issuance; user/academy association, migrations/index changes; production restart/configuration/deploy; real provider/financial changes/payouts; retention/deletion/artifact cleanup; guardian policy; emergency authority. Documentation approval authorizes none of these.
