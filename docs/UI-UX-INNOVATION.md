# EduNex workspace design

The updated workspace helps students pick up an unfinished lesson, review a weak topic, and use the Tutor without leaving the lesson. Course access, payment modes, certificate verification, and course publication use the existing EduNex services.

## Design decisions

| Area | Previous experience | Updated experience |
| --- | --- | --- |
| Student overview | Course totals, activity, and separate destinations for practice | Resume first, followed by the next relevant lesson or assessed weakness. Students without courses see course discovery. |
| Skills | Course-level completion and topic quiz results | Skill Universe connects common development skills. A keyboard-accessible list provides the same details and actions. |
| Lesson | Curriculum, lesson, recommendations, and Tutor tabs | The curriculum stays available. The Tutor sits alongside the lesson on wide screens and expands below it on smaller screens. Students can choose actions for a selected passage. |
| Discovery | Catalog search and a separate video search | Global search and Ctrl+K offer navigation, course and lesson matches, authorized resources and challenges, and access to the existing YouTube finder. |
| Admin | Management destinations listed individually | Grouped operations and a guided course builder use the existing publishing, video, quiz, and audit workflows. |

Canvas illustrates the cross-course activity stream pattern. Moodle's course overview documents another common starting point with course progress and a timeline. EduNex uses its own visual hierarchy and gives the next actionable learning task priority. [Canvas Basics Guide](https://community.canvaslms.com/html/assets/Canvas_Basics_Guide.pdf) [Moodle course overview](https://docs.moodle.org/35/en/Course_overview_block)

## Design system and accessibility

The existing dark and light themes supply the base colors and typography. The workspace shares layout, spacing, control height, panel radius, motion, and cyan accent tokens in `src/styles/innovation.css`. The command palette uses a modal dialog, the lesson workspace uses keyboard-operable tabs, and the graph uses focusable nodes and has an accessible list view. Responsive layouts collapse the curriculum on smaller screens and respect reduced motion. WCAG 2.2 AA is the target. The browser checks below are narrower than a full accessibility audit.

## Data and settings

- Skill details use active enrollments, stable curriculum references, and graded assessment evidence. A verified entry requires evidence and a current course certificate. The passport links to existing certificate verification. Admins can map skills on draft and existing lessons without changing lesson IDs.
- Discovery and the AI Command Center use `GET /api/discovery`, `GET /api/me/ai-activity`, and the existing student APIs. Recent search text is stored in the browser. Recent Tutor chats and practice attempts come from MongoDB. Admin-authored challenges appear only to authorized students.
- The Admin AI settings accept optional blended USD rates per million tokens. Reports estimate costs from recorded Tutor tokens using those rates. Billing may differ, particularly when providers price input and output differently.
- Live provider behavior depends on server credentials, quotas, and embedding permission. The course reference mode, the existing video catalog, and provider simulations are useful in tests with a disposable database.

## Verification

Run `npm.cmd test` with local MongoDB, then `npm.cmd run build`. The backend suite creates and removes a disposable test database. Browser smoke tests cover catalog search and enrollment, the lesson Tutor and saved conversations, skill graph and list, practice feedback, and admin preview and publication. The 25 automated tests and the production build passed. Edge smoke checks exercised desktop, 800-pixel tablet, and 390-pixel mobile layouts. A live Groq reply was verified through the lesson Tutor. The practice flow used a simulated provider response. Public video playback can still depend on YouTube availability, region, and embedding policy.
