# LLM Cost Optimizer

A deterministic, multi-line LLM token cost calculator and optimization planner built with **Next.js (App Router)**, **TypeScript (strict mode)**, **Tailwind CSS**, **Zod**, and **Vitest**.

## Key Features
- **Deterministic Cost Engine (`src/lib/cost-engine.ts`)**: Sequential waterfall across 5 levers (**downgrade**, **routing**, **caching**, **batch**, **20% commit**) with zero double-counting and zero LLM involvement in math.
- **Verified Model Pricing (`src/data/pricing.ts`)**: Official per-1M-token rates for OpenAI, Anthropic, and Google Gemini documented in [PRICING_SOURCES.md](./PRICING_SOURCES.md) and [MODEL_TIERS.md](./MODEL_TIERS.md).
- **Multi-Line Workload Form (`/` & `src/components/WorkloadForm.tsx`)**: Mobile-first, accessible form persisted in `localStorage`.
- **Plain-English Intake (`POST /api/intake`)**: Optional LLM-assisted field extraction validated with Zod, `Inferred` field badges, input length limit (`10–2,000` chars), per-IP rate limit (`10 req / 15 min`), daily spend cap (`$1.00/day` default), `8s` timeout, and automatic fallback to the manual form.
- **Results Dashboard (`/results`)**: Baseline vs. optimized spend, total savings ($ and %), per-line waterfall breakdown, top 3 lowest-cost models, and an accessible lever savings chart.
- **Shareable Public Reports (`/reports/[id]`)**: Lead capture via Supabase (`POST /api/leads`) + Resend email with a privacy-safe public report URL (no email or company name exposed) and dynamic Open Graph / Twitter card images.

## Local Setup

```bash
npm install
npm run dev
```

### Environment Variables (`.env.local`, never committed)
- `OPENAI_API_KEY`: Optional, enables `POST /api/intake` plain-English extraction.
- `DAILY_INTAKE_SPEND_CAP_USD`: Optional daily UTC spend cap for AI intake (default `1.0`).
- `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`: Optional, enables persistent lead & report storage.
- `RESEND_API_KEY` & `RESEND_FROM_EMAIL`: Optional, enables transactional report emails.
- `NEXT_PUBLIC_APP_URL`: Public origin used when generating shareable report links.

## Quality Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Required Documentation Index
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [BUILD_LOG.md](./BUILD_LOG.md)
- [DEVLOG.md](./DEVLOG.md)
- [TESTS.md](./TESTS.md)
- [RETRO.md](./RETRO.md)
- [PRICING_SOURCES.md](./PRICING_SOURCES.md)
- [MODEL_TIERS.md](./MODEL_TIERS.md)
- [PROMPTS.md](./PROMPTS.md)
- [GTM.md](./GTM.md)
- [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md)
- [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md)
- [LANDING_COPY.md](./LANDING_COPY.md)
- [METRICS.md](./METRICS.md)
