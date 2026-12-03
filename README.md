# EduNex

EduNex is a MERN learning platform with a public course catalog, student learning workspace, instructor curriculum builder, and an administration dashboard. The seed provides independent React.js, Node.js, Express.js, and MongoDB courses in English.

## Run locally on Windows

Use Node.js 22.12+ and MongoDB Community Server. Open PowerShell in this project.

```powershell
npm.cmd ci
npm.cmd run local
```

The local launcher starts its own MongoDB on port 47318, stores data in the ignored `.edunex-data` directory, seeds the four courses and demo accounts, and starts the web app. Use Ctrl+C to stop the preview. Set `EDUNEX_MONGOD` if MongoDB is installed outside its standard Windows location.

To use an existing MongoDB service, copy `.env.example` to `.env`, set `MONGO_URL`, then run `npm.cmd run seed` and `npm.cmd run dev`.

See [Smart Video Learning and Offline Courses](docs/SMART-VIDEO-OFFLINE.md) for YouTube setup, offline download permissions, and verification.

If a package lock is unavailable, run `npm.cmd install` to generate it. Open [EduNex locally](http://localhost:5173). The example targets MongoDB on port 27017 and the Express API on 5000. Set `MONGO_URL` for another database. To run the built app from Express, run `npm.cmd run build` and `npm.cmd start`, then open [the built app](http://localhost:5000). Local signup and verification work from either the Vite or Express address. For a deployed app, set `APP_URL` to the public HTTPS origin.

With `DEMO_MODE=true`, use the role buttons on the sign-in screen or sign in directly with these local accounts. They all use `EduNexDemo2026!`.

| Role | Email |
| --- | --- |
| Student | student@edunex.test |
| Instructor | instructor@edunex.test |
| Administrator | admin@edunex.test |

In local demo mode, verification and reset forms expose a link on screen. Use a fresh database with `NODE_ENV=production` for deployment. Create a bootstrap admin through `ADMIN_EMAIL` and `ADMIN_PASSWORD` with the seed command. With production SMTP configured, the new admin receives a verification email and can enter the code and account password to open the Admin Dashboard. If sending fails, use Resend verification after configuring SMTP. Promote a verified instructor from the admin dashboard and rerun the seed to create the catalog. Seed runs preserve existing records. Production cookies require HTTPS.

## Frontend routes

| Area | Routes |
| --- | --- |
| Public | `/`, `/explore`, `/courses/:courseId`, `/teach`, `/certificates/:code?` |
| Authentication | `/register`, `/login`, `/account/verify`, `/account/reset` |
| Student | `/dashboard`, `/learning`, `/learn/:courseId/:lessonId?`, `/assessments`, `/student/certificates`, `/schedule`, `/messages`, `/tutor/:courseId?`, `/orders`, `/profile` |
| Instructor | `/studio`, `/studio/courses`, `/studio/new`, `/studio/:courseId`, `/studio/students`, `/studio/assignments`, `/schedule`, `/messages` |
| Admin | `/admin`, `/admin/users`, `/admin/courses`, `/admin/courses/new`, `/admin/courses/:courseId`, `/admin/orders`, `/admin/certificates`, `/admin/reports`, `/admin/audit`, `/admin/settings` |

The API handles accounts and roles, course publishing, protected content, grades for quizzes, reviews, progress, certificates, checkout and refunds, and analytics. Public statistics come from stored records. The local demo catalog includes a topic-specific YouTube video in each introductory preview. Administrators can attach video in the course builder or use Lesson videos on existing courses.

Assignments and their grades, messages, private lesson notes, discussion posts, schedule events and reminders, profile preferences, teaching application drafts, and platform configuration drafts use browser storage. Local uploads use IndexedDB. These preview features support role switching in the same browser. Draft n8n configuration never invokes a webhook. The simulated checkout is available to the seeded student only in demo mode and does not create a Stripe charge or a paid order.

## Course data

EduNex uses the existing `courses`, `enrollments`, and `reviews` MongoDB collections. Courses embed ordered sections, lessons, and quiz definitions. Sign in with an administrator account and open **Admin dashboard → Courses** to create, edit, publish, unpublish, or archive courses. Instructors retain course previews and rosters for assigned courses. Deleting a draft requires that it has no enrollment, payment, or review records. Each course has its own string ID and links to its instructor through `ownerId`. Protected lesson files use IDs in the existing `assets` collection. Mongoose schemas validate course editor saves, initial enrollment writes, and review submissions. Existing routes check role, course access, and file ownership. Indexes remain managed by `server/db.js`.

The flagship courses cover Beginner, Intermediate, and Advanced topics. Explore matches any level represented in a course curriculum. New seeds include the detailed readings. For an existing database, run `node --env-file=.env server/upgrade-curriculum.js` to preview the upgrade and pass `--apply` to save it. The upgrade preserves lesson IDs and existing custom lesson text.

Enrollments and reviews keep unique student/course pairs. Enrollment records preserve source, progress, assessments, and certificate information. Unpublishing a course currently removes public discovery and previews while existing authorized students retain access. Course prices remain integer USD cents for compatibility with existing Stripe orders.

## Demo payments

In local demo mode, a signed-in student can select **Demo Payment** from a paid course’s checkout, confirm the displayed amount, and choose **Continue learning** after the simulation completes. Admins receive a completion notification. Older pending requests can be completed by confirming again, or reviewed from the admin Demo Payments screen. Rejected records retain their review state.

MongoDB stores simulations in the separate `demoPayments` collection. A unique student/course index makes retries safe. Demo payments stay outside real orders and revenue, and demo enrollments are excluded from live course access. Stripe enrollments still require verified payment.

## Provider setup

- Set `SMTP_URL` and `MAIL_FROM` for real verification and reset emails.
- Enable YouTube Data API v3 in Google Cloud and set `YOUTUBE_DATA_API_KEY` in the backend `.env` for in-app topic and channel search. Restart the server after changing the key. The search form uses the built-in course video catalog when Google search is unavailable or the student is signed out. Publishing or editing a course queues lesson recommendations. MongoDB caches public video metadata for each course and lesson. The background worker limits discovery to a portion of the shared quota. Admins can refresh recommendations and explicitly save a video as an official public preview. `YOUTUBE_DAILY_SEARCH_LIMIT` caps uncached provider searches and defaults to 80.
- Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` on the Express backend. Use sandbox credentials with a separate database in development. In production set `NODE_ENV=production`, `DEMO_MODE=false`, and `APP_URL` to the public HTTPS app origin. Use a live secret or appropriately scoped restricted key and the signing secret for the live endpoint `/api/webhooks/stripe`. Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, and `charge.refunded` on each intended environment. The Orders page can confirm a returning purchase through a server-side Stripe lookup. Signed webhooks also fulfill verified payments if the student never returns. A confirmed full refund revokes access granted by that payment. See the [Stripe fulfillment guide](https://docs.stripe.com/checkout/fulfillment) and [testing guide](https://docs.stripe.com/testing).
- Set `OPENAI_API_KEY` in the backend `.env` and restart the API. The Tutor uses `gpt-5-mini` by default. Set `OPENAI_MODEL` to another OpenAI model that supports the Responses API, Structured Outputs, and PDF input. GPT answers from relevant course materials or general educational knowledge. Without a key, course reference mode remains available. The administrator can set a daily per-student quota or pause the Tutor.
- For GPT requests, EduNex sends the question, up to six recent conversation turns, and relevant content from the selected course to OpenAI. It can include small text resources and at most one PDF up to 256 KiB per request. Personal lesson notes stay in the browser. Existing questions appear in Main chat. Students can start and clear separate conversations from the Tutor. Linux, macOS, and Windows development use the same port settings.
- For local Stripe webhook forwarding, use `stripe listen --forward-to http://localhost:5000/api/webhooks/stripe`.
- Administrators can attach MP4/WebM and supported downloads up to 8 MB. YouTube links are available for public preview lessons. Attachments are served through the same enrollment or preview checks as lesson content. Larger hosted videos require a media storage integration.
- The sample support policy allows an administrator to review refund requests and manually grant or revoke access. A revoked student cannot self-enroll again. Published course changes use a new draft to preserve learner progress. USD is the checkout currency.

## Learning workspace

Use **Official Lesson**, **Recommended Videos**, and **AI Tutor** inside the current lesson. **Video Library** in the student sidebar contains personal searches, saved videos, and watch history. Progress is recorded through the YouTube embedded player when it reports playback. Administrators use **Course Videos** to approve, reject, replace, and assign videos. Automatic suggestions never become official without a separate approval.

For the GPT-OSS Tutor, create a [Groq API key](https://console.groq.com/keys) on the Free tier and set `GROQ_API_KEY` in the backend `.env`. Restart the API and choose **GPT-OSS (Groq)** in the Tutor. This model receives authorized course text and uses Groq’s [shared quota](https://console.groq.com/docs/rate-limits). Background video discovery does not use Groq.

For Claude, create a [Claude Console API key](https://platform.claude.com/settings/keys), set `ANTHROPIC_API_KEY` in the backend `.env`, and restart the API. Anthropic offers [starter credits](https://platform.claude.com/docs/en/about-claude/pricing) for testing, subject to account eligibility. `ANTHROPIC_MODEL` defaults to `claude-sonnet-4-6`. GPT continues to use `OPENAI_API_KEY` and `OPENAI_MODEL`. When a provider is configured, the background video discovery worker can use it to refine queries and rank verified YouTube IDs. Set `VIDEO_AI_MATCHING=false` to disable those background AI calls. Allocated YouTube quota and the curated catalog determine how many matches are available per study lesson.

## Verification

Run `npm.cmd test` with a local MongoDB service. If you are using the local launcher, leave it running and open a second PowerShell terminal in this project.

```powershell
$env:TEST_MONGO_URL = 'mongodb://127.0.0.1:47318'
npm.cmd test
```

The suite uses an isolated temporary MongoDB database. The tests cover auth and roles, catalog visibility, tutor scope, progress and certificates, publishing, protected attachments, webhook signatures, and repeat payment fulfillment. Stripe, SMTP, and OpenAI live behavior requires configured test credentials.

The sample catalog includes concise text lessons, practical tasks, and quizzes. Production services for assignments, calendar, messages, and discussions are still integration work. The UI ships in English, and language preference is saved locally. Subscriptions, payouts, and live video conferencing are outside this frontend scope. Hosting, production availability and alerts, accessibility conformance, and organization-specific privacy and retention policies require launch decisions.

## Landing image

The built-in ImageGen tool generated the landing image with this prompt. The app serves the optimized JPEG at `src/assets/learning-hero.jpg`.

> photorealistic-natural. Wide 3:2 editorial photography for the image side of a premium developer education website. A focused young adult learner wearing a plum-violet sweatshirt, natural expression, seated in a tasteful contemporary studio at a pale timber desk, working on an open dark laptop with a blurred screen. Three-quarter view from an eye-level nearby angle. Afternoon lavender-tinted window light enters from the upper left. Gentle natural shadows, authentic textures, restrained purple and warm ivory palette with charcoal details, purposeful calm study mood, sophisticated commercial art direction. Frame the face and laptop together in the middle with some breathing room. Very clean composition. No readable text, logos, graphics, borders, watermarks, or collages.
