# EduNex — Project Handbook

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Start here

EduNex is an existing React/Vite + Express + MongoDB learning platform with a public SaaS marketing experience. A multi-tenant subscription business is the product direction, not an activated capability. This handbook documents the current code and separately labels future requirements.

This is a new documentation-only package. It does not replace the root README, rewrite historical reports, authorize execution, grant roles or approve a release. No credentials or private database records were collected.

## Documentation map

| Document | Audience and purpose |
|---|---|
| [PRD](PRD.md) | Product requirements, scope, personas, feature status and acceptance |
| [UI/UX](UI_UX_DESIGN.md) | Six marketing pages, themes, components, motion and accessibility |
| [Architecture](Architecture.md) | Current modules, request/data flows and proposed SaaS boundaries |
| [Setup](PROJECT_SETUP.md) | Initialization, prerequisites, command effects and safe local setup |
| [Implementation roadmap](IMPLEMENTATION_ROADMAP.md) | Controlled delivery phases and Owner gates |
| [Feature development](FEATURE_DEVELOPMENT.md) | How to extend existing behavior without breaking it |
| [Integrations](INTEGRATIONS.md) | AI, YouTube, SMTP, payments, offline and application integration |
| [Database](DATABASE_DESIGN.md) | Current records, relationships, indexes and future schema proposals |
| [API](API_REFERENCE.md) | Current mounts, representative exact endpoints and security contracts |
| [Testing & QA](TESTING_QA.md) | Existing suite inventory, evidence limits and planned test matrix |
| [Security & governance](SECURITY_GOVERNANCE.md) | Roles, protected boundaries and open H1/H2/M1–M6 |
| [Release & rollback](RELEASE_ROLLBACK.md) | Build artifacts, release gates, recovery and operational ownership |
| [Evidence & decisions](EVIDENCE_DECISION_REGISTER.md) | Source references, historical results and unresolved decisions |

## Current capability summary

Source-implemented: authentication; three legacy roles; course catalog and curriculum; enrollment and learning; quizzes and certificates; instructor/admin workflows; AI Tutor; AI Course Creator; YouTube/video services; Stripe course-payment and separate demo-payment paths; six marketing pages.

Limited/browser-local: some assignments/grading, messages, calendar/reminders, notes and preferences. These are not a complete server-backed collaboration product.

Planned/not activated: organization onboarding, operational subscriptions/entitlements, white-label/custom domains, dedicated tenant administration, payouts and live conferencing.

Conditional/provider-dependent: AI output, YouTube discovery/playability, SMTP delivery and course checkout. Source presence does not prove live configuration or availability.

## Commands: understand effects first

| Command | Effect |
|---|---|
| npm.cmd ci | Installs locked dependencies; writes node_modules. Not run for this package. |
| npm.cmd run build | Writes/replaces generated dist assets. Not a deployment. |
| npm.cmd run dev | Starts Express and Vite; DB connection creates indexes; startup may sync demo records and start discovery work. |
| npm.cmd start | Starts Express with built dist; same backend/data/provider considerations. |
| npm.cmd run local | Starts owned local MongoDB, seeds demo data and launches the app. Not a read-only command. |
| npm.cmd run seed | Database/account/catalog writes. Fresh authorized disposable targets only. |
| npm.cmd test | Includes isolated database processes and HTTP tests; requires explicit test authorization. |

Do not copy historical root README seeding, upgrade or existing-service test instructions into a production workflow. Use [Setup](PROJECT_SETUP.md) and [QA](TESTING_QA.md).

## Non-negotiable boundaries

Keep existing user/course/enrollment/payment IDs and data; preserve routes and auth. No live providers, production activation, migrations, new roles or governance integration are authorized by documentation.

H1/H2 remain OPEN; P1-C is stopped; P2-A1 remains synthetic/unintegrated and protected. Browser verification remains blocked pending approved isolation. The Independent Review Committee remains paused.

## How to maintain this handbook

Update only through an approved documentation change. Link evidence and identify whether a claim is source-inspected, historical, newly executed, planned or unknown. Never overwrite original SHA evidence or convert a pending Owner decision into approval.
