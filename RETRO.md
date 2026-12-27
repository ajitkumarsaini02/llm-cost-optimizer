# RETRO.md

## What Went Well
- Keeping cost math strictly inside pure TypeScript functions (`src/lib/cost-engine.ts`) made every optimization lever easy to reason about and test in isolation.
- Modeling `PublicReportPayload` without PII from the start ensured `/reports/[id]` and its Open Graph image are safe to share publicly.
- Automated checks (`lint`, `typecheck`, `vitest`, `next build`) caught issues early (e.g., `@types/node` in `vitest.config.ts`, `eslint` scope, and TypeScript closure narrowing in tests).

## What Could Be Improved
- **In-Memory Rate/Spend Guards**: `src/lib/intake-guards.ts` uses in-memory maps, which reset across serverless cold starts. Production multi-instance deployments should back this with Redis/Upstash or Supabase RPC counters.
- **Assignment Brief Gap**: `docs/` did not include the assignment PDF at project start, so provider coverage was scoped to OpenAI, Anthropic, and Google Gemini.
- **Long-Context & Cache-Write Nuances**: Standard context tiers are modeled (`<=100K` Haiku, `<=200K` Gemini 2.5 Pro); long-context overage brackets and cache-write TTL premiums can be added as explicit usage fields next.
