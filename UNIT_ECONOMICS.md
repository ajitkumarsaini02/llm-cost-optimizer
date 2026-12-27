# UNIT_ECONOMICS.md

## Verified Per-Request AI Intake Cost (`POST /api/intake`)
Using the verified `gpt-4o-mini` pricing in `src/data/pricing.ts` (`$0.15 / 1M` input, `$0.60 / 1M` output):
- **System prompt + max user input (`2,000` chars ≈ ~`500–1,000` tokens total input)**:
  - Input cost at `1,000` tokens: `$0.00015`
  - Output cost at `400` tokens: `$0.00024`
  - **Total estimated LLM cost per intake request**: `~$0.00039` (well below the `$0.005` pre-flight reservation in `src/app/api/intake/route.ts`).

## Hard Cost Controls Implemented
1. **Daily Spend Cap**: `DAILY_INTAKE_SPEND_CAP_USD` defaults to `$1.00 / UTC day` (`~2,500` intake requests/day at `$0.00039` each), capping worst-case monthly OpenAI intake spend at `~$30/month` unless raised intentionally.
2. **Per-IP Rate Limit**: `10` requests per `15` minutes (`src/lib/intake-guards.ts`), preventing single-client abuse.
3. **Client-Side Cost Engine**: All workload calculations (`optimizeWorkloadLines`, `rankTopModelsForWorkload`) run deterministically in TypeScript with `$0.00` marginal LLM cost.

## Hosting & Infrastructure Notes
- Static pages (`/`, `/results`) and deterministic math incur negligible compute.
- Dynamic routes (`/api/intake`, `/api/leads`, `/reports/[id]`, `/reports/[id]/opengraph-image`) scale with lead/report volume; Supabase and Resend free tiers cover early-stage validation.
