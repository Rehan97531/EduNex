# AI Course Creator routing

The AI Course Creator automatically ranks eligible OpenAI GPT, Anthropic Claude and Groq options for each generation or regeneration. The workspace displays provider status and the active provider while work is in progress. GPT-OSS requests use the Groq endpoint and are counted as Groq. Administrator settings for Tutor defaults remain separate.

The router scores curriculum, review and compact regeneration using profile-specific weights for quality, response capacity, speed and cost. Initial capability weights are estimates, not benchmarks. Observed request success and latency, provider rate-limit headers and any configured blended rates refine the ranking. Provider billing credit balances are not queried. A quota-exhausted badge means the provider returned a billing or quota error, and rate-window counts refer only to throttling.

The router attempts alternate approved providers on provider errors and unusable structured output. Invalid requests, cancellation and EduNex quota errors stop the route. Each course provider can have one validator repair attempt, and OpenAI's automatic SDK retries are disabled for course routing. Failover respects provider Retry-After and does not wait inside a job. Rate errors cool down by default for one minute, billing errors for thirty minutes and temporary outages for thirty seconds. Invalid credentials or inaccessible configured models are held until credential/model changes or the health record expires. Admins receive an in-app notification for configuration failures. Course retries reuse the existing job and draft IDs.

## Server settings

- OPENAI_API_KEY, ANTHROPIC_API_KEY, GROQ_API_KEY. Store only on the server.
- OPENAI_MODEL, ANTHROPIC_MODEL. Optional model overrides. Groq uses openai/gpt-oss-20b in the current adapter.
- AI_COURSE_ALLOWED_PROVIDERS. Optional comma-separated allowlist of openai, anthropic and groq. When omitted, all configured providers are eligible. Set this explicitly when some configured providers may not be used for course generation.
- AI_COURSE_PROVIDER_DAILY_LIMIT. Defaults to 60 provider requests per account per UTC day.
- AI_COURSE_PLATFORM_DAILY_LIMIT. Defaults to 300 provider requests platform-wide per UTC day.
- AI_COURSE_DAILY_LIMIT. Existing saved course-credit limit. A value of zero keeps that separate course credit limit uncapped. Requests still have a burst limit and the two daily budgets above.

## Monitoring

The Admin AI Configuration page shows routed requests and outcome counts, status, rate windows, response timing, switches, categorized errors and per-account usage. The report uses a 30-day window. Estimated costs use reported tokens and administrator-provided blended rates at request time. Requests without a supplied rate or reported token count are excluded from cost estimates. This is not a billing ledger or a hard currency limit.

Provider attempts and generation outcomes are separate measurements. Failed provider calls can incur costs even when the API does not provide usage. No provider response body, prompt, API secret or credential fingerprint is returned to the frontend or retained in attempt reports.
