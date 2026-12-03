# EduNex — Proposed Twelve-Role Permission Matrix

Date: 24 November 2026 (Asia/Karachi). Status: READ-ONLY SOURCE AUDIT AND PROPOSAL; no implementation or data operation authorized. Owner separately authorized this new documentation-only folder. Current behavior, proposals and unverified runtime assumptions are distinguished below.

## Interpretation

All entries below are proposed, not enabled permissions. Deny by default. Every allow also requires verified identity, active grant/membership, resource scope, current policy revision and any approval obligation. Platform and academy scopes never combine implicitly. Existing legacy LMS role behavior is preserved through a separate compatibility policy.

Codes: **S** Super Admin; **T** Technical Admin; **O** Organization Admin; **I** Instructor; **L** Student; **C** Course Manager; **A** Teaching Assistant; **U** Support Agent; **F** Finance Manager; **Q** Security Auditor; **M** Marketing Manager; **G** Parent/Guardian.

Cell legend: `P` explicit platform capability; `N` own organization scope; `C` assigned course scope; `Self` own authorized records; `Case` approved time-bound support case; `Child` verified, consented child relationship and selected fields; `Agg` approved deidentified/aggregate DTO; `Req` may request, not execute; `E` separately approved emergency scope; `—` denied. `*` approval/step-up required for sensitive execution. Platform read authority does not mean access to private academy material.

| Capability/domain | S | T | O | I | L | C | A | U | F | Q | M | G |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Platform health/operations | P | P | — | — | — | — | — | — | — | P read | — | — |
| Platform overview aggregates | P | Agg | N | C | Self | C | C | Case | finance Agg | security Agg | marketing Agg | Child |
| Organization settings | P* lifecycle only | E* | N* | — | — | delegated C | — | Case read | — | audit read | branding only | — |
| Membership/role grants | P* named platform grants | Req | N* within ceiling | Req | — | Req | — | Req | — | audit read | — | — |
| Course create/edit | no private bypass | E* repair only | N | C | — | C | delegated C | — | — | — | public copy only | — |
| Course review/publish | approved platform moderation only* | — | N* independent reviewer | Req | — | C* independent reviewer | Req | — | — | audit read | listing only* | — |
| Lesson/video/asset management | no private bypass | E* | N | C | — | C | delegated C | — | — | — | approved public assets | — |
| Enroll/revoke student access | Req/approved exception* | — | N* | delegated C* | own free/paid flow | delegated C* | — | Case Req | financial decision only* | audit read | — | — |
| Student directory | aggregate/minimum | — | N minimum | C minimum | Self | C minimum | delegated C minimum | Case minimum | buyer DTO only | approved audit DTO | — | Child minimum |
| Progress/engagement | aggregate | — | N with progress.read | C with progress.read | Self | C with progress.read | delegated C | Case explicit | — | scoped audit evidence | Agg | Child approved |
| Scores/submissions/grading | aggregate only | — | N with assessments.read | C | Self | delegated C | delegated C | Case explicit | — | scoped audit evidence | — | Child approved read |
| Private Tutor/chats/notes | — | E* exceptional | no default access | shared excerpts only | Self | shared excerpts only | shared excerpts only | Case explicit* | — | no default access | — | no default access |
| Course payment records | P finance grant only | — | N finance permission | delegated C minimum | Self | — | — | Case minimum | N or P explicit finance scope | audit DTO | — | own payer receipts only |
| Refund execute/reconciliation | P* | — | Req | Req | own request | Req | — | Case Req | explicit N/P* | audit read | — | own request where entitled |
| SaaS subscriptions/plans | P* | — | N billing permission | — | — | — | — | Case read | P finance* or N invoices | audit read | public pricing only | — |
| Security audit/export | P* scoped | P scoped | N relevant | — | own access history if supported | — | — | Case | finance audit DTO | P/N explicit, read/export* | — | — |
| Approval decisions | authorized independent lane* | E* only if policy allows | authorized N lane* | assigned academic lane* | — | assigned academic lane* | — | — | finance lane* | review/read, not execute | marketing lane* | relationship consent only |
| Guardian relationship management | governance oversight* | — | verify/request N* | — | consent/revoke where applicable | — | — | approved verification case* | — | audit read | — | verified request/consent |
| Notifications/support | own authorized inbox | own ops inbox | N/own | C/own | Self | C/own | C/own | assigned queue | own finance inbox | own security inbox | own marketing inbox | Child/own |

## Binding rules

1. Platform Owner is outside this matrix: owner governance decisions authorize named, bounded platform grants and policy changes. That does not create standing access to student private data. No automatic admin promotion.
2. Organization Admin is an academy capability bundle. Existing academy ownership is a verified relationship/attribute, not a Platform Owner role. Only that relationship or separately approved authority can transfer ownership or grant billing privileges.
3. Super Admin has no wildcard `*` capability, no automatic self-approval, no default raw AI conversations or credentials. Technical Admin cannot approve its own grants, silently modify finance, activate tenancy or deploy without authorization.
4. Course publishing and financial execution must check action-specific independent approval; Marketing Manager may manage approved public listing metadata without editing curriculum or publishing private content.
5. Finance Manager scope must be explicit: platform SaaS finance and academy course finance are separate bindings. A grant in one does not authorize the other. Live/test/demo/unclassified remain separate by currency.
6. Security Auditor reads controlled evidence, never edits it, grants itself access, approves its own export, or receives standing passwords/tokens. Support Agent case access expires and has no default grade/refund/role mutation.
7. Guardian is a verified relationship plus permissions, never inferred from surname, email or payment. No access to another child's records, private Tutor history or other academies. Adult learner consent/revocation, minor protection and evidence requirements need owner/privacy review.
8. Unauthorized progress, scores, finance and private fields are omitted, never replaced with misleading zeroes. `students.read`, `progress.read` and `assessments.read` are independent.
9. Multiple role grants cannot resolve conflicts by blindly unioning all permissions: explicit denies, separation of duties, resource scope and approval obligations take precedence.

## Owner review required

Approve the bundle ceilings, independent reviewer lanes, publishing policy and exceptions, guardian data fields/consent, support-case purposes, finance scopes, retention and emergency rules. Existing D1–D6 policies remain approved; these twelve-role bundle details are recommendations only.
