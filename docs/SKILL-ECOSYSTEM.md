# EduNex Skill Development Ecosystem

## Phase report

| Phase | Files inspected or changed | Result |
| --- | --- | --- |
| 1 · Audit | `README.md`, `docs/PROJECT-DOCUMENTATION.md`, `server/app.js`, `server/db.js`, auth, enrollment, billing, Tutor and YouTube modules, frontend routes and workspace screens | Confirmed a healthy local API, four published flagship courses, existing lesson access, browser-based instructor assignment previews and backend integrations. Groq is configured locally. OpenAI, Claude and live YouTube still need credentials. |
| 2 · Skill Growth | `server/insights.js`, `src/pages/student/Insights.jsx` | Reused MongoDB lesson and quiz records. Added quiz history and recurring topic mistakes. The official quiz evidence continues to use the latest submitted attempt per assessment. Unassessed or ambiguous topics stay unclassified. |
| 3 · Tutor | `server/ai-providers.js`, `server/openai-tutor.cjs`, `server/tutor.js`, `server/admin.js`, `src/components/learning/TutorPanel.jsx`, `src/pages/student/Tutor.jsx`, `src/pages/admin/PlatformSettings.jsx` | Added an admin-selected default provider, Urdu quick action, shared AI quota and an opt-in study-plan action. Retained the existing provider selector, conversation history, course access checks, fallback and authorized PDF support. Groq uses text. |
| 4 · Video discovery | `server/youtube.js`, existing player, recommendations and video library modules | Preserved topic-prefilled search and authorized embedding for all 47 flagship study topics. Added a vetted catalog fallback when video metadata is temporarily unavailable. The existing quota, channel filters, library saves and watch history were tested. |
| 5 · Practice | Created `server/practice.js`, `src/pages/student/Practice.jsx`. Updated `server/db.js`, `server/app.js`, provider adapters and workspace routing. | Added persistent quiz, coding challenge and assignment attempts at three difficulties. Exercise generation uses provider-native structured output. The server hides answer keys until submission, scores MCQs, stores explanations, and creates retries. Coding and assignment submissions receive advisory text feedback without code execution. |
| 6 · Roadmap | Created `src/pages/student/Roadmap.jsx`. Updated `server/insights.js`, `server/tutor.js`, `src/routes/AppRoutes.jsx` and workspace navigation. | Added personal weekly goals, completion milestones and next-topic priorities. Each suggested topic links to its lesson, video discovery, generated practice and a course-aware plan in the existing Tutor. |
| 7 · Workspace | Created `src/pages/admin/LearningProgress.jsx`. Updated student Overview, public Landing, workspace styles, admin routes and `server/admin.js`. | Promoted Skill Growth, Roadmap and Practice Center on the student workspace. Added role-protected reporting with existing participation and quiz summaries plus aggregate practice results. |
| 8 · QA | `server/flows.test.js`, `server/tutor-sdk.test.js`, production build and isolated browser sessions | 25 automated tests and the production build passed. Browser QA passed for weekly goal persistence, Practice Center, admin reporting, and the 390px student workspace. Live Groq returned a quiz, coding feedback and a study plan. Automated tests cover practice answer privacy, grading, retries, role boundaries, goal persistence, enrollment revocation, and provider transport. The suite also covers auth, courses, checkout, protected lessons, videos, certificates and Tutor regression paths. |

## Data and API changes

- `practiceAttempts` stores per-owner generated exercises and independently scored or reviewed attempts. Indexes cover date-ordered history, per-student course evidence and admin course reporting. Answer keys remain within the server-side record until submission.
- `users.learningGoal` stores validated weekly targets. Existing users use defaults. `settings.aiProvider` is an optional preference. Enrollment, course and financial records keep their existing schemas.
- `GET /api/me/insights` adds quiz history, recent scored practice, and weekly targets and recorded activity.
- `PATCH /api/me/learning-goal` saves the authenticated student's own targets.
- `GET /api/me/practice` returns the student's recent attempts and configured provider options. `POST /api/me/practice` generates an exercise. `POST /api/me/practice/:id/submit` scores or requests advisory review. `POST /api/me/practice/:id/retry` opens a fresh attempt.
- `GET /api/admin/learning-progress?courseId=…` returns admin-only practice counts and average scored practice. It complements the existing course roster and shares no student submission text.
- The existing Tutor API accepts `studyPlan` mode. Existing settings APIs accept and report an optional default provider identifier. Credential values remain server-side.

## Evidence and environment

- Skill evidence comes from recorded graded work. Formative AI practice scores appear separately. Advisory feedback never alters course grades, progress, financial records or certificates.
- Learning priorities update when the student opens Skill Growth or Roadmap. Weekly counters use UTC. The learner can request a generated study plan or practice without running a background model call.
- Live OpenAI, Anthropic, YouTube and Stripe flows require configured credentials. Local demo checkout remains enabled. Existing shared assignment, messaging and schedule previews continue to use the current browser storage.
