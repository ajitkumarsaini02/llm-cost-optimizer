# TESTS.md

## Test Runner & Commands
- **Framework**: Vitest (`vitest run`)
- **Type-check**: `npm run typecheck` (`tsc --noEmit`)
- **Lint**: `npm run lint` (`eslint src tests`)
- **Build**: `npm run build` (`next build`)

## Test Suites (`14/14` Passing)

### 1. `tests/cost-engine.test.ts` (7 tests)
1. Computes exact baseline cost for `gpt-4.1-2025-04-14` and rejects `cachedInputTokens > inputTokens`.
2. Applies model downgrade deterministically (`claude-opus-5-6` -> `claude-sonnet-5-6`).
3. Routes a fraction of traffic (`applyRouting`) without duplicating total traffic weight (`sum === 1.0`).
4. Applies caching (`applyCaching`) only to uncached input tokens without re-discounting already-cached tokens.
5. Applies Batch API (50% off) and 20% commit discount sequentially on remaining spend.
6. Proves zero double-counting when all 5 levers run together (`sum(breakdown.savingsUsd) === totalSavingsUsd === baselineCostUsd - finalCostUsd`).
7. Aggregates multi-line workload savings (`optimizeWorkloadLines`) and ranks top 3 lowest-cost models (`rankTopModelsForWorkload`).

### 2. `tests/intake.test.ts` (5 tests)
1. Validates valid LLM JSON output and preserves `inferredFields`.
2. Rejects malformed JSON, unknown model IDs, and `cachedInputTokens > inputTokens`.
3. Enforces input length bounds (`10–2,000` chars).
4. Enforces per-IP rate limit (`10 req / 15 min`) and daily spend cap (`$1.00/day`).
5. Verifies `fallbackToManual: true` on missing API key (`503`) and upstream timeout (`504`).

### 3. `tests/leads-and-reports.test.ts` (2 tests)
1. Mocks Supabase + Resend `fetch` calls to verify lead persistence, Resend email link inclusion, `twitter: { card: "summary_large_image" }`, and zero PII (`email`, `companyName`) in `PublicReportPayload` and `generateMetadata`.
2. Rejects invalid email or empty company name (`400`).
