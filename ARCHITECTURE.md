# ARCHITECTURE.md

## System Overview
The application separates **deterministic financial math** from **optional AI-assisted intake** and **lead/report persistence**.

```text
[Browser: / (WorkloadForm)]
   ├── localStorage persistence (WorkloadListSchema)
   ├── Optional: POST /api/intake ──► [IP Rate Limit + Spend Cap + Zod] ──► OpenAI gpt-4o-mini (JSON)
   └── Navigate to /results
         ├── Client deterministic calc (optimizeWorkloadLines, rankTopModelsForWorkload)
         └── Optional: POST /api/leads ──► [Supabase REST] + [Resend Email]
                                               └── Public URL: /reports/[id] + opengraph-image.tsx
```

## Core Modules
1. **Validation & Schemas (`src/lib/schemas.ts`, `src/lib/intake-schemas.ts`, `src/lib/lead-schemas.ts`)**
   - All external inputs (user form, `localStorage`, LLM JSON, lead submissions) are parsed with Zod before use.
2. **Verified Pricing Catalog (`src/data/pricing.ts`)**
   - Static, Zod-validated `MODEL_PRICING_CATALOG` covering OpenAI, Anthropic, and Google Gemini.
3. **Deterministic Cost Engine (`src/lib/cost-engine.ts`)**
   - Pure functions: `calculateModelCostUsd`, `applyDowngrade`, `applyRouting`, `applyCaching`, `applyBatch`, `applyCommitDiscount`, `optimizeWorkload`, `optimizeWorkloadLines`, `rankTopModelsForWorkload`.
   - Sequential waterfall (`downgrade -> routing -> caching -> batch -> commit`) ensures each lever acts only on post-previous-step spend, preventing double-counting.
4. **AI Intake Guardrails (`src/lib/intake-guards.ts`, `src/lib/intake-prompt.ts`, `src/app/api/intake/route.ts`)**
   - Enforces `10–2,000` char input bounds, per-IP rate limiting (`10 req / 15 min`), UTC daily spend cap (`$1.00/day` default), `8,000 ms` request timeout, and `fallbackToManual: true` on any failure.
5. **Lead Storage, Email & Public Reports (`src/lib/supabase.ts`, `src/lib/resend.ts`, `src/lib/report-store.ts`)**
   - `POST /api/leads` stores `{ id, email, company_name, report_payload }` in Supabase (`supabase/migrations/001_leads.sql`).
   - `getPublicReport(id)` fetches only `report_payload` (no `email` or `company_name`) for `/reports/[id]` and `/reports/[id]/opengraph-image`.
