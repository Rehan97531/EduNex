# UI/UX Design Specification

**Design contract only. No screen/component/style has been implemented in this phase.**

## 1. Five distinct experiences, one design system

| Experience | Primary user task | Navigation / visual hierarchy |
|---|---|---|
| EduNex public SaaS website | Evaluate infrastructure and start an academy | Marketing header, feature/solution/pricing journey |
| SaaS business console | Operate instructor subscriptions and company revenue | Platform sidebar; business metrics, not private learner data |
| Academy owner/instructor | Teach and operate own academy | Clear academy identity, course/students/sales and renewal context |
| Academy public website | Discover a specific instructor's teaching | Tenant brand, scoped catalog/instructor profile and student login |
| Student workspace | Continue purchased learning | Current academy/course first, existing player/Tutor/progress reused |

Current PublicLayout, Header, WorkspaceLayout, common controls, Dialog, PageTitle, useLoad/useAction, charts and CSS layers should be extended. Do not replace the entire frontend or globally restyle legacy pages before their regression/contrast checks.

## 2. Design tokens and layout

Reuse current semantic variables from styles/product.css and innovation.css:
- Existing light surfaces: --bg #f6f7fb, --white #fff, --base #19172c, --purple #633ad9.
- Existing dark surfaces: --bg #13121d, --white #1e1c2b, --base #f5f1ff, --purple #7750e4.
- Existing spacing/radius/control tokens include .375/.75/1.125/1.5/2rem, .875/1.25rem radius and 2.75rem control height.

Proposed SaaS-specific aliases may introduce navy sidebar and blue secondary accents within scoped layouts. Confirm measured WCAG AA contrast before accepting final color pairs. Preserve saved user theme; do not reset local preferences or let custom academy colors remove contrast/focus visibility.

Proposed desktop container 1200–1280px; spacing 24–48px between major sections. Sidebar roughly 240–256px expanded / 72px collapsed. Use the existing system-font approach; no paid font or new dependency assumed. Transitions around the existing 160ms token, disabled for reduced motion.

Target widths: 320–479 mobile, 480–767 large mobile, 768–1023 tablet, 1024+ desktop. These are proposed layout test bands, not a requirement to replace all existing breakpoints. Controls should remain touch-friendly, tables scroll within their container and content must not cause page-wide horizontal overflow.

## 3. SaaS public website

### Header

EduNex logo → Home / Features / Solutions / Pricing / How It Works / About Us / Contact → Login / Start Your Academy. On narrow screens use an accessible drawer; retain visible sign-in/start actions without crowding.

Existing course catalog/student links remain reachable through a clear “Student learning / Find your academy” route and legacy compatibility links.

### Hero

Two columns on desktop:
- Left: “Launch Your Own Online Academy with EduNex”; concise infrastructure value description; Start Your Academy and Explore Features.
- Right: academy-management dashboard layout preview, not company private revenue. Any illustrative preview must be labeled “Product layout preview”; no fake counters shown as live customers/revenue.

On mobile, message/CTA first and preview below. Use restrained color surfaces/gradients; preserve readable spacing and reduced motion.

### Homepage sections

1. Hero and value proposition.
2. Feature grid: academy, courses, students, AI, YouTube, assessments, certificates, live classes, analytics, course payments, branding, progress.
3. Solutions for individual teachers/coaching/academies; avoid claims of institution-scale capability without tests.
4. Four-step process: instructor account → plan → verified academy activation → teach.
5. Four configured term cards.
6. Why choose EduNex: infrastructure reuse, independent academy, professional learning, AI tools, analytics and secure operations.
7. FAQ, support/contact path and real legal/footer links.

Live classes, server collaboration and other missing features must be marked planned or excluded from current-plan promises until implemented. Do not invent testimonials, customer logos or production analytics.

### Pricing cards and checkout

Monthly / Quarterly / Half-Yearly / Yearly. Each reads published configuration: amount/currency, duration/validity, feature/limit list, recommendation, valid discount and availability. Unconfigured price: clear unavailable state; no fake zero/free label or enabled dummy purchase button.

Checkout review states seller/academy, purpose, amount/currency, configured validity/terms and “Manual renewal”. Returned checkout shows “Verifying payment”; only a backend-confirmed state opens management access. Failure retains the selected offer and retry/recovery instructions.

### Informational/legal pages

| Page | Required real content/action | Publication gate |
|---|---|---|
| About | Company/product purpose and authentic contact/identity | Owner-approved company details |
| Features/Solutions | Actual feature availability and intended audience | No unsupported current-service claims |
| Contact | Labeled contact form, purpose/consent, validation, backend ticket/inquiry receipt | Delivery/outbox/rate-limit tested |
| FAQ | Terms, manual renewal, academy isolation, student access, billing/support | Policy/version consistency |
| Terms | Service/customer responsibilities and policy references | Legal/company review; version/effective date |
| Privacy | Identity/learning/payment/provider/retention/offline and access purposes | Data inventory/retention/rights review |
| Refund | Separate SaaS/course seller rules and request/verification process | Provider/contract and owner approval |
| Subscription Policy | 1/3/6/12-month validity, manual renewal, grace/expiry/restoration | Policy/action/arithmetic approval |
| Login/Register | Existing identity/verification; safe return context; instructor intent | Server authority, no browser role assignment |

Do not publish placeholder legal text, arbitrary refund windows, unverified addresses or a contact submit button that discards the message.

## 4. SaaS console

Top bar: breadcrumb, scoped global search, real notification count, theme/profile menu. Collapsible sidebar groups all 21 entries from [Navigation Specification](SaaS-Admin-Navigation-Specification.md). Permission restrictions are enforced by APIs and reflected in UI.

Dashboard above the fold: 4–6 prioritized real business metrics. Below: revenue/failure/renewal trends and actionable lists. Additional metrics use sections/tabs instead of 13 crowded cards.

Detail pages use status header, identity/academy summary, term timeline, invoices/payments, support/audit tabs. Tables provide server-backed sorting/filtering/pagination, correct currency/environment labels and safe bounded export.

Financial actions show a review/confirmation with exact subject, purpose, amount/currency/merchant, effect and reason; use stronger authentication/approval where policy requires. No “success” toast before authoritative completion.

## 5. Revenue comparisons

Today/Yesterday, This Week/Last Week and This Month/Last Month render two independent charts, consistent scale/buckets, separate totals and explicit timezone/basis. Native currency is always visible.

No positive-height bars for zero or fabricated fallback trend. Reuse chart accessibility/data-table alternatives; add no-data, pending reconciliation and provider-unavailable states. Manual-renewal monthly/annual normalized-value labels must not imply guaranteed recurring charges.

## 6. Instructor workspace

Academy name/brand and context selector always visible. Group navigation:
- Teach: Overview, Courses/Drafts, Videos, Quizzes, Assignments, Live Classes.
- Learners: Students, Enrollments, Progress, Certificates, Course Support.
- Business: Course Sales, Analytics, Subscription/Invoices.
- Academy: Branding, Settings, Team permissions where enabled, Notifications, EduNex Support.

Only real enabled modules appear in production navigation; the final release must meet all agreed contracts. New academy shows meaningful onboarding: configure brand, create first draft, add content/assessment, preview, publish under plan permission.

Reuse Studio editor and its ID-preserving published-content behavior. Instructor permissions come from membership and course assignment. Add scoped asset/video actions, not an implicit global admin role.

Course Sales shows course, minimum buyer name, order date, native amount, verified payment/refund state/environment and pagination. Do not label sales as settled earnings/payout balance.

Renewal banner states term end, manual action, effective grace/restriction and learner continuity. Billing recovery remains usable when growth is restricted.

## 7. Academy public and student workspace

Verified academy slug/domain determines public brand/catalog. Student never sees SaaS business navigation. Root SaaS marketing and academy public pages remain distinct.

Preserve existing player, progress, quizzes, Tutor side panel, notes/resources and certificates. Multi-academy own purchases may have a clearly labeled selector; no instructor sees a student's unrelated purchases/private notes.

Mobile: lesson/video first, compact curriculum, expandable Tutor, resources/notes tabs and a clear next lesson. No promises of offline YouTube playback.

## 8. Interaction and accessibility contracts

For every important action: idle/loading/disabled-with-reason/validation/error/success/offline states. Skeletons reflect layout, prevent duplicate submission and keep the form's user input after a safe failure.

Use semantic headings/forms/tables, associated labels/errors, keyboard-complete dialogs/drawers, focus restoration, status live regions, non-color-only states and reduced-motion support. Target WCAG 2.2 AA; do not claim compliance from existing CSS alone.

Search debounces and cancels stale requests; server permissions apply to suggestions. Unauthorized users cannot receive private result titles/counts before the UI hides them.

## 9. Design acceptance

Verify desktop/tablet/mobile journeys with real isolated backend data; account/context switching; long names/currencies; zero/new academy; expired/grace; validation and provider failure; two separate comparison charts; keyboard/screen-reader workflows; all 21 console entries; and every CTA/form/action reaching the correct protected handler.

This document specifies designs; it is not a UI implementation, screenshot proof or accessibility certification.

## Latest premium SaaS brief — 24 November 2026

Hero headline: “Launch Your Own Online Academy. Grow Your Education Business.” Supporting copy: “Everything you need to teach, manage students, sell courses and build your own branded learning business — powered by EduNex.” CTAs: Start Your Academy / Explore Features. Include seven steps Register -> Select Subscription -> Activate Academy -> Customize Branding -> Publish Courses -> Invite Students -> Grow Your Academy. Final CTA: “Your Academy. Your Brand. Your Business.” / Launch Your Academy Today.

Follow [latest 20-item SaaS Admin contract](SaaS-Admin-Navigation-Specification.md) and the [final plan](Implementation-Roadmap.md). Demo inbox includes cancelled state and pending-cancellation confirmation/conflict behavior alongside review states. Demo-only labels, no actual revenue or invented customer counts/testimonials. Live classroom/domain/direct payment capabilities must be marked planned/unavailable until verified. Preserve existing student links and saved themes; academy brand input cannot inject HTML/scripts or unsafe contrast.

Framer Motion is not currently installed. Any package addition is a separately reviewed implementation choice; reduced-motion-safe polish can reuse existing CSS and should not justify changing dependencies during planning. No UI/code was implemented in this review.
