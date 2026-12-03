# EduNex — Security, Permissions and Owner Governance

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Current controls

Existing session/password handling, known role gates, canonical API paths/IDs, selected inclusion-only user projections, request-local permission adapter, course ownership/enrollment checks, mutation-origin/content-type checks and Helmet/CSP exist in source. This is not an independent penetration test or proof of complete coverage.

Current permission registry includes courses.read, students.read, progress.read, assessments.read, sales.read, users.read, learning.self, profile.self, courses.ai.owned and legacy.admin. Legacy admin is not Super Admin or Owner. Restrictions intersect existing rights rather than blindly unioning grants.

Students.read means minimum directory; progress.read means completion/engagement/activity; assessments.read means quiz scores/pass/details. Unauthorized fields must be omitted. Future restricted consumers need M3 work before rollout.

## Open findings

| ID | Current finding | Required remediation/evidence |
|---|---|---|
| H1 — OPEN High | Sensitive legacy operations are not independent approval-bound | Ratified action/actor/lane rules; no self-approval; action/resource/revision binding; expiry, one-use execution and all covered entry points |
| H2 — OPEN High | Ordinary audit inserts do not guarantee atomic durable independently tamper-evident evidence | Atomic business/evidence or approved outbox, restricted authority, independent anchoring/retention, failure/recovery tests |
| M1 | Fine-grained permission coverage partial | Complete route/service/job/helper policy inventory; no reliance on role-only alternate paths |
| M2 | Financial queries lack full verified-live/test/unclassified/currency classification | Gross collections, confirmed refunds and net by currency; no false live revenue |
| M3 | Some frontend consumers assume full fields | Permission-aware rendering; omitted fields remain omitted |
| M4 | Full legacy/nested/proxy ID compatibility unverified | Approved record/URL inventory and direct negative tests; no silent ID rewrite |
| M5 | Harness cleanup can strand owned resources on failure | Fail-safe owned-handle finalization without deleting uncertain targets |
| M6 | Replica/browser/MFA/operations assurance incomplete | Actual authorized evidence; no inference from unit/build success |

These are retained findings, not newly demonstrated incidents. Historical source line numbers can drift; use current functions plus original review for evidence.

## Protected governance

Nine protected files:
- server/governance/canonical.js
- server/governance/registry.js
- server/governance/authority.js
- server/governance/models.js
- server/governance/approvals.js
- server/governance/audit.js
- server/lms-governance.test.js
- docs/EDUNEX_P2_A1_IMPLEMENTATION_REPORT.md
- docs/EDUNEX_P2_A1_SHA256_MANIFEST.json

Original SHA evidence and private receipt remain protected. P2-A1 is synthetic/in-memory and non-executing; it is not a real Owner/grant service or durable audit infrastructure. Do not integrate it merely because this handbook describes it.

P1-C private implementation remains incomplete/stopped; do not copy it. P2-A2/B/C/D are not authorized by documentation. Independent Review Committee remains paused; no emergency override.

## Owner identity and future governance

Platform Owner remains separate from an ordinary assignable role. No automatic promotion from Admin/Super Admin. O1 Primary + Backup Owner and trigger selections are recorded; unratified subsections remain pending. No real identities, MFA, succession, recovery or grants are provisioned here.

Future sensitive operations need independent approval lanes, conflict checks, expiry, evidence and execution binding. Owner authority is not permission to self-approve a conflicting action. Exact production policy requires ratification.

## Privacy, secrets and files

Keep credentials, raw reset/session tokens, medical/succession evidence, real student identities and financial details out of fixtures/screenshots/logs. Protect downloads and personal history with backend ownership/enrollment checks. Treat course text and external media metadata as untrusted prompt data.

No .env secrets, database records or real credentials were inspected for this package. Do not interpret documentation of configuration names as permission to enable providers.

## Activation blockers

Production security certification, independent audit durability, full tenant isolation, live commercial reporting, privileged MFA/recovery, tested restore procedures and approved browser assurance are not established. Marketing polish cannot remediate H1/H2. Source-preservation checks do not prove runtime security.
