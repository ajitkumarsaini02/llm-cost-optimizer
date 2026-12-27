# BUILD_LOG.md

Chronological engineering log of how **LLM Cost Optimizer** was built, verified, and debugged.

## Phase 1: Guardrails & Repository Setup
- **Action**: Created `AGENTS.md` (enforcing Next.js App Router, TypeScript strict mode, Tailwind, Zod, Vitest, 100% deterministic cost math, no invented prices, no secrets in code) and `.gitignore` (`docs/*.pdf`, `node_modules/`, `.next/`, `.env*`).
- **Note**: Inspected `docs/` and found `LCAT_Certificate_Ajit_Kumar_Saini.pdf` instead of an assignment brief; proceeded with the three primary commercial LLM API providers (OpenAI, Anthropic, Google Gemini) and flagged the gap in `PRICING_SOURCES.md`.

## Phase 2: Verified Pricing Data & Deterministic Cost Engine
- **Sources Verified (`2026-12-24`)**: Collected official per-1M-token rates (standard input, cached input, output, 50% batch discount) from OpenAI, Anthropic, and Google Gemini pricing pages into `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
- **Implementation**:
  - `src/lib/schemas.ts`: Added `ProviderSchema`, `ModelTierSchema`, `ModelPricingSchema`, `TokenUsageSchema` (`cachedInputTokens <= inputTokens`), and `OptimizationOptionsSchema`.
  - `src/data/pricing.ts`: Added 11 Zod-validated models in `MODEL_PRICING_CATALOG`.
  - `src/lib/cost-engine.ts`: Implemented pure waterfall functions (`downgrade -> routing -> caching -> batch -> commit`) so `sum(breakdown.savingsUsd) === totalSavingsUsd === baselineCostUsd - finalCostUsd`.
- **Issue & Fix**: `tsc --noEmit` initially failed on `vitest.config.ts` (`Cannot find module 'node:path'` / `__dirname`). Installed `@types/node` and derived `__dirname` via `fileURLToPath(import.meta.url)`.
- **Verification**: `npm run typecheck` and `npm test` passed (`6/6` tests in `tests/cost-engine.test.ts`).

## Phase 3: Multi-Line Workload Form, Results Page & CI
- **Implementation**:
  - Installed Next.js 15, React 19, Tailwind CSS v4 (`@tailwindcss/postcss`), and ESLint 9 (`eslint-config-next`).
  - Added `WorkloadLineSchema`, `localStorage` persistence (`src/lib/workload-storage.ts`), mobile-first accessible `<WorkloadForm />` (`src/components/WorkloadForm.tsx`), `<LeverChart />` (`src/components/LeverChart.tsx`), and `/results` (`src/app/results/page.tsx`) with per-line breakdown and `rankTopModelsForWorkload(lines, 3)`.
  - Added `.github/workflows/ci.yml` for lint, typecheck, and Vitest.
- **Issue & Fix**: `eslint .` hung scanning workspace directories before applying ignores. Scoped `package.json` `"lint"` script to `"eslint src tests"`, which completed immediately with exit code 0.
- **Verification**: `npm run lint`, `npm run typecheck`, `npm test` (`7/7` tests), and `npm run build` all passed.

## Phase 4: Plain-English Intake (`POST /api/intake`)
- **Implementation**:
  - Added `IntakeRequestSchema` (`10–2,000` chars) and `IntakeExtractionSchema` (`inferredFields` array) in `src/lib/intake-schemas.ts`.
  - Added per-IP rate limiter (`10 req / 15 min`) and UTC daily spend cap (`$1.00/day` default) in `src/lib/intake-guards.ts`.
  - Created `POST /api/intake` (`src/app/api/intake/route.ts`) with `8s` `AbortSignal.timeout`, Zod validation, and `fallbackToManual: true` on missing key, rate limit, spend cap, invalid JSON, or timeout.
  - Wired plain-English intake + `Inferred` field badges into `WorkloadForm.tsx` and documented the prompt in `PROMPTS.md`.
- **Verification**: Added 5 tests in `tests/intake.test.ts`; `npm run lint`, `npm run typecheck`, `npm test` (`12/12`), and `npm run build` passed.

## Phase 5: Supabase Lead Storage, Resend Email & Public OG Reports
- **Implementation**:
  - Added `supabase/migrations/001_leads.sql`, `src/lib/supabase.ts`, `src/lib/resend.ts`, `src/lib/report-store.ts`, and `POST /api/leads`.
  - Added `<LeadReportForm />` to `/results`, public `/reports/[id]` (`src/app/reports/[id]/page.tsx`) with `generateMetadata` (`openGraph` + `twitter: summary_large_image`), and dynamic PNG generation (`src/app/reports/[id]/opengraph-image.tsx`).
  - Stripped `email` and `companyName` from `PublicReportPayload` so public URLs and OG tags never leak PII.
- **Issue & Fix**: TypeScript narrowed a `let capturedResendBody = null` variable to `never` inside a `fetch` mock closure in `tests/leads-and-reports.test.ts`. Replaced with typed array capture (`resendBodies.push(...)`).
- **Verification**: `npm run lint`, `npm run typecheck`, `npm test` (`14/14` across 3 files), and `npm run build` all exited with code 0.
