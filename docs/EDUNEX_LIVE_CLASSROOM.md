# EduNex Live Classroom

Both instructor and student workspaces link to /live-classes. The original Schedule page remains available for calendar events. A live class belongs to one published course and its instructor. Only the owner can schedule, start, end, or record it. Students need an active enrollment. Each browser receives a room-only LiveKit token after the API checks access.

## Local development with public Jitsi

Development defaults to Jitsi. Set LIVE_CLASS_PROVIDER=jitsi explicitly to document that choice. Keep APP_URL on localhost. EduNex does not start a local LiveKit process in this mode. The provider name and randomly generated room identifier are stored with each class. Edit and save a previously scheduled LiveKit class to create a Jitsi room for it.

Schedule a class for a published course. If SMTP is configured, verified students with active enrollments receive the title, course, instructor, UTC date and time, and an HTTPS link directly to meet.jit.si. They can also open it in a new tab from their student dashboard. Local .test accounts can see the dashboard link but receive no external email. The existing Gmail settings work without publishing EduNex.

The instructor opens the meeting on Jitsi and signs in there to start it. After joining, they can confirm Live in EduNex. Scheduled invitations never claim the room is already live. Live status is instructor-confirmed, and EduNex does not receive room or attendance events from the public service. End the room in Jitsi, then mark it completed in EduNex. Public room links can be forwarded, so instructors should enable the Jitsi lobby. This service is for development and testing only.

Students can open the emailed link on Android Chrome or iPhone Safari and select Continue on the web if offered. On a phone, the local EduNex dashboard is still localhost, so use the direct Jitsi URL from email.

## Deploy LiveKit for production

Set the following environment variables on the EduNex server. Use a dedicated LiveKit project or a dedicated self-hosted instance for EduNex rooms.

| Variable | Purpose |
| --- | --- |
| LIVEKIT_URL | LiveKit Cloud project WebSocket URL, for example wss://project-id.livekit.cloud |
| LIVEKIT_API_KEY | Server-side key for room management and webhook verification |
| LIVEKIT_API_SECRET | Server-side secret for token signing and webhook verification |
| LIVE_CLASS_EARLY_START_MINUTES | Optional early-start window from 0 to 120 minutes. The default is 0. Instructors can start until the scheduled start plus the scheduled duration. |

Use HTTPS for EduNex and the WSS URL in the LiveKit Cloud project settings. The browser only receives the project URL and an expiring room token. Serve LiveKit signaling on the configured origin allowed by EduNex's Content Security Policy. Configure [LiveKit WebRTC networking](https://docs.livekit.io/transport/self-hosting/ports-firewall/) so browsers can reach the media server and TURN where required.

Configure [LiveKit webhooks](https://docs.livekit.io/home/server/webhooks/) to send signed events to https://your-edunex-domain/api/webhooks/livekit. Preserve the raw webhook body and Authorization header at the reverse proxy. Verify that the provider receives HTTP 204. EduNex records attendance from LiveKit join and leave events. It closes open attendance intervals when the class ends. Chat and raised hands are session data.

On self-hosted LiveKit, set room.auto_create to false. EduNex explicitly creates every room. This prevents a previously issued token from recreating a deleted room during its short validity period. For managed LiveKit, verify equivalent deleted-room behavior before launch. Run the EduNex API as a long-lived process for notification delivery, reminders and room cleanup. Stream `/api/live-classes/events` without proxy buffering or caching. Connections receive only refresh signals, and access is checked again when the app fetches the latest records. The app periodically refreshes as a fallback for disconnected streams and deployments with multiple API instances.

## Subscription access

EduNex accepts its existing active demo subscriptions only when development demo mode is enabled. The public payment code in this checkout has no real instructor subscription provider. In production a trusted billing integration or operator must provision a server-side liveClassroomSubscription entitlement on an existing instructor user after verifying a real subscription. Store status as active and verifiedAt, startsAt and expiresAt as MongoDB Date values. Update the entitlement on renewal or cancellation. The feature does not accept entitlement changes from browsers and does not change any payment flow.

## Live Now email alerts

In LiveKit mode, instructors starting a class trigger the existing in-app alert and, when public classroom URLs and SMTP are configured, an email to verified students with an active enrollment. The email links to the authenticated class page. Students who open it on another device sign in and tap Join live class. EduNex queues alerts and retries temporary mail failures while the class is live. Set LIVE_CLASS_EMAIL_NOTIFICATIONS=false to turn off email only.

For phone access, set APP_URL to the deployed HTTPS EduNex origin and LIVEKIT_URL to a browser-reachable secure LiveKit origin. Configure the same server-side SMTP settings used for account mail. EduNex skips sending classroom links in loopback deployments so students do not receive links that point to their own phone.

## Optional same-machine development

Set LIVEKIT_LOCAL_EXECUTABLE to a trusted local LiveKit server executable and set LIVEKIT_URL to ws://127.0.0.1:7880. Provide a development API key and a strong secret in the local .env file. EduNex starts the media server on loopback and automatically sends its signed webhooks to the local API. Reserve the signaling port and the following TCP and UDP ports for LiveKit. This setup is for browsers running on the same machine.

## Optional recording

Enable [LiveKit Egress](https://docs.livekit.io/transport/media/ingress-egress/egress/) and configure all four server variables below. Recordings are off by default and require the instructor to explicitly start them. Use a private bucket and a dedicated storage credential scoped to the edunex-live/ prefix. Give the credential write access for Egress and read access for EduNex. Set recording consent and retention policy before enabling the feature.

- LIVEKIT_RECORDING_BUCKET
- LIVEKIT_RECORDING_REGION
- LIVEKIT_RECORDING_ACCESS_KEY_ID
- LIVEKIT_RECORDING_SECRET_ACCESS_KEY
- LIVEKIT_RECORDING_ENDPOINT (optional HTTPS S3-compatible endpoint)

MongoDB stores the recording object reference and processing status. For completed classes, instructors and currently enrolled students can request a playback link valid for 60 seconds. The media file stays in object storage.

## Verification

Run npm test and npm run build. Test with an instructor who owns a published course, one enrolled student, and one unenrolled student. Confirm the first two users join the same room and the third cannot see or join it. Verify signed webhooks, session-end attendance, microphone permissions, chat, camera, screen sharing and mobile controls on your deployment. If Egress is enabled, record a short class and verify access to the saved object.
