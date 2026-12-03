# EduNex — RBAC, ABAC and Approval Architecture Proposal

Date: 24 November 2026 (Asia/Karachi). Status: READ-ONLY SOURCE AUDIT AND PROPOSAL; no implementation or data operation authorized. Owner separately authorized this new documentation-only folder. Current behavior, proposals and unverified runtime assumptions are distinguished below.

## Verified baseline

The runtime primarily uses `users.role`, `role()` and handler-level ownership/enrollment checks. Frontend Require and dashboardFor are separate UX checks. Foundation modules already provide bounded permission lists, delegated ceilings, server-resolved immutable tenant contexts, named platform contexts, native adapters and resource references. `server/tenancy/route-context.js:9-19` explicitly permits installation only on marker-owned edunex_test_* loopback databases under NODE_ENV=test. No active twelve-role permission service, grant issuer, approval registry, MFA or owner governance UI was found.

## Proposed centralized policy registry

Reuse `server/tenancy/policy.js` and platform-policy.js rather than add a second competing authorization system. Introduce a versioned registry of canonical permission IDs with scope, resource type, allowed operation, field-level projection, role ceilings, assignment conditions, approval category, authentication strength and denial semantics. Role bundles reference these IDs. Dynamic business configuration is validated against the registry; a database role name never invents a new permission.

Proposed modules, not created: server/authorization/{registry,evaluate,legacy-policy,field-projections}.js and server/governance/{approvals,execution,audit}.js. Consolidate with existing tenancy modules during approved design review if a smaller file layout is preferable.

Permission examples: academy.settings.manage, academy.members.manage, courses.read/create/update/submit/review/publish, students.read, progress.read, assessments.read/manage, assets.read/manage, sales.read, finance.refund.request/execute, support.case.read, audit.read/export, guardian.child.progress.read. Platform counterparts keep a distinct platform.* namespace. Existing IDs retain meaning; do not silently redefine students.read to include quiz scores.

## Trusted request evaluation

1. Existing cookie identity loads the current active user; preserve session IDs and cookie contract. Sensitive actions additionally require approved step-up/MFA and recent authentication.
2. Canonicalize route identifiers once, before resource lookup and method dispatch. Reject encoded separators, double encoding and conflicting body/query/header selectors. Preserve opaque legacy IDs; canonical parsing must not change them.
3. Classify the route explicitly: public DTO, personal self-service, legacy domain, academy scope, named platform grant or signed system callback. Private routes fail closed without the correct context.
4. Resolve active membership/grant and revision from trusted server loaders. Never accept tenantId/role/permissions/approvedBy from the browser as authority.
5. Evaluate RBAC bundle and ABAC facts: tenant match, assignment, owner relationship, enrollment, audience/lifecycle, current consent/case, provider environment and applicable approval. No mutable global currentTenant variable.
6. Return a decision plus mandatory obligations: exact filter, allowed fields, projection, audit category, approval binding and rate limits. Missing obligation enforcement is a deny, not advisory logging.
7. Scoped repositories constrain every read/count/lookup/facet/write/delete/upsert and validate referenced parent/child resources. Revalidate merged post-state, ownership, model schema and lifecycle before writes. Reject arbitrary aggregation and raw collection fallbacks.
8. Sensitive execution rechecks current authority, approval validity and resource version atomically; record execution outcome and immutable evidence. Async jobs resolve their own trusted actor/tenant context at execution, not just scheduling.

Public marketplace metadata and public YouTube metadata are intentionally shareable DTOs. Private searches, assignments, AI material, file bytes and personal activity are not global just because the underlying video is public.

## Approval and governance state machine

Proposed ApprovalRequest: draft -> submitted -> approved/rejected -> executing -> succeeded/failed; approved may expire/revoke before execution. Preserve append-only decision/attempt history rather than overwriting past outcomes. Rejected requests retain reason and may be revised into a new version; approval does not transfer to changed content.

Bind approval to canonical action, actor/subject, tenant/resources, parameter digest, expected resource revision, policy version, reason/ticket, approver lane, startsAt/expiresAt, maximum uses, idempotency key and authentication strength. No self-approval: requester, privilege recipient and executor must not satisfy an independent approval requirement themselves. The approving authority must also be independently verified and current. Merely supplying approvalId/approvedBy strings is not sufficient.

At execution, check exact action digest and current resource state, no expiry/revocation, separation of duties and unused authorization. Use transactional claim + business mutation + outbox/audit where supported. For external payments, use a durable approved execution intent, provider idempotency and reconciliation; do not pretend a Mongo transaction can atomically commit an external gateway charge/refund. Signed webhook fulfillment remains a narrowly trusted system workflow, not a manual approval of every event or a human superuser session.

Approval history must survive rollback and changes in policy. Reject replay, changed amounts/currency, tenant switching, stale course edits, repeated event execution, altered approvers, expired grants and revoked memberships.

## Platform Owner and Technical Admin

Preserve approved explicit named platform grants and minimum access. Platform Owner is an out-of-band governance principal with reviewed bootstrap/recovery responsibilities, not a users.role selection or inferred email. Future UI/API may issue a grant only after verifying that principal and approval evidence. Bootstrap identity, successor/delegation rules and an independent approver for owner-directed privileged changes require owner decisions; never invent a self-approval exception.

Technical Admin emergency authority remains disabled pending detailed approval. Proposed break-glass requires named operator, specific incident ticket, bounded action/resource scope, short expiry, strong authentication, independent authorization, immediate notification and immutable post-incident review. It never grants blanket refunds, role changes, data deletion, secret exports or cross-tenant browsing. If no lawful independent approver is available, fail closed and use the separately approved recovery runbook. The paused Independent Review Committee is not activated, created as a role, or made an approval dependency.

## Approval classification

- Routine self-service/authorized teaching reads: no manual approval; retain permission and ownership checks.
- Academic publication/rejection and scoped membership changes: independent authorized lane under reviewed policy. Existing admin self-publication is a legacy compatibility decision, not silently removed here.
- Privileged platform grants, ownership transfer, broad exports, security-policy changes and destructive retention operations: owner/authorized governance approval plus step-up and immutable evidence.
- Refunds/finance configuration: finance lane with independently approved bounds; no invented amounts or thresholds.
- Emergency operations: separate approved policy only. No standing hidden override.

## Audit integrity

Current `server/db.js:82` inserts ordinary audit documents and admin GET exposes recent entries. This is logging, not immutable audit infrastructure. Proposed append-only application interface, separate restricted writer/read credentials, external retention-controlled storage/immutable export, redaction, sequence/hash checkpoints and monitoring reduce tampering risk. Hash chains alone do not prevent a privileged DB operator rewriting history; checkpoint trust and recovery governance matter. Link request ID, actor/grant/membership revisions, policy, approval, resource, allowed outcome, provider event/intent and failure reason without storing passwords, tokens, unnecessary AI text or payment secrets.

## Compatibility and activation gates

Keep current routes/cookies and legacy role checks until a tested compatibility adapter produces equivalent decisions. Then require central authorization in small route groups, including helpers/jobs; avoid a global search-and-replace. New role UIs consume authorized capability DTOs, never use frontend flags as security. Feature flags alone are not a security boundary. Resolve existing P1-B findings before any activation. No new role/grant/tenant/approval was created by this audit.
