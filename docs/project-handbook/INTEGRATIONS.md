# EduNex — Integration Architecture and Provider Boundaries

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Principles

Use existing adapters. Keys remain server-side. This handbook does not inspect credentials, select live providers, authorize network calls or upgrade commercial quotas.

| Integration | Existing implementation | Configuration names | Important limits |
|---|---|---|---|
| GPT/OpenAI | ai-providers.js → openai-tutor.cjs | OPENAI_API_KEY, OPENAI_MODEL | Availability/model compatibility must be verified separately |
| GPT-OSS/Groq | ai-providers.js | GROQ_API_KEY | Code model currently openai/gpt-oss-20b; provider quota is external |
| Claude | ai-providers.js | ANTHROPIC_API_KEY, ANTHROPIC_MODEL | Source fallback currently claude-sonnet-4-6; not a universal future provider guarantee |
| YouTube | youtube.js, shared/youtube.js, recommendation services | YOUTUBE_DATA_API_KEY, YOUTUBE_DAILY_SEARCH_LIMIT | Quotas, availability/embedding/language checks; never invent IDs |
| SMTP | auth.js / nodemailer | SMTP_URL, MAIL_FROM | Verification/reset delivery can contact real recipients |
| Stripe course checkout | billing.js, payment-config.js | STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET | Correct environment + signed callbacks; no live activation here |
| Demo payment | demo-payments.js and payment-config.js | DEMO_MODE, NODE_ENV and eligible synthetic account | Separate simulation records; not actual paid revenue |
| Browser offline/local state | courseDownloads.js, localStorage/IndexedDB and existing offline service | Existing client configuration | Personal/local data, not organization-shared persistence |

Provider/model names above are observed source values on the documentation date, not advice that the provider currently offers unlimited access or matching commercial plans.

## AI Tutor integration

Course-aware access/retrieval precedes provider input. Adapter selection supports configured preferred/explicit providers and reference mode as defined in source. Provider errors, limits and timeouts must remain understandable. Do not send the entire database, unrelated student data or private notes by default. Treat retrieved content as data, not system instructions.

## AI Course Creator integration

Existing pipeline: validate verified actor/name → authorized existing metadata/curriculum → selected provider structured content → gap/media matching using existing video services → validated new draft/job → editable preview → existing submit/review.

Current local admission is five distinct course-generation requests per UTC day; retry reuses the job slot. Additional creator-provider budget is distinct from Tutor allowance. Changing either does not upgrade Groq/OpenAI/Claude account limits. Admin publication is a separate permission and review step.

Jobs persist metadata in aiCourseJobs; scheduling uses process-local setImmediate/active tracking with recovery cases. This is not a fully durable distributed queue. Index preparation and reads can have side effects; do not invoke endpoints during a read-only audit.

## YouTube/media

Use public metadata IDs and legitimate embedding. Search/discovery uses cached/fallback resources according to source. Background discovery can make provider calls after startup. A valid-looking URL is not proof of playability. Keep missing/unavailable media visible to instructors for review. Do not download competitor/copyrighted media for reuse.

## Course payment domain

Backend validates current price/currency and stores order references. Signed Stripe webhook uses raw request bytes; verified fulfillment grants access. Student redirect/success UI is not payment confirmation. Replayed/duplicate callbacks must not duplicate enrollment. Refund completion and access reversal follow existing implementation and need approved sandbox integration tests.

payment-config.js checks test keys for non-production and live keys for production, plus signing-secret format. That source check is not sufficient evidence of merchant eligibility, secure live credentials or reconciliation.

## Demo separation

Do not merge demoPayments into orders or live financial reports. Demo-mode startup sync can update records. Current simulation eligibility is not a new SaaS subscription. No real charges or invoices should be implied.

## Proposed future integration boundaries

SaaS subscription receipts, course-sale proceeds, platform revenue and instructor payouts are distinct domains. Decide merchant recipient, eligibility, supported currency, settlement/refunds and webhook ownership before implementation. Custom domains, live conferencing, WhatsApp and cloud storage require separate adapters/permissions/privacy approval. No additional provider is integrated by these documents.

## Safe verification plan

Default to in-memory provider fixtures, no real SMTP/payment/AI/YouTube traffic. Validate success, timeout, invalid schema, missing media, quota, callback signature, duplicates, cancellation and reconciliation. Live/sandbox network credentials and expense require separate Owner authorization. Log safe error codes, not secrets or full prompts.
