# EduNex — Product Requirements Document

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## 1. Product and problem

EduNex helps educators organize lessons, administer course access and support learning with AI. Students need a clear next lesson; instructors need reliable authoring and feedback workflows; administrators need controlled course/user/learning operations. The SaaS vision adds independently operated learning organizations only after approved security, ownership and commercial work.

## 2. Users and authority

| Persona | Current application representation | Product goal |
|---|---|---|
| Anonymous visitor | Public routes | Understand the product and discover public courses |
| Student | users.role = student | Learn from authorized courses and view own records |
| Instructor | users.role = instructor | Access assigned teaching workflows and owned AI drafts |
| LMS administrator | users.role = admin | Existing institutional management and course review |
| Platform Owner | Separate governance principal, not public registration | Approve business/governance direction |
| Super Admin / organization operators | Proposed explicit authority, not automatic legacy roles | Future bounded platform/organization operations |

The three existing roles must not be silently renamed, promoted or expanded into a 12-role/tenant system.

## 3. Goals and exclusions

Goals: preserve the working LMS; professional six-page marketing; reliable learning/authoring; honest AI/media failure states; backend ownership and permission enforcement; evidence-based staged development.

Not delivered by this PRD: tenant activation, subscription checkout, merchant onboarding, live payment activation, emergency authority, succession, production deployment or full governance integration.

## 4. Feature requirements and evidence status

| ID | Requirement | Current status / implementation source |
|---|---|---|
| FR-01 | Student registration, verification, login, reset and sessions | Source implemented: server/auth.js and account UI |
| FR-02 | Public discovery and course details with private content excluded | Source implemented: server/courses.js |
| FR-03 | Course details, sections, lessons and valid quizzes | Course validation and existing builders implemented |
| FR-04 | Review/publication with existing permissions | Existing admin status workflow; independent governance approval is not integrated |
| FR-05 | Enrollment, authorized learning, progress and eligible certificates | Source implemented in learning.js |
| FR-06 | Instructor assignment, roster and field-level permissions | Selected reads implemented; full permission coverage remains partial |
| FR-07 | Course-aware Tutor with provider selection/failure handling | Existing adapters; provider availability not verified |
| FR-08 | Course-name-to-original-editable-draft generation | Existing AI creator; no automatic publication |
| FR-09 | Authorized reference retrieval and video discovery/matching | Existing services; failure may leave a draft needing video review |
| FR-10 | Student course checkout and verified fulfillment | Existing Stripe paths; live configuration not inspected or activated |
| FR-11 | Clearly separated payment simulation | Existing demo services; not actual revenue |
| FR-12 | Six marketing pages with current/planned distinctions | Source implemented, CSS refinement and previous build complete; browser acceptance pending |
| FR-13 | Server-backed assignments, messaging and calendar | Not complete; some browser-local previews exist |
| FR-14 | Organization membership and full isolation | Dormant/test-only foundations; production activation not approved |
| FR-15 | Configurable SaaS plans, subscription lifecycle and entitlements | Proposed, not operational |
| FR-16 | Branding, custom domains, live classes and payouts | Future, separately approved scope |

## 5. Core user journeys

1. Visitor → homepage/features/solutions → learning hub/catalog → existing Student registration.
2. Student → verified account → free enrollment or approved course payment → authorized player → completion/quiz rules → eligible certificate.
3. Instructor → assigned studio/AI creator → editable draft → existing submission → administrator review → publication.
4. Administrator → course/user/learning operations within current controls. H1 means this is not yet independent approval-bound enterprise administration.
5. Future organization → verified membership → scoped operations → versioned plan/entitlements. This is a proposal, not a current registration flow.

## 6. Acceptance criteria

- Unauthenticated or foreign users cannot retrieve private lessons/drafts/downloads.
- Registration cannot assign instructor/admin/Owner privileges.
- Existing students retain authorized access when a public listing is unpublished, according to current learning rules.
- AI generates drafts only; retries do not blindly create duplicates; provider quota remains separate from local application admission.
- Current AI creator admits five distinct new requests per user per UTC day in source. This is not five published courses, a provider quota upgrade or a SaaS entitlement.
- Denied progress/assessment fields are omitted, never invented as zero.
- Course price is integer minor units; 60 USD cents displays as $0.60, not $60.
- Demo/provider-test/live/unclassified financial records are not interchangeable.
- No invented testimonials, prices, customer metrics or commercial entitlements.
- Contact remains unpublished until a real approved channel exists.
- Marketing build success is not responsive/accessibility/production acceptance.

## 7. Non-functional requirements

WCAG 2.2 AA is a target requiring actual verification. Define measurable performance budgets after a baseline, rather than inventing availability or load guarantees. Preserve data integrity, secure cookies/credentials, least privilege, bounded provider timeouts, privacy, auditable administration and recoverable releases.

## 8. Success measurement and decisions

Proposed measures: successful enrollment-to-learning journeys; generation failure/retry rate; task completion time; accessibility defects; unauthorized-access rejection; verified payment fulfillment/reconciliation; build and regression status. Current numeric baselines and business targets are unknown.

Owner decisions: SaaS operating model, legacy ownership treatment, prices/quotas, plan entitlements, merchant settlement, expiry protections, governance lanes, evidence retention and release authority. No defaults are approved by this document.
