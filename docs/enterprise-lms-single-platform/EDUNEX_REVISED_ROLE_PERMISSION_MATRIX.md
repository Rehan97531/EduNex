# EduNex — Revised Single-LMS Role and Permission Matrix

Date: 24 November 2026 (Asia/Karachi). Status: documentation/proposal only. Single EduNex LMS; no SaaS conversion. Current source facts are distinguished from recommendations. No source, existing reports, configuration, accounts or database records changed; no tests, services or integrations run.

## Existing authority and proposed roles

Current users.role values are admin/instructor/student. Registration fixes student; admin create/update APIs allow student/instructor only and protect existing admin targets (auth.js:61; admin.js:71-102). Assigned teaching access uses instructorFor (courses.js:31,259-294). Frontend Require/dashboardFor are flat-role UX checks. These facts are not twelve-role implementation.

No new global enum or automatic Super Admin assignment is recommended. Keep users.role readable and use approved supplemental grants plus course assignments. A student can also have an approved staff grant without losing enrolled learning. The Platform Owner is a separate governance principal with a reviewed bootstrap/recovery process, not an ordinary role, inferred email or existing admin flag.

Organization Admin is not required to represent a second organization. Recommendation: optional LMS Operations Admin alias, narrowly managing institutional operations beneath Super Admin. No organizationId, tenantId or separate dashboard is needed. Keep this candidate role pending Owner acceptance; do not silently remove it. Current test-only academy owner/manager/assistant roles are historical primitives, not new LMS role mappings.

## Permission matrix (proposal, not enabled)

S Super Admin; T Technical Admin; O Organization Admin / proposed LMS Operations Admin; I Instructor; L Student; C Course Manager; A Teaching Assistant; U Support Agent; F Finance Manager; Q Security Auditor; M Marketing Manager; G Parent/Guardian.

`P` explicitly granted single-platform responsibility; `C` assigned courses; `Self` own records; `Case` approved purpose-bound case; `Child` verified relationship and consent-selected data; `Agg` approved aggregates; `Req` request only; `E` separately approved emergency permission; `—` deny. `*` requires action-specific independent approval/step-up. All allow cells require current grant, resource conditions and minimum projection; P is not a wildcard.

| Capability | S | T | O | I | L | C | A | U | F | Q | M | G |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Operational overview | P | redacted P | P | C | Self | C | C | Case | finance Agg | security Agg | public Agg | Child |
| Identity/role administration | P* | Req | delegated P* | Req | Self profile | Req | — | Case Req | — | audit read | — | relationship request |
| Course create/edit/media | delegated P | E* repair | P | C/own draft | — | C | delegated C | — | — | — | public listing copy only | — |
| Course review/publish | independent P* | — | independent P* | Req | — | independent C* | Req | — | — | audit read | listing only* | — |
| Directory minimum | P minimum | — | P minimum | C minimum | Self | C minimum | delegated C | Case minimum | buyer DTO | evidence DTO | — | Child minimum |
| Progress/last activity | scoped P | — | delegated P | C | Self | delegated C | delegated C | Case explicit | — | evidence only | Agg | Child approved |
| Scores/submissions | scoped P | — | delegated P | C | Self | delegated C | delegated C | Case explicit | — | evidence only | — | Child approved read |
| Private Tutor/chats/notes | no default | E* exceptional | no default | shared excerpt | Self | shared excerpt | shared excerpt | Case explicit* | — | no default | — | no default |
| Enroll/revoke access | P* | — | delegated P* | Req | own free/paid flow | Req | — | Case Req | financial decision only* | audit read | — | own payer request |
| Course sales/receipts | finance grant | — | delegated finance | minimum delegated C | Self | — | — | Case minimum | P minimum | audit DTO | — | own payer receipt |
| Refund execution/config | P* | — | Req | Req | own refund request | — | — | Case Req | P* | audit read | — | own entitled request |
| Security policy/runbooks | P* | bounded P* | Req | — | own security actions | — | — | — | — | read evidence | — | own security actions |
| Audit read/export | scoped P* | operational evidence | scoped institutional evidence | — | own if supported | — | — | Case | finance evidence | read/export* | — | — |
| Public catalog/branding | delegated P | — | delegated P | own approved content | public read | C approved | — | — | — | audit read | P listing* | public read |
| Approval decisions | independent assigned lane* | E* only if approved | independent delegated lane* | academic lane* | — | independent academic lane* | — | — | finance lane* | review, not execution | listing lane* | own consent only |
| Guardian verification | oversight* | — | delegated verification* | — | consent where applicable | — | — | Case verification* | — | evidence read | — | verified request/consent |
| Own notifications/support | Self | Self | Self | Self/C | Self | Self/C | Self/C | assigned queue | Self | Self | Self | Self/Child |

## Mandatory constraints

Directory, progress and assessment permissions are independent; unauthorized fields are omitted, not zero-filled. Account role is never a private data ownership claim. Instructor, Course Manager and TA are constrained to their current assignments; support is case-limited, guardians child/consent-limited. Finance gets payment DTOs, not private learning, passwords or API credentials. Security Auditor cannot mutate logs or approve its own evidence export.

No simple union of roles can bypass explicit denies, independent approval, resource ownership, active enrollment or stronger authentication. Platform Owner approval does not automatically grant unrestricted private data access. Super Admin cannot silently self-grant or self-approve privileged operations. Technical Admin gets no standing financial/deletion/grant bypass; emergency authority remains pending.

Students can view their own scores and earned certificates without staff approval. Routine authorized study operations do not become manual approval requests. Publication/refunds/grants/configuration/export/deletion use the specific governance lanes in the approval report.

No SaaS subscriptions, tenant ownership, academy transfer, customer management or per-tenant isolation is part of this matrix. No role was created or enabled. Owner must approve naming, ceilings, independent approvers and exceptions before implementation.
