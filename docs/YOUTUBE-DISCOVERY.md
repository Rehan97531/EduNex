# Universal YouTube discovery implementation report

Date: 2026-11-21

## Outcome

EduNex now uses the same course-aware discovery flow for every course. Live YouTube recommendations were fetched and cached for all 30 existing study lessons in the three foundation courses:

| Course | Study lessons with live results | Cached video references |
| --- | ---: | ---: |
| HTML | 9 / 9 | 107 |
| CSS | 9 / 9 | 93 |
| JavaScript | 12 / 12 | 127 |

These are actual API results, not invented availability counts. References can repeat across topics. Availability may change on YouTube.

Two topics in each original course (React, Node.js, Express.js and MongoDB) also returned videos during live checks. An actual CodeWithHarry channel-ID search for CSS Flexbox returned 10 videos without crossing to another channel.

## Phase 1: Audit and root cause

Inspected the existing YouTube service, local catalog, background worker, lesson access routes, assignment routes, Mongoose course schema, course builder, player, discovery dialog, admin management pages and integration tests.

The original four courses had curated local fallback references. The new foundation courses depended on live recommendations. The background worker had a hard daily ceiling of 20 upstream searches; the audited database showed that ceiling had already been exceeded by repeated local attempts. The new courses had queued jobs but no fetched live items.

Channel selection already sent actual IDs. The gaps were no live fallback after an empty channel search, no retained selected channel for a later retry/filter submission, and overly restrictive combined course/topic queries. Some admin searches were using the compatibility catalog flow instead of explicit live discovery.

No existing authentication, payment processing, enrollment, lesson IDs or progress records were replaced.

## Phases 2, 4, 5 and 10: Universal search

- Added shared, course-agnostic query generation from course/topic context.
- Retained explicit channel IDs separately from channel names in the UI.
- Deduplicated channel suggestions by ID and normalized display name.
- Added bounded, sequential simplified queries.
- If channel-specific queries are empty, offer relevant cross-channel videos with an explicit explanation.
- Preserved the effective query and effective channel through pagination.
- Kept channel-only searches independent of course topic filters.
- Added Most Viewed sorting alongside relevance and publication date.
- Preserved language and duration preferences.
- Filtered live results through public/embeddable metadata and a topical relevance check.
- No search modifies curriculum, enrollment or official completion.
- Optional per-course preferred channels are verified against YouTube and can be cleared.

Search parameters follow the official [search.list reference](https://developers.google.com/youtube/v3/docs/search/list) and channel lookup follows [channels.list](https://developers.google.com/youtube/v3/docs/channels/list).

## Phase 3: Editable curriculum templates

Added complete draft outlines with three levels:

- HTML: 24 topics.
- CSS: 28 topics.
- JavaScript: 31 topics.

A new course title can generate its draft outline in the existing builder. Administrators can edit, reorder, add and remove draft topics. Other course titles use the existing configured AI adapter where available; otherwise an explicitly labeled starter outline is provided.

Generated outlines have empty lesson bodies and cannot pass existing publication checks until content is authored. Existing published curricula are preserved; this update does not append empty template lessons to existing enrollments or change their completion denominators.

## Phases 6 and 7: Availability and reliability

- Availability states: available, searching, no_matches, configuration_required and search_failed.
- Counts reflect visible authorized references.
- Authenticated lesson requests can populate uncached recommendations without waiting behind the background queue.
- Shared in-flight requests and database leases prevent duplicate concurrent fetches.
- Successful search responses are cached for six hours; empty provider queries for five minutes.
- Lesson results retain the established seven-day refresh cycle; empty lesson searches are cached for six hours.
- Failed searches retain retry information and never become permanent empty successes.
- The background allowance uses 75 percent of the configured local search budget, reserving capacity for interactive searches.
- Provider errors stop fallback attempts; invalid channels, configuration issues, network failures and quota errors have separate messages.
- Secrets remain in the backend. Removed the YouTube key value from the example environment file; the live environment was preserved.

The local request budget is a safeguard, not a guarantee of available Google quota. Check the project's actual limits in Google Cloud; see Google's [quota documentation](https://developers.google.com/youtube/v3/determine_quota_cost).

## Phases 8 and 9: Management and UI

Reused existing admin approval, replacement, removal and preview flows. Added persisted assignment ordering with accessible Move Up/Down controls and ownership/role checks. Reused horizontal video cards for search results, including thumbnail, metadata, Watch, Save and admin Add to Course actions. Added retry and empty-state messaging and a preferred-channel picker.

Existing official videos and discovered recommendations remain separate. Only existing admin management actions can approve a video as official.

## API changes

| Endpoint | Change |
| --- | --- |
| GET /api/youtube/search | Bounded fallback, queryUsed pagination, actual channel IDs, viewCount sort and clear alternative-result metadata |
| GET /api/youtube/channels | Deduplicated verified channel results |
| GET /api/courses/:courseId/player | Added per-lesson videoStatus alongside videoCount |
| GET /api/courses/:courseId/lessons/:lessonId/recommendations | Authenticated demand discovery; count, status and retry metadata |
| GET/POST /api/studio/:courseId/lessons/:lessonId/recommendations | Reused admin discovery/refresh with demand discovery |
| POST /api/studio/curriculum-template | New admin-only draft-outline endpoint |
| PUT /api/studio/:courseId/discovery-settings | New verified preferred-channel setting |
| PUT /api/studio/:courseId/lessons/:lessonId/videos/order | New validated assignment ordering |

## Database changes

No new collections and no destructive migration.

- Courses: optional preferredYouTubeChannel containing a verified ID and title.
- lessonVideoRecommendations: lease, foreground cooldown, error/retry and effective-query metadata.
- courseVideoAssignments: persisted position.
- Existing collections and indexes are reused.

## Files created

- shared/video-search.js
- server/curriculum-templates.js
- server/video-query.test.js
- docs/YOUTUBE-DISCOVERY.md

## Files modified

Backend:
- server/youtube.js
- server/video-recommendations.js
- server/learning.js
- server/courses.js
- server/course-videos.js
- server/course-models.js
- server/ai-providers.js
- server/flows.test.js

Frontend:
- src/components/learning/LessonVideoSearch.jsx
- src/components/learning/RecommendedVideos.jsx
- src/pages/student/Player.jsx
- src/pages/instructor/Studio.jsx
- src/pages/admin/CourseVideos.jsx
- src/pages/admin/YouTubeSettings.jsx

Configuration:
- .env.example

## Phase 11: Verification

- Automated regression suite: 34 tests.
- Production frontend build succeeds.
- Browser checks: duplicate channel suggestions, ID selection, filter retention, pagination, in-LMS iframe, explicit cross-channel fallback, verified preferred-channel save/clear and new-course draft generation.
- Responsive browser checks at 1440, 768 and 390 pixels.
- Backend tests cover English/Hindi/Urdu relevance preferences, duration, sorting, empty results, restricted embedding, provider configuration/network/quota failures, concurrent-request reuse, negative caching, future-course discovery, private lesson authorization, ordering and preferred-channel permissions.
- Live provider checks: every existing HTML/CSS/JavaScript study topic, two topics in each original course and one actual channel-filtered search.
- Confirmed all foundation-course recommendation caches persisted through a local server restart.

## Student channel-selection correction

A recent search chip now immediately executes its stored topic/channel query instead of only filling the form. Results appear before search history. Student requests keep the selected channel filter; a no-match response does not silently substitute cross-channel recommendations.

Ambiguous display names now require explicit channel selection. For example, a live search for "codewithherry" returned both CodeWithHarry and similarly named creators. The actual channel ID selected by the student controls the video request.

The default local daily allowance is now 100 requests, and background discovery pauses once 75 percent of the shared allowance has been used. This reserves interactive capacity within the configured budget and does not bypass Google quota enforcement. Successful provider responses also persist in the expiring youtubeSearchCache collection, avoiding repeated calls after server restarts. The cache uses hashed keys and a TTL index.

Verification: 34 regression tests passed; the student Learning Player browser flow was verified from recent-chip selection through channel selection and in-LMS iframe viewing. Production build passed.

## Provider quota outage recovery

The live provider returned quota failures even though the local daily counter had not reached its configured limit. Raising that local limit cannot restore Google quota.

Provider quota failures now carry a safe retry timestamp and Retry-After header. A persisted cooldown prevents repeated upstream search calls during that period; previously cached exact-query responses remain usable. Daily quota reset calculations use America/Los_Angeles and account for daylight saving. Short provider rate limits use a one-minute retry delay.

When a live student search is quota-limited, the backend can return still-valid cached public video references matching the requested channel ID, topic and supported filters. These are explicitly labeled as cached; another channel's videos are never substituted. If there is no matching cache, the quota message remains visible. The UI shows the retry time and disables repeated Retry Search clicks until that time.

Channel-name spelling normalization applies to live lookup as well as compatibility lookup. Cached verified channel metadata can supply matching channel choices during a provider outage. A live check of "apnacollage" recovered the cached actual Apna College channel rather than a similarly named creator.

Verification: 35 regression tests, focused cached-channel recovery tests and an isolated student browser check. The browser check confirmed retry-time messaging, disabled repeated retries and same-channel cached results with only one simulated provider call.

Google Cloud controls fresh provider quota. Administrators must wait for the applicable reset or obtain an approved quota increase for sustained additional live-search capacity. EduNex does not rotate credentials or bypass provider limits.

## Limits and configuration

The existing backend YouTube key was sufficient for live verification; no new secret is required. Quota-limited jobs remain retryable. Language is a relevance preference, not a guarantee of a video's spoken language.

Embeddable metadata and LMS iframe behavior were verified. Playback can still be refused by YouTube due to region, account, age or later availability restrictions. EduNex retains its official external link and unavailable-video handling; it does not download or bypass streams.

The build still reports its existing advisory about chunks over 500 kB. This feature did not redesign unrelated pages.
