# EduNex — SaaS UI/UX Design System Proposal

Date: 24 November 2026 (Asia/Karachi). Proposed design/requirements only. No UI/source/configuration/data implementation, tests, services, providers, migrations or deployment. Existing reports and protected P2-A1/evidence remain unchanged.

## Product design and reuse

Target a clear, accessible education-business product while keeping the existing LMS identity and learning flows. Existing foundation: PublicLayout, WorkspaceLayout, common.jsx, Dialog/Avatar, Header/DiscoveryPalette, CourseCard, Charts, useRequest/API helpers, styles.css and styles/product.css/workspaces.css. React Router role groups and current public course links remain. No frontend replacement, UI dependency or Framer Motion install is proposed by default; CSS transitions and existing components suffice unless a justified later package is approved.

Current landing is student/course-oriented (`Landing.jsx:39–44`); instructor editor is restricted outside admin/AI-draft conditions (`Studio.jsx:103`). Existing messaging/calendar/assignment grading are browser previews. A premium visual restyle cannot imply these are production organization services.

## Design tokens — proposed semantic layer

Reuse and consolidate current token meanings rather than rewriting all selectors at once. Existing product.css already defines --bg/--white/--base/--muted/--line/--purple and dark equivalents. Introduce semantic aliases through a reviewed style-only package if approved; do not silently change all legacy colors.

| Category | Proposed standard | Validation |
|---|---|---|
| Color | Navy/indigo navigation, blue primary actions, violet selected/AI accents, neutral surfaces; semantic success/warning/danger/info | Both themes contrast-measured; color never sole status indicator |
| Typography | Existing sans-serif fallback; optionally self-host approved Inter or equivalent later | Readable body and form labels, bounded headings, no new network font dependency by default |
| Spacing | Consistent 4/8-based scale; generous page gutters and section rhythm | Small mobile widths retain usable fields and actions |
| Surfaces | 8–16px radius, restrained border/shadow, one primary action per region | No excessive glass/gradient behind dense text/data |
| Motion | Short opacity/transform transitions, reduced-motion support | No fake generation percentage, auto-advancing distracting hero or blocking animation |
| Focus/access | Visible keyboard focus, semantic landmarks/headings, labels/errors, skip link | Accessible tab order, dialog focus/escape/restore and target sizing |
| Data | Currency-aware integer amounts, date/timezone labels, meaningful units/status provenance | Demo/test/live labels persistent; no unknown value presented as zero/real revenue |

Suggested layout checkpoints are design targets, not verified tests: 360px phone, 768px tablet, 1280px desktop and wider. Use content-driven breakpoints; handle long names/localized text, Roman Urdu and tables without page-level horizontal overflow. Tables may have an explicitly labeled local scroll container on small screens.

## Four coherent experiences

1. Public SaaS marketing: product navigation, ample whitespace, benefit-led content, authentic dashboard illustration.
2. Platform control center: separate business/system navigation, authorized aggregates and operational detail; no default private student-record access.
3. Organization owner/instructor workspace: organization selector with clear active context, courses/students/billing/branding; reuse existing teaching tools.
4. Student academy/learning: instructor/organization branding, personal courses and focused player; no SaaS administration navigation.

Platform Owner and Super Admin may use a common authorized control-center shell while retaining separate authority. Existing LMS Admin is not automatically routed into it. A student-in-one-org/instructor-in-another selects a verified context; UI switching does not issue backend authority or mix caches.

## Public website specification

Navigation: Logo, Product, Solutions, Features, AI Learning, Pricing, Resources, About, Login, Get Started. Use Get Started Free only once a genuine approved available free plan exists. Dropdowns keyboard-accessible, mobile menu focus-managed and dismissible. Preserve direct student access to /explore, course URLs and login.

Hero: headline “Build, Manage & Grow Your Online Learning Business with EduNex.” Supporting text explains teaching/student/course tools. Primary CTA navigates to genuinely implemented entry; secondary Book a Demo opens an actual authorized contact form/booking link once configured. Before that, use an honest contact route rather than a decorative button or fake confirmation.

Right-side dashboard illustration is explicitly labeled illustrative when synthetic; it cannot impersonate live customer analytics. No fake testimonials/logos/rating or invented adoption count. Existing catalog course/student/certificate counts are not active-organization/subscription metrics; do not relabel them. Hide unsupported trust numbers rather than fabricate them.

Sections: feature cards, solutions (schools/universities/academies/training/corporate/creators), four-step onboarding explanation, AI feature selector, dashboard previews, branding, pricing, FAQ and final CTA. Clearly label planned capabilities such as live conferencing/custom domains/AI planner when not implemented. An interactive AI section can switch explanatory panels; it must not pretend to execute generation or send provider requests.

Pages: About, Contact, Features, Solutions, Pricing, FAQ, Resources, Privacy, Terms, Security Overview, Help Center and Request a Demo. Legal/security copy needs approved factual policy, not a generic compliance certification. Footer mirrors genuine routes and verified social links; hide unconfigured links. Blog/resources may start as curated static approved content, not empty fake publishing APIs.

## Pricing and subscription screens

Candidate tiers: Free/Starter, Professional, Business, Enterprise. Names/features/availability are proposals. Backend-approved offer versions supply price, currency, interval, benefits, quota semantics, discount and recommendation. Missing data yields unavailable/explanation, never a made-up number or unlimited entitlement. Preserve historical manual-renewal/grace decisions pending explicit reconciliation; do not advertise automatic billing without approval.

Show quote purpose/environment, amount/currency, validity and renewal terms before submission. Demo checkout never requests real card information; show persistent DEMO labels and simulated amounts separately from real billing. Success redirect is “checking payment” until server-verified status. Pending/rejected/failed/expired/cancelled/active states have useful next actions, with idempotent retry and no duplicate enrollment/term.

Expiry UI explains which academy management actions are restricted, how to renew and how existing student learning remains protected by the approved policy. Do not threaten data deletion. Existing agreed quote/term prices remain visible after plan changes. Invoices distinguish demo documents from actual financial invoices/receipts.

## Onboarding workflow and guardrails

Target: account -> email verification -> organization details -> approved plan selection -> permitted activation -> bounded team invitation -> first draft course -> organization overview. Save resumable steps only after real backend support. Individual/instructor/student entry choices express intent, not global elevated roles. Organization owner authority arises only from verified controlled provisioning.

Existing login/registration remain usable for students and existing identities; do not create duplicate accounts if a verified eligible user starts an organization. Invitation acceptance checks recipient, scope, expiry, current member state and seat quota. Failure states preserve work and never activate from client flags. Current “register” remains student registration until a separately approved onboarding package changes the contract safely.

## Dashboard/navigation requirements

| Experience | Main navigation | Data/action behavior |
|---|---|---|
| Platform | Overview, Organizations, Users, Platform Admins, Plans, Subscriptions, Payments, Invoices, Marketplace, Revenue, AI/Storage Usage, Support, System Health, Audit/Security, Integrations, Settings | Permission-filtered approved data; queries paginated/date-filtered; purpose-based drilldown; sensitive actions show exact independent approval state |
| Organization | Overview, Students, Instructors, Courses, Categories, Enrollments, Assignments, Quizzes, Certificates, Live Classes, Payments, Subscription, Analytics, Notifications, Branding, Settings, Support | Active organization always visible; only its authorized records; omit unavailable features until entitlement/backend exists |
| Instructor | Overview, Courses, AI Creator, Students/Progress, Assessments, Assignments, Analytics, Notifications, Profile | Assigned course access; directory/progress/assessment fields independently rendered; no fake grading/live controls |
| Student | My Learning, Catalog, Continue, Lessons, Resources, Quizzes/Assignments, Certificates, Tutor, Progress, Personal Notes, Notifications, Orders/Profile | Own records and authorized academy courses; context-aware branding; no platform controls; multi-academy purchases under global identity |

Each implemented navigation item needs a genuine interface/API/action contract. Do not ship 20 decorative menus to imply completeness; sequence modules with purposeful empty states. Premium navigation remains restrained and responsive.

Metrics need approved definitions: active organization/student windows, unique students versus enrollments, completion denominator, revenue basis/currency and source, storage/AI units. MRR/ARR versus collected/recognized revenue are distinct. Date comparisons show separate correctly labeled periods/timezones, not smoothing or fabricated trend points.

## Course/learning workflow

Reuse CourseEditor, CourseCard, Quiz, Player, TutorPanel and video selection components. Organization staff permission/assignment determines create/edit/submit/review/publish. Existing lifecycle enums remain; proposed “Approved” must be approval/listing metadata unless a separately reviewed state migration is justified. New courses start private/draft. AI saves original editable drafts and submits for human review; no auto-publication.

Student player retains responsive video, actual progress, lesson navigation, resources, quiz rules and certificate eligibility. Resume from last lesson is not proof of video-position resume; add position tracking only with actual playback/provider support and tested privacy/data contracts. Last lesson opened never means course completed. Offline access behavior must be explicit, including exported material revocation limitations.

## Component/state contract

Reuse Button/Form/Table/Card/Dialog/Avatar/Stat/Chart patterns; add minimal consistent pagination/filter/status/toast variants only where required. Each asynchronous screen has loading/skeleton, empty, error/retry, partial provider failure, unauthorized and success states. Errors are actionable without stacks/secrets. Sensitive actions show resource, exact changed values, consequences and approval state; a confirmation dialog is not an independent approval.

Do not convert omitted unauthorized fields to zero or “No attempts.” Use “Not authorized” or hide the column based on server-supplied safe capabilities. Existing InstructorOverview currently assumes full metrics and needs this adaptation before limited roles. Use stale-data indicators/refresh and optimistic UI only where conflict/reconciliation semantics are safe; financial/privileged success requires server confirmation.

## Acceptance plan — not executed

Future approved UI packages: production build, 360/768/1280 browser checks, keyboard/screen-reader spot checks, both themes, long content, slow/error/empty responses, field-permission variants, account/organization switch and payment-mode labels. Verify old deep links, free/paid enrollment/player/AI/certificates, authenticated redirects and network requests. Record actual results and limitations; no current UI changes or new browser verification is claimed.
