# EduNex Smart Video Learning and Offline Course System

## Audit and integration

Video search previously used one endpoint for course recommendations and open-ended YouTube queries. A missing key, an upstream error, or an empty YouTube response could all appear as a course catalog search. The existing lesson player, course video approval, resource upload, MongoDB student video library, and AI provider adapters were reused. Interactive Video Learning now requests explicit live search. Course recommendations continue using their existing catalog and approval workflow.

## Student and admin workflows

| Route | What it supports |
| --- | --- |
| `/videos` | Topic or channel search, language relevance, duration, sort order, and pagination. An optional course adds context. |
| `/videos/watch/:videoId` | Embedded playback, playback position, saved videos, playlists, personal notes, course resources, and Video Tutor. |
| `/videos/saved` and `/videos/recent` | Saved and recently watched videos, search by title, channel or topic, course filtering, and private playlist management. |
| Course details and learning player | Download Course dialog with file sizes, resource categories, ZIP packages, individual downloads, progress, retry, and offline saving. |
| `/offline-learning` | Device storage, saved materials, removal, download history, and a lightweight reader that reloads offline after initial setup. |
| `/admin/youtube-api` | Server credential status, a live connection test, language and search defaults, request and cache metrics, and quota and provider errors. |

Video Tutor uses public video metadata, student-supplied excerpts, and authorized lesson text or supported attachments. A linked PDF is sent only when the learner opts in and the chosen AI adapter supports it. Direct YouTube captions are unavailable to this integration. For transcript-based learning, instructors can attach an authorized plain-text transcript to a lesson.

Only active enrolled students can request course downloads. Attached videos require an administrator to confirm the rights and enable offline distribution per lesson. Uploaded course PDFs, lesson notes, instructor-authored practice assignments, and supported resources can be packaged. Older browser-only assignment drafts are outside the course resource database. ZIP selections can contain up to 32 MB of material. Offline files live in IndexedDB on the device where they were saved. The service worker caches the reader shell and leaves API responses off the cache. The offline reader needs an initial online visit on a secure origin or localhost. Server access checks apply to new downloads, and downloaded local copies remain under the device owner's control. YouTube playback requires a connection.

## API and database changes

| Endpoint | Access and behavior |
| --- | --- |
| `GET /api/youtube/search?live=1` | Signed-in live search. Empty results and provider failures have distinct responses. |
| `GET /api/youtube/channels`, `GET /api/youtube/videos/:id` | Existing channel lookup and extended video metadata and embedding availability. |
| `GET /api/videos/library`, `GET/PUT /api/videos/library/:id` | Existing student-only saved/watch records with search, course/topic context, and personal notes. |
| `GET/POST /api/student/playlists`, `PUT/DELETE /api/student/playlists/:id` | Student-owned playlists, rename, description, and add/remove members. |
| `POST /api/youtube/videos/:id/tutor` | Student-only video questions with bounded history and existing AI limits. |
| `GET /api/courses/:courseId/downloads`, `GET /api/courses/:courseId/downloads/:id` | Enrolled student manifest and individual download. |
| `POST /api/courses/:courseId/download-package` | Enrolled student ZIP by material category. |
| `GET /api/student/offline-materials` | Per-student history of prepared transfers. Device-local availability comes from IndexedDB. |
| `GET/PUT /api/admin/youtube-api`, `POST /api/admin/youtube-api/test` | Admin settings, operational metrics, and connection test. |

- Extended `studentVideos` with optional notes, course and topic. It remains the source of bookmarks and playback history.
- Added `videoPlaylists` and indexed ownership. Membership references existing video IDs.
- Added time-limited `youtubeVideoMetadata` and `youtubeUsage` collections for short-lived metadata and first-party operational metrics. YouTube view counts are shown from the live provider response.
- Added `downloadHistory` with student/course references and 90-day expiry. A prepared transfer indicates the server authorized and prepared the response.
- Extended the embedded lesson schema with the optional `downloadAllowed` flag. Existing uploaded videos require explicit permission for the new download paths.

## Files created

- Backend · `server/course-downloads.js`, `server/download-zip.js`, `server/video-tutor.js`
- Frontend · `src/pages/student/VideoLearning.jsx`, `src/pages/student/OfflineLearning.jsx`, `src/pages/admin/YouTubeSettings.jsx`, `src/components/courses/CourseDownloads.jsx`, `src/services/courseDownloads.js`, `src/styles/video-learning.css`
- Offline reader · `offline-public/offline-worker.js`, `offline-public/offline.html`, `offline-public/offline-shell.js`, `offline-public/offline-shell.css`, `offline-public/offline-store.js`
- Documentation · `docs/SMART-VIDEO-OFFLINE.md`

## Files modified

- Backend · `server/app.js`, `server/course-models.js`, `server/courses.js`, `server/db.js`, `server/video-library.js`, `server/youtube.js`, `server/flows.test.js`
- Frontend · `src/components/layout/DiscoveryPalette.jsx`, `src/components/learning/LessonVideoSearch.jsx`, `src/context/AppContext.jsx`, `src/layouts/WorkspaceLayout.jsx`, `src/main.jsx`, `src/pages/admin/CourseVideos.jsx`, `src/pages/instructor/Studio.jsx`, `src/pages/public/CourseDetails.jsx`, `src/pages/student/Player.jsx`, `src/pages/student/Videos.jsx`, `src/routes/AppRoutes.jsx`
- Build and entry point documentation · `vite.config.js`, `README.md`

## Verification and configuration

- All 27 automated tests passed. `npm.cmd test` exercises enrollment and resource permissions, licensed video downloads, ZIP contents, channel resolution, result metadata, cache behavior, quota errors, playlist ownership, and Tutor context.
- The production build passed. `npm.cmd run build` produces the production application and the offline reader assets.
- Edge testing used an isolated MongoDB database and simulated the YouTube Data API. Desktop and mobile checks included search filters, the embedded player, save and notes, playlists, admin settings, ZIP transfer, and reading then removing a downloaded note after a fresh navigation with the network disconnected. The Video Tutor also rendered a live Groq response.
- Enable YouTube Data API v3 in Google Cloud, restrict the key to that API, and set `YOUTUBE_DATA_API_KEY` in the server environment. Restart and use **Administration → YouTube API Management → Test API connection**. The local backend requires this key for live custom searches. Use the existing AI provider environment settings for the Video Tutor.
- Google references. [YouTube search](https://developers.google.com/youtube/data/reference/rest/v3/search/list) · [Video metadata](https://developers.google.com/youtube/data/reference/rest/v3/videos/list) · [IFrame player](https://developers.google.com/youtube/iframe_api_reference) · [YouTube API developer policies](https://developers.google.com/youtube/terms/developer-policies).

## Custom topics and My Additional Learning

Students can choose a curriculum topic or type any independent topic. The entered text takes precedence. Custom searches omit the selected course context and the original lesson ID from the video workspace. The course dropdown remains optional. Empty topic submission displays a validation message.

My Additional Learning is available at `/additional-learning`. The student-owned `studentAdditionalLearning` collection stores normalized topic identities, optional course references, search filters, search counts, topic notes, and AI suggestions. Existing `studentVideos.learningIds` connect personal topics to bookmarks, watch history, and video notes. Playlists continue using the existing student playlist service.

The new APIs are `GET/POST /api/student/additional-learning`, `GET/PATCH /api/student/additional-learning/:id`, and `POST /api/student/additional-learning/:id/recommendations`. Reads and writes enforce ownership. The Tutor uses configured provider adapters and existing usage limits. Suggested channel names are labeled AI suggestions. Video results come from the YouTube API.

Verification passed with 29 automated tests, the production build, and Edge checks of course-topic queries, custom queries, standalone searches, channel and language filters, bookmarks, persisted personal notes, empty-input feedback, and mobile layout. Tests assert that personal learning writes leave course curriculum and enrollment progress unchanged. A live JWT Authentication query returned ten CodeWithHarry videos and a live Groq request generated a topic guide.


## Smart Playlist Management

My Playlists is available at `/playlists`. The dashboard supports search, custom categories, privacy filters, recently updated and recently played ordering, covers, counts, and management actions. Playlist details use `/playlists/:playlistId`. Signed-in EduNex users can view public playlist links. Ownership is required for edits, video membership changes, ordering, covers, duplication, sharing-link creation, and deletion. Existing records default to private.

The existing `videoPlaylists` collection now also supports category, privacy, an optional cover image, learning-topic and enrolled-course associations, revision numbers, and the last played video. Video IDs remain ordered references. Reordering uses revision checks and an exact membership comparison to avoid overwriting a concurrent change. A video can appear once in each of several playlists. Deleting a playlist removes its document and derived associations. Saved videos stay in the student library.

The Add to Playlist dialog appears on video cards and players. Students can select several playlists or create one inside the dialog. Topic searches can be associated with playlists through My Additional Learning. Course completion continues to use the official lesson completion APIs.

Playback uses the existing YouTube iframe and player API. Previous and Next buttons, direct selection, resume positions, and the video-ended callback handle sequencing. Browser autoplay rules can require a user to press Play between videos. Embedding errors offer another video or the official YouTube link.

### Extended APIs

- `GET/POST /api/student/playlists` preserves the existing list/create contract. `dashboard=1` adds paginated search, category, privacy, and sort filters.
- `GET/PUT/DELETE /api/student/playlists/:id` supports authorized detail views and owner management.
- `POST /api/student/playlists/:id/videos` and `DELETE /api/student/playlists/:id/videos/:videoId` manage video membership.
- `PUT /api/student/playlists/:id/reorder` stores a validated order using the current revision.
- `POST /api/student/playlists/:id/duplicate` creates a private copy in the same order.
- `GET /api/student/playlists/:id/share` returns an EduNex link for an owned public playlist.
- `GET /api/student/playlists/:id/cover` checks visibility before serving a cover.
- `POST /api/student/playlists/:id/play` records the owner's recent playback. Other authorized viewers receive playback access without changing owner activity.

### Playlist files

Created `server/playlists.js`, `src/components/learning/PlaylistControls.jsx`, and `src/pages/student/Playlists.jsx`. Extended the existing app route mounting, database indexes, video library integration, YouTube player, video search cards, learning-topic associations, student routes and navigation, and shared video styles. Existing Saved Videos endpoints remain usable.

### Playlist verification

The production build and all 30 automated tests passed. Tests include concurrent duplicate additions, metadata edits, category filters, saved-video retention, cover access, private/public permissions, ordering and stale revisions, duplication, and personal learning associations. Edge checks cover modal creation, multi-playlist addition, drag and accessible reordering, refresh persistence, share links, duplication, deletion, and desktop/mobile layouts. Player sequencing and unavailable-video recovery are tested using simulated official player events. Actual playback still depends on YouTube availability and browser playback permissions.

