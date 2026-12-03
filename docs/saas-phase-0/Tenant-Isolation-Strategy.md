# Tenant Isolation and Permission Strategy

## Verified gap

server/db.js returns native collections. Current security is global-role, assignment, user ownership and enrollment based. Active tenant middleware/models were removed. The historical 124-route design is useful context, not implemented isolation.

OWASP identifies context, query, cache, async and blob isolation as distinct multi-tenant controls; this design covers each rather than relying only on UI hiding or an ORM hook. [OWASP Multi Tenant Security](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html)

## Context resolution

1. Authenticate the unchanged global session/user.
2. Resolve an academy from a canonical resource/path or verified hostname.
3. Verify active membership or the appropriate own enrollment/public-resource policy.
4. Build an immutable, server-created context containing tenant/user/purpose/revision/permissions/assignments.
5. Reject conflicting path/header/body/query selectors.
6. Validate requested resource and all referenced resources against this same context.
7. Authorize the exact capability and data projection.
8. Execute a scoped repository operation; audit privileged actions/denials.

Private routes fail closed on absent/unknown/inactive/forged contexts. Missing tenantId is not a compatibility wildcard. Only a reviewed legacy adapter may resolve approved legacy resources to their designated academy.

## Role and capability matrix

Legend: Own = own academy/purpose; Assigned = assigned courses only; Review = separately approved purpose-limited exception.

| Capability | SaaS Owner | Technical Admin | Academy Owner | Academy Manager/staff | Instructor/TA | Student |
|---|---|---|---|---|---|---|
| Platform business metrics | Explicit grant | Denied unless separately granted | No | No | No | No |
| Plan/policy publication | Explicit financial/config grant | No default | No | No | No | No |
| Platform grants/security | Explicit governance grant + stronger verification | No self-grant | No | No | No | No |
| Registry/subscription metadata | Explicit purpose | Review/minimum metadata | Own | Delegated | No default | No |
| Academy settings/branding | No teaching override by default | Review | Own | Delegated | No default | No |
| Team invitations/membership | No implicit academy role | Review | Own | Delegated | No self-escalation | No |
| Create/edit/publish courses | Only separate academy authority | No default | Own | Delegated | Assigned + explicit capability | No |
| Student progress | No platform-wide learning-content browse | Review | Own teaching purpose | Delegated | Assigned minimum | Own |
| Quizzes/assignments/certificates | Separate academy authority | No default | Own | Delegated | Assigned | Own permitted submissions |
| Course sales/refunds | Explicit platform summary or reviewed finance purpose | No default | Own finance capability | Explicit delegation | No default | Own purchases/requests |
| SaaS invoices/renewal | Explicit platform finance | No default | Own billing capability | Explicit delegation | No default | No |
| Private AI/notes | No default | Explicit exceptional review | No default | No default | Only deliberately shared course work | Own authorized context |
| Support messages | Appropriate support audience/grant | Assigned/reviewed ticket scope | Own academy audience | Assigned | Assigned course support | Own ticket |
| Public catalog/preview | Deliberate public DTO | Same public rule | Same public rule | Same public rule | Same public rule | Same public rule |

Role names do not override resource checks. A global instructor account may also be a student elsewhere; future course access must use enrollment rather than assuming a single global role is sufficient.

## Native repository coverage

Require context on find/findOne/count/distinct, update/delete, upsert/replace, aggregation and bulk operations. Prevent ownership-key mutation and foreign-ID upsert rebinding. Scope every lookup/facet/union/graph operation or reject unsupported forms; joins and exports need the same ownership constraints as direct reads.

Global repositories are explicit: identity, public provider metadata, approved platform finance, personal libraries and anonymous usage. They must not be reachable as a fallback from a failed tenant lookup.

Pass verified context and Mongo session through nested helpers. A Mongoose schema validator does not authorize native collection access. Review every source route in [Inventory](Source-Inventory.md), including /admin, /studio, reports, public discovery and maintenance entry points before enabling independent writable academies.

## Student continuity versus acquisition

Existing enrolled learning is not the same permission as a new sale/publish/enrollment. After subscription expiry/grace:
- Preserve authorized lesson access, progress, quiz submission and eligible certificates.
- Gate new acquisition/publishing and costly operations according to the approved action policy.
- Keep grading/correction/support needed to fulfil existing learner rights narrowly available.
- Apply security/fraud suspension and valid course refunds as separately reasoned/audited controls, not billing shortcuts.

The precise cost policy for paid AI/live sessions and learner hosting duration remains a business approval item.

## Files and offline resources

Server verifies tenant/course/user enrollment, resource reference and download permission before bytes or signed URLs are issued. Filenames/storage keys never establish ownership. Shared files need reviewed grants; uploads verify actual content/type/size and plan storage allocation.

Offline browser files currently use user/course/resource keys and a client-controlled account marker. Add tenant/context/version associations only through reviewed migration. Do not erase historical downloads automatically or promise immediate remote revocation of downloaded ZIPs, offline PDFs or YouTube embeds.

## AI isolation

Authorize canonical course/enrollment before lexical retrieval, PDF attachment or provider call. Bound selected material by tenant/course/lesson/version. Keep user/tenant/course conversations separate, including follow-up/regeneration/export/clear.

Do not reidentify anonymous cleared usage. Instructor metrics may show minimum authorized usage/teaching evidence, not students' entire private conversations. Tenant configuration cannot expose another tenant's provider secrets or authorize model training on private data by default.

## Public videos and private associations

Shared YouTube metadata is permitted public data. Channel/topic selections, approved course assignments, query context and course-version jobs remain scoped. Course IDs cannot be changed to discover private curricula through recommendation endpoints. Private descriptions sent into external searches require explicit content policy.

No download/proxy/extraction of YouTube streams. Embedding restrictions and provider quota errors remain explicit.

## Background jobs, caches, analytics and notifications

Jobs carry canonical tenant/resource IDs and verify current ownership/state on execution. Expired leases/retries cannot resurrect stale authority. Tenant usage/cost counters and cache keys include the correct context.

All joins, CSV exports, reports, notification recipients, support attachments and email audiences enforce purpose/tenant scope. Platform SaaS analytics do not query private teaching content to fill dashboard cards.

## Domains and emergency support

Verified domain mapping is a resolver input, never sole authorization. Unknown/ambiguous hosts fail closed. Trust proxy headers only from approved infrastructure; do not infer tenant from arbitrary Host/X-Forwarded-Host or unverified browser fields.

Emergency access proposal: named operator, approved ticket/purpose/resource scope, short explicit expiry, stronger authentication, audited actions and revocation. Exact approval/recovery rules remain deferred in the historical approval record; no blanket Technical Admin bypass is authorized.

## Mandatory negative tests

Academy A cannot read/change B courses, students, orders, invoices, AI chats, files, jobs, membership or analytics by changing path/body/query/header/IDs. Also test missing context, global admin without a platform grant, student escalation, assigned-course bypass, nested foreign assets, exports, public previews, shared metadata and legitimate multi-academy own access.

See [Testing Plan](Testing-Plan.md) for concrete cases and legitimate-control paths.
