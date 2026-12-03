# EduNex — Revised RBAC and ABAC for One LMS

Date: 24 November 2026 (Asia/Karachi). Status: documentation/proposal only. Single EduNex LMS; no SaaS conversion. Current source facts are distinguished from recommendations. No source, existing reports, configuration, accounts or database records changed; no tests, services or integrations run.

## Minimal design

Keep current authentication and domain services. Introduce one centralized single-LMS permission registry/evaluator, explicit resource adapters and a reviewed legacy-compatibility policy. Reuse generic identifier, permission-ceiling, immutable-context, named-grant/revision/expiry and safe-query concepts from server/tenancy/*; do not require TenantContext, tenant membership or an invented default organization to authorize the LMS.

Proposed modules only: server/authorization/registry.js, context.js, authorize.js and projections.js. Existing auth.role remains until each route is deliberately integrated; no parallel competing authorization semantics. Proposed access grant schema can reuse reviewed platform-grant structure without its SaaS capability list. Keep dormant tenant code/test boundary unchanged; no deletion or production activation is authorized.

Permission definitions include stable ID, resource/action, role ceiling, subject scope, allowed fields, assignment/enrollment/case/consent predicates, approval obligation, auth strength and policy version. Examples: courses.read/update/submit/review/publish; students.read; progress.read; assessments.read/manage; assets.read/manage; payments.read; refunds.request/execute; roles.assign; security.policy.manage; audit.read/export; guardian.child.progress.read. No academy/subscription namespaces or generic wildcard permissions.

## Request pipeline

1. Existing identity loads the active user from the current hashed session. Preserve cookie/token and reset/revocation behavior. Step-up is additional for privileged execution, not a replacement login system.
2. Canonicalize/reject malformed identifiers before lookup. Preserve existing opaque IDs; reject encoded separators/double encoding and contradictory selectors. Reuse the same canonical value in authorization, handler and DB predicate.
3. Classify public DTO, personal self-service, authorized assigned resource, institutional administration or signed system callback. No tenant context is resolved. Unknown private route classification denies.
4. Resolve active named grants, revisions/expiry, assignments, valid enrollment and any case/guardian relationship from trusted server sources. Never trust body role/userId/approvedBy as authority. Avoid mutable process-global currentUser/context.
5. Evaluate role bundle plus attributes: resource/course assignment, self identity, owner relationship where relevant, lifecycle/visibility, active enrollment, consent/case purpose, environment and independent approval. An instructor cannot access another instructor's unassigned private course merely because both work in one LMS.
6. Produce mandatory query predicates, inclusion DTOs/field masks, permitted mutations, approval and audit obligations. Missing enforcement is a deny. students.read never implies quiz scores or last activity.
7. Bind every native find/count/distinct/aggregate/lookup/upsert/write to those obligations. Validate model, merged post-state, immutable references and expected revision before mutation. Reference an authorized course and its actual lesson, not just an existing ID.
8. Recheck current authority/approval/version on execution and when asynchronous jobs run. Signed payment callbacks use narrow system verification/idempotency, not a Super Admin user session.

## Resource rules

Public catalog/previews/certificate DTOs stay compatible. Self-service includes user-owned orders, study/chat history and approved personal videos. Staff writes/rosters are assignment/capability scoped. Institution-wide access is explicit and field-limited. Guardian access requires verified child relationship and consent; support requires a current bounded case. No student/global-account duplication.

Assets: course-restricted references require matching course access; explicitly shared resources need approved sharing metadata. Missing or conflicting metadata must not authorize expanded staff access. Preserve existing download/preview behavior until an approved transition and resource manifest exist. No tenant field is needed for this policy.

AI: retain existing GPT/Groq/Claude adapters, explicit provider selection and documented fallback. Authorize course/file retrieval before provider calls; never send other users' private chats or unrelated course text. Treat retrieved text as data, not system instructions. Existing five-course generation limit and external provider quotas are operational controls, not subscriptions. Do not change them in this proposal.

Finance: student course payments/refunds remain verified server-side. Real/live, provider-test, demo and unclassified reporting are distinct; gross, confirmed refund and net are per currency. No SaaS ledger, direct-instructor settlement or payout routing is introduced.

## Compatibility and cache/session behavior

Keep users.role admin/instructor/student and current frontend/backend URLs initially. Supplemental grant capabilities are versioned optional DTOs. Existing admin does not silently become Super Admin; defining the legacy permission bundle and approved transition is an Owner decision. Do not keep a permanent legacy bypass around central privileged approval after approved cutover.

After revocation, execution must re-resolve authority; stale cached claims do not authorize writes. Private UI data is cleared/re-fetched on user/context change, not deleted from the database. Shared course/role panels replace duplicate dashboards. No client-controlled role switch grants permissions.

## Controls to resolve before new-role enablement

Canonical selectors; strict inclusion-only projections; independent directory/progress/assessment gates; post-state/reference checks; authoritative approvals and no self-approval; audit durability; fail-closed DB/session lifecycle; approved asset sharing and financial classifications. Existing tenant-only defects are not declared active LMS vulnerabilities, but their unsafe patterns must not be copied. Full threat reclassification is in EDUNEX_REVISED_SECURITY_ASSESSMENT.md.

No code changes, new roles, grants, tenant models or database operations occur in this design. Detailed privileged MFA/Owner bootstrap/recovery and retention decisions remain pending; no committee is activated.
