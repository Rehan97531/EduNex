# EduNex project documentation

**Version** 2.0.0  
**Repository audit** 20 November 2026

EduNex is a MERN learning management system. Learners discover courses, preview lessons, enroll, track progress, take quizzes, verify certificates, watch related videos and use a course-aware AI Tutor. Administrators manage the catalog, instructor assignments, payments and access from the same application.

The [Master Development Prompt](MASTER-DEVELOPMENT-PROMPT.md) is ready to paste into a new development chat. See the [workspace upgrade report](WORKSPACE-UPGRADE.md) and [skill ecosystem report](SKILL-ECOSYSTEM.md) for implementation phases and verification.

## Current local status

| Area | Audit result |
| --- | --- |
| Local application | Vite at `http://localhost:5173`. The API health check returned `ok`. Express defaults to port 5000. |
| Public catalog | React, MongoDB, Node.js and Express.js are published. Administrators restore archived courses to unpublished, then republish through validation. |
| Lesson videos | The four flagship courses have 47 study topics. The local database audit returned at least two video options per topic. Recommendations appear above lesson text and play in EduNex. The search button prefills the lesson topic. |
| YouTube search | Topic and channel search currently use the built-in catalog. Set a valid backend `YOUTUBE_DATA_API_KEY` for live YouTube search and automatic discovery. |
| AI Tutor | GPT-OSS through Groq is configured and previously returned a live answer through the backend adapter. Direct OpenAI GPT and Anthropic Claude adapters are present and require their own keys. Course reference mode is available. |
| Payments | Local demo mode is enabled. The Stripe configuration gate is closed because at least one configured value matches an example credential. Stripe code and webhook tests are present. A live charge was outside this audit. |
| Email | SMTP is unconfigured. Local demo mode can show verification and reset links. Deployed email requires a configured provider. |
| Verification | All 23 automated tests and the production build passed. Browser QA covered the marketplace, demo checkout, video search, Insights, Tutor, admin navigation and responsive widths. |

## Run the project

Use Node.js 22.12 or later, npm and MongoDB Community Server. Open PowerShell in the repository root.

### Option A · Local Windows demo launcher

```powershell
npm.cmd ci
npm.cmd run local
```

The launcher starts a separate MongoDB instance on port 47318 and uses the ignored `.edunex-data` folder. It seeds the four courses and local demo accounts, then starts the frontend and API. If MongoDB is installed in a custom location, set `EDUNEX_MONGOD` to its executable. Use the sign-in screen’s demo role buttons. Ctrl+C stops the launcher.

### Option B · Existing MongoDB service

1. Create a backend `.env` from `.env.example` if it does not already exist.
2. Set `MONGO_URL` to the intended database. The example targets `mongodb://127.0.0.1:27017/edunex`.
3. Install, seed and run from the repository root.

```powershell
npm.cmd ci
npm.cmd run seed
npm.cmd run dev
```

Open [EduNex](http://localhost:5173/). Seeding inserts missing flagship courses and preserves existing course statuses. To serve the built frontend from Express in local development, run `npm.cmd run build` and `npm.cmd start`, then open [port 5000](http://localhost:5000/).

## Application and roles

| Role | Main routes | Capabilities |
| --- | --- | --- |
| Visitor | `/`, `/explore`, `/courses/:courseId`, `/preview/:courseId/:lessonId`, `/teach`, `/certificates/:code?` | Browse published courses, filter and sort, inspect curriculum and reviews, access public previews, verify certificates. |
| Account | `/register`, `/login`, `/account/verify`, `/account/reset`, `/profile`, `/notifications` | Register as a student, verify email, sign in, recover a password, update profile and read notifications. |
| Student | `/dashboard`, `/learning`, `/learn/:courseId/:lessonId?`, `/videos`, `/insights`, `/roadmap`, `/practice`, `/assessments`, `/tutor/:courseId?`, `/student/certificates` | Resume learning, study official material and recommendations, save videos, take quizzes, ask the Tutor and download certificates. |
| Student payments | `/checkout/:courseId`, `/orders`, `/demo-payments` | Enroll in free courses from the course page, select available paid checkout options, view orders, request refunds and review demo history. |
| Instructor | `/studio`, `/studio/courses`, `/studio/:courseId`, `/studio/students`, `/studio/assignments` | Inspect owned or assigned courses, permitted rosters and engagement. The assignment screen uses browser storage. |
| Admin | `/admin`, `/admin/users`, `/admin/courses`, `/admin/courses/:courseId`, `/admin/course-videos`, `/admin/orders`, `/admin/demo-payments`, `/admin/certificates`, `/admin/reports`, `/admin/audit`, `/admin/settings` | Manage users and access, create and moderate courses, assign instructors, manage videos, review orders and refunds, moderate certificates, inspect reports and set Tutor limits. |

Admin APIs control course creation, editing and status transitions. Drafts and unpublished courses stay out of the public catalog. Authorized existing learners retain access after unpublishing. Published course curriculum IDs are preserved on basic edits because progress and quiz attempts refer to them. Hard deletion is restricted to unused drafts or rejected courses.

## Architecture and data

| Area | Files | Responsibility |
| --- | --- | --- |
| Frontend | `src/main.jsx`, `src/routes/AppRoutes.jsx`, `src/layouts/`, `src/context/AppContext.jsx` | React/Vite entry, role navigation, public and dashboard layouts, identity and theme. |
| UI and API client | `src/pages/`, `src/components/`, `src/styles/`, `src/services/api.js` | Course and dashboard screens, reusable learning controls, responsive CSS and same-origin API requests. |
| HTTP and identity | `server/app.js`, `server/auth.js`, `server/db.js` | Express routing, origin checks, session handling, access checks, MongoDB connection and indexes. |
| Courses and progress | `server/courses.js`, `server/course-models.js`, `server/learning.js`, `server/curriculum.js` | Course lifecycle, schema validation, enrollment, protected lesson delivery, progress and quiz grading. |
| Payments | `server/billing.js`, `server/payment-config.js`, `server/demo-payments.js` | Stripe Checkout, confirmation, signed webhooks, refunds and isolated demo records. Prices are integer USD cents in the current system. |
| Video | `server/youtube.js`, `server/youtube-catalog.js`, `server/video-recommendations.js`, `server/course-videos.js`, `server/video-library.js` | Topic and channel search, recommendation jobs, curated fallback, admin assignments, saved videos and watch progress. |
| AI Tutor | `server/tutor.js`, `server/tutor-context.js`, `server/ai-providers.js`, `server/openai-tutor.cjs` | Course-scoped conversations, lexical retrieval over authorized lessons and supported resources, provider dispatch, citations and quotas. |

The project uses ES modules, with a CommonJS adapter for OpenAI. The backend uses MongoDB collections through a Mongoose connection and applies schema validation on key writes. Course records embed ordered sections, lessons and quiz definitions.

| Collections | Data |
| --- | --- |
| `users`, `sessions`, `tokens` | Users, active sessions, verification and reset tokens. |
| `courses`, `assets`, `reviews` | Curriculum, uploaded assets, and one review per eligible student and course. |
| `enrollments`, `activity`, `notifications` | Access source and state, progress, quiz attempts, certificates, activity and notifications. |
| `orders`, `demoPayments` | Stripe order lifecycle and separately stored demo transactions. |
| `lessonVideoRecommendations`, `courseVideoAssignments`, `studentVideos` | Recommendation cache, moderation decisions, saves and watch progress. |
| `tutor`, `tutorConversations`, `limits`, `settings`, `audit` | Tutor turns, thread metadata, rate limiting, configuration and privileged activity. |

## Core workflows

- **Enrollment and access.** A student enrolls in a published free course through the API. For Stripe, the server creates the checkout using the stored price. Enrollment follows a matching paid Stripe session verified through a signed webhook or server-side lookup. Duplicate fulfillment uses existing order and enrollment constraints. Confirmed full refunds revoke the associated payment access.
- **Demo checkout.** In local demo mode, the student confirms the price of a published paid course and receives immediate demo enrollment. The admin receives a notification. Admins can review legacy pending records. Demo records are excluded from real revenue, and demo enrollment is excluded from production lesson authorization.
- **Video learning.** Official videos are admin-managed. Text and video lessons can display a separate embedded recommendation above the notes, other recommendations and a topic/channel search. The app reuses publicly embeddable YouTube videos and tracks saves and watch position for each student. The backend checks enrollment or explicit preview permission before returning lesson materials. Protected uploaded videos use the existing asset API. The current upload limit for MP4/WebM and supported downloads is 8 MB.
- **Tutor.** The backend verifies enrollment, retrieves relevant authorized course excerpts and recent messages, then calls the selected configured provider. The Tutor distinguishes course references from general educational explanations and supports English, Urdu and Roman Urdu. It stores conversations and supports regeneration, feedback and copy controls. OpenAI and Claude can receive one supported PDF within the existing limit. Groq receives authorized text. Retrieval currently uses lesson matching without a vector database.
- **Assessment and certificates.** The server grades multiple-choice quiz attempts and tracks completion. Course rules can require a passing quiz before certificate issuance. Certificates have public verification codes and admin revocation.

## Key API routes

All paths below start with `/api`. The route modules define complete payload and response contracts.

| Area | Representative routes |
| --- | --- |
| Auth | `GET /auth/me`, `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `PATCH /auth/profile` |
| Catalog | `GET /catalog`, `GET /catalog/:courseId`, `PUT /catalog/:courseId/reviews` |
| Course management | `POST /studio`, `PUT /studio/:courseId`, `POST /studio/:courseId/status`, `DELETE /studio/:courseId` |
| Learning | `GET /me/learning`, `GET /me/insights`, `POST /courses/:courseId/enroll`, `GET /courses/:courseId/player`, `GET /courses/:courseId/lessons/:lessonId`, `POST /courses/:courseId/lessons/:lessonId/complete` |
| Videos | `GET /youtube/search`, `GET /courses/:courseId/lessons/:lessonId/recommendations`, `PUT /studio/:courseId/lessons/:lessonId/videos`, `GET /videos/library` |
| Tutor | `GET /courses/:courseId/tutor/conversations`, `POST /courses/:courseId/tutor`, `POST /courses/:courseId/tutor/:messageId/regenerate` |
| Payments | `POST /courses/:courseId/checkout`, `POST /webhooks/stripe`, `GET /me/orders`, `POST /demo-payments`, `GET /admin/demo-payments`, `POST /admin/orders/:id/refund` |
| Admin | `GET /admin/overview`, `GET /admin/users`, `PATCH /admin/access`, `GET /admin/configuration`, `GET /admin/audit` |

## Configuration and release checks

Keep server credentials in the ignored backend `.env` for local use or in deployment secrets. Use `.env.example` for variable names.

| Variables | Purpose |
| --- | --- |
| `PORT`, `APP_URL`, `MONGO_URL`, `DEMO_MODE` | HTTP port, expected browser origin, database and demo behavior. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Initial administrator seeding. Use unique deployment credentials. |
| `SMTP_URL`, `MAIL_FROM` | Account verification and password reset email. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe API access and endpoint signature verification. |
| `GROQ_API_KEY`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `AI_DAILY_LIMIT` | AI providers, models and usage limits. |
| `YOUTUBE_DATA_API_KEY`, `YOUTUBE_DAILY_SEARCH_LIMIT`, `VIDEO_AI_MATCHING` | Live video discovery, shared request quota and optional background AI ranking. |

The backend uses hashed passwords, HTTP-only session cookies, origin checks, route and record ownership checks, rate limits, and audited privileged changes. Production uses secure cookies. Put Express behind an HTTPS reverse proxy or compatible hosting because the current entry point binds to loopback. Configure a production database and backups, set `NODE_ENV=production` and `DEMO_MODE=false`, set `APP_URL` to the actual HTTPS origin, then verify email, Stripe webhook delivery, catalog visibility, monitoring and access policies before launch.

### Browser-based previews and remaining work

Messages, schedule and reminders, assignments and grading, private lesson notes, discussion posts, and some preferences and settings drafts are browser-based previews. Local preview attachments use IndexedDB. Shared multi-user storage for these areas, private streaming for large videos, and deployment observability remain separate work. The current production payment adapter is Stripe. Other gateways and PKR pricing would require a separately scoped implementation and migration.

### Reproduce the tests

```powershell
npm.cmd test
npm.cmd run build
```

Use a reachable MongoDB service. With the local launcher running, set `$env:TEST_MONGO_URL = 'mongodb://127.0.0.1:47318'` in the test shell. Tests seed an isolated temporary database. Covered flows include registration, role boundaries, catalog, video fallback coverage, paid lesson access, quiz grading, certificates, demo payments, Stripe signature and fulfillment logic, and Tutor isolation and provider switching. Provider contract tests use mocked responses where applicable.
