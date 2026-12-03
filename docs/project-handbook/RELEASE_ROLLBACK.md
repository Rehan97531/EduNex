# EduNex — Build, Release, Operations and Rollback

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Scope

Preparation only. No service, infrastructure, database, provider, deployment or recovery action was performed for this documentation package.

## Build versus deployment

npm.cmd run build invokes Vite and writes/replaces generated dist assets. It does not start Express, migrate MongoDB or deploy hosting. npm.cmd start invokes the backend and its startup/index/provider effects; it is not a harmless static preview.

Current Express serves dist only when dist/index.html exists during module initialization. If dist was absent when the running server started, a later build does not retroactively install static middleware. Inspect actual service state; do not restart without approval.

A browser may retain cached assets. Source mtime, dist references and generated artifact hashes are evidence of what was built, not proof of what a specific browser received.

## Before release

- Explicit Owner authorization for exact environment and package.
- Known source revision/baseline including untracked files; preserved lock/config files.
- Approved build results and source/artifact manifest.
- Approved regression/browser/security evidence and known-risk decision.
- H1/H2 and SaaS activation blockers addressed through their own scopes.
- Runtime secrets provided by authorized operations, never frontend bundles.
- Correct database, backups, restore verification and retention policy.
- Correct proxy/HTTPS/cookie/origin/CSP behavior tested.
- Provider mode/recipient/callback verification and rollback/reconciliation plan.
- Process ownership, monitoring, alert recipient and incident runbook agreed.

Do not assume a managed host/container/reverse proxy is already configured. No deployment platform, uptime SLA or recovery objectives were verified.

## Suggested operational signals — future

Safe structured API errors and correlation IDs; auth failure rates; checkout/fulfillment mismatch; AI job backlog/failure/timeout; YouTube quota; DB/index/startup errors; certificate/access anomalies; disk/storage; backup freshness; audit/outbox completeness. Avoid personal text, prompts, tokens and secrets in logs.

Health currently queries users. Separate future liveness/readiness design requires approval. Monitoring must not secretly bypass privacy/resource authorization.

## Rollback readiness

1. Define exact change-set and stop conditions.
2. Preserve recoverable source and last approved build in an approved location before rollout.
3. Hash both and document exclusions; hashes alone are not backups.
4. Compare current source with baseline and subsequent user changes.
5. Reverse only owned hunks or switch reviewed artifacts through approved deployment mechanism.
6. Re-run only authorized compatibility checks.
7. Preserve failed-release/audit/payment evidence.
8. Reconcile provider side effects separately.

Do not use Git reset/clean/checkout or overwrite whole files over newer work. Existing untracked marketing files cannot be restored from Git history alone.

## Database recovery

No automatic drop/seed/reverse migration. Recovery requires exact target, snapshot authority, ownership, downtime/data-loss review and tested restore. Do not delete production data to resolve an index conflict. Preserve orders, enrollments, progress, certificates and evidence.

RPO/RTO, backup frequency, encryption, access controls, offsite storage and restore environment remain decisions—not fabricated promises.

## Process and artifact cleanup

Stop only processes started by the approved package with proven ownership. Never terminate all Node/Mongo/Chrome processes. Remove only approved owned artifacts; retained historical test directories are not cleanup targets. Harness M5 means a failed cleanup must be investigated, not bypassed.

## Current release verdict

Marketing source/build work exists; previous production build succeeded with a >500kB chunk warning. No fresh build/test was run for this handbook. Browser acceptance and production security assurance are not established. No deployment or tenant/subscription activation is authorized.
