# EduNex — Project Initialization and Safe Setup

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Read before running anything

This is a runbook, not permission to execute it. Commands below were NOT executed for this documentation package. Never point initialization, seed, development or test commands at existing production/customer/development data without separate explicit authorization.

Root README contains historical demo/seed instructions. Preserve it as a historical source; use the precautions here for planning. Starting this app is not read-only: connect() creates indexes, startup synchronizes approved demo records and may schedule YouTube/AI discovery.

## Prerequisites

- Existing project and package-lock.json; preserve user changes and untracked files.
- Node.js >=22.12 as declared by package.json, and matching usable npm.
- MongoDB available only through an approved isolated instance/database for development.
- Available loopback ports; existing Vite configuration uses strictPort and API proxy to 127.0.0.1:PORT, default 5000. Vite default development address is 5173; runtime availability is not verified here.
- Existing dependencies or separately approved installation.
- No new framework/library required.

The isolated test harness currently hardcodes MongoDB 9.0's standard Windows mongod.exe path. That is a harness dependency, not proof that the binary exists or a universal app MongoDB version requirement.

## Initialization sequence

1. Review current Git state without staging/reset/clean. Snapshot approved source including untracked files to a separately approved location; hashes alone are not backups.
2. Confirm exact existing codebase, package scripts and config. Do not initialize a new starter application.
3. In a clean authorized checkout, install locked dependencies only if approved:
~~~powershell
npm.cmd ci
~~~
4. Prepare local configuration from .env.example only if .env does not already exist. Never overwrite an existing environment file. Keep all keys server-side and excluded from source control.
5. Select a newly generated empty disposable development database on a dedicated approved process. Do not rely on the app's fallback database: server/db.js defaults to localhost:27017/edunex.
6. Use no live AI/YouTube/SMTP/payment credentials for synthetic setup. Prevent inherited credentials from being used; an empty provider environment is not a network-isolation boundary.
7. Decide verification/demo/bootstrap policy explicitly before creating users.
8. Start services only after startup/data/provider effects are approved.

## Configuration reference

| Variables | Purpose and precaution |
|---|---|
| PORT, APP_URL | API port and app origin; production requires approved HTTPS origin |
| MONGO_URL | Exact approved target; connects and creates indexes |
| NODE_ENV | Runtime mode; production changes cookies and startup validation |
| DEMO_MODE | True only in deliberately authorized non-production simulation |
| SMTP_URL, MAIL_FROM | Verification/reset email; blank means no approved real delivery |
| STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET | Course commerce only; no live activation by setup documentation |
| OPENAI_API_KEY, OPENAI_MODEL | Existing GPT adapter |
| GROQ_API_KEY | Existing GPT-OSS adapter |
| ANTHROPIC_API_KEY, ANTHROPIC_MODEL | Existing Claude adapter |
| AI_DAILY_LIMIT | Existing platform AI fallback/configuration; inspect actual service settings |
| YOUTUBE_DATA_API_KEY, YOUTUBE_DAILY_SEARCH_LIMIT | Existing search/metadata quota |
| VIDEO_AI_MATCHING | Background matching control; not a general offline/network block |
| ADMIN_EMAIL, ADMIN_PASSWORD | Approved bootstrap only, not automatic production account creation |

Variable names were inspected; real .env values, accounts and secrets were not accessed.

## Existing startup commands — effects are intentional

~~~powershell
npm.cmd run dev
~~~
Starts Express + Vite and DB/index/startup work. Use only a configured authorized environment. No seeding is implied by this command; an empty catalog can be legitimate.

~~~powershell
npm.cmd run build
npm.cmd start
~~~
Build writes dist. Start serves built app/API, normally on 5000, and performs backend startup effects. This is not production deployment authorization.

~~~powershell
npm.cmd run local
~~~
Not a neutral shortcut: server/local.js launches a local Mongo process, sets demo mode, uses local data storage, runs seed and starts the application. Do not run against existing LMS storage simply to inspect UI.

## Accounts, sample data and initial courses

Registration remains Student-only. A new empty environment cannot be assumed to contain verified users, instructors or administrators. Real SMTP or explicitly approved local demo verification is needed according to current code.

Seed/bootstrap writes users, roles and catalog. Foundation-course and curriculum-upgrade scripts also write records. Run only after separate approval for an exact empty disposable target, synthetic credentials and intended sample records. Never rerun these as a repair for a populated LMS. No demo passwords are published in this handbook.

## Troubleshooting without destructive fixes

- Port conflict: identify owner; do not terminate existing Node/Mongo/browser processes.
- Old appearance on Express: inspect dist asset hashes; source edits need an approved build. Hard refresh may clear cache but is not a backend repair.
- AI unavailable: check redacted configuration/status and provider error classification; do not claim a local limit change increases provider quota.
- Empty catalog: check configuration/authorized data; do not seed automatically.
- DB connection error: confirm exact target/instance before starting anything; never silently fall back to edunex.
- Verification unavailable: distinguish absent delivery configuration from a broken registration API.

## Exit criteria

Record commands actually run, exact DB ownership, process PIDs, synthetic data, provider isolation, build/test results and cleanup receipts. Release readiness requires the independent gates in [Release](RELEASE_ROLLBACK.md).
