# EduNex — Database Design and Data Preservation

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Current persistence architecture

MongoDB through the existing Mongoose connection; db(name) returns native collections. Course/Enrollment/Review use selected Mongoose validation with autoCreate/autoIndex disabled on those schema definitions. server/db.js explicitly creates runtime indexes. Do not assume every native write has schema middleware.

IDs are existing string UUID/slug-like identifiers, not uniformly Mongo ObjectIds. Never rewrite IDs or relationships as a documentation/setup task.

## Core logical relationships

~~~mermaid
erDiagram
  USERS ||--o{ SESSIONS : authenticates
  USERS ||--o{ TOKENS : verifies
  USERS ||--o{ COURSES : owns_or_teaches
  COURSES ||--o{ ENROLLMENTS : admits
  USERS ||--o{ ENROLLMENTS : learns
  COURSES ||--o{ REVIEWS : receives
  USERS ||--o{ ORDERS : purchases
  COURSES ||--o{ ORDERS : priced_for
  COURSES ||--o{ ASSETS : references
  USERS ||--o{ AI_COURSE_JOBS : requests
~~~

These are application references, not MongoDB-enforced foreign keys. Enrollment embeds attempts/progress/certificate; course embeds sections/lessons/quizzes. The diagram does not imply one asset policy applies to every record.

## Records and ownership

| Collection/group | Main data and integrity responsibility |
|---|---|
| users | Identity, normalized email, existing role/status; password never public DTO |
| sessions / tokens | User references, hashed secrets and expiry |
| courses | ownerId/instructorId, metadata, minor-unit price/currency, status, embedded curriculum |
| enrollments | userId/courseId, active/revoked, free/payment/demo/admin source, completion/attempts/certificate |
| reviews | course/user pair, rating/comment/showcase |
| orders | Student course payment history and provider references |
| demoPayments | Explicitly separate simulations |
| assets | Existing file data/references; authorized course/preview/download checks |
| tutor / tutorConversations | User/course conversation state |
| aiCourseJobs | Owner/job/course, state/stage, references/media and safe errors |
| courseVideoAssignments / lessonVideoRecommendations | Course/lesson media and background discovery state |
| youtubeUsage / youtubeSearchCache / youtubeVideoMetadata | Quota/cache/public metadata with expiry |
| studentVideos / videoPlaylists / studentAdditionalLearning | Personal video and additional-learning records |
| practiceAttempts / activity / notifications | Learning actions and own-user communications |
| settings / limits / audit / announcements | Platform configuration, rate counters, existing audit and announcements |

List describes inspected modules; actual populated collections and counts were not queried.

## Current schema rules

Course statuses: draft, review, rejected, published, unpublished, archived. Levels: Beginner, Intermediate, Advanced. Lesson types: text, video, resource, quiz. Existing validation includes distinct section/lesson IDs, bounded sections/lessons, quiz choices and a valid correct-answer index. Current schema caps total lessons at 120.

Existing certificate eligibility/revocation follows enrollment and learning services. Public verification must not expose private student/course state unnecessarily.

Money uses integer minor units plus currency. Existing course flow remains USD-oriented; do not infer multi-currency settlement from a three-character currency field.

## Important existing indexes

- Unique users.email.
- Sessions/tokens expiry TTL and user lookup.
- Unique enrollments(userId, courseId).
- Unique sparse certificate.code.
- Unique reviews(courseId, userId).
- Unique pending order(userId, courseId, status) through partial filter.
- Unique sparse Stripe session ID.
- Unique demo payment(userId, courseId).
- AI job indexes prepared in creator service, including unique courseId.
- Course status/category/owner/instructor/catalog sorting indexes.
- User/course/time histories plus TTL caches/usage/download records.

Index creation is a database operation and can fail against conflicting existing data. TTL cleanup is asynchronous behavior, not precise scheduling or evidence-retention assurance.

## Proposed SaaS database changes — not implemented

Reuse reviewed Tenant/Membership concepts only after security review. Possible future logical records: organizations, memberships, invitations, versioned plans, subscription terms, entitlements, invoices/receipts and durable approval/audit infrastructure. Names are proposals, not current activated collections.

Global users/sessions remain global. Tenant-owned course/enrollment/asset/report/job references need server-derived ownership and same-organization validation. Unknown legacy ownership stays unresolved, never guessed. Shared public video cache must not contain private search/context records.

## Migration, retention and recovery

No migration, index creation, seed or database connection occurred for this handbook. Any future change needs exact schema/index plan, collision/ownership analysis, approved backup and restore validation, compatibility reads/writes and per-record rollback boundaries.

Do not delete historical orders, enrollments, certificates, audit or provider evidence to simplify a migration. Retention/deletion policies, storage encryption, DB privileges, backup topology and restore objectives remain Owner/operations decisions.

Prior proposal: [SaaS database design](../saas-transformation-review/SAAS_DATABASE_DESIGN.md). Its future schema table is not activation authority.
