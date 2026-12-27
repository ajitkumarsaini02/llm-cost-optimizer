# PROMPTS.md

## Plain-English Workload Intake Prompt

The `POST /api/intake` route uses an LLM solely for **structured field extraction** from plain-English workload descriptions. Per `AGENTS.md`, the LLM **never** computes costs, prices, or savings—all math is performed deterministically by `src/lib/cost-engine.ts`.

### Model & Parameters
- **Providers Supported**:
  - **Google Gemini** (`GEMINI_API_KEY`): `gemini-2.0-flash` (`responseMimeType: "application/json"`, `temperature: 0`) — preferred when `GEMINI_API_KEY` is set.
  - **OpenAI** (`OPENAI_API_KEY`): `gpt-4o-mini` (`response_format: { type: "json_object" }`, `temperature: 0`) — used when `GEMINI_API_KEY` is not set.
- **Timeout**: `8000 ms` (`AbortSignal.timeout(8000)`)
- **Authentication**: `process.env.GEMINI_API_KEY` or `process.env.OPENAI_API_KEY` (never hardcoded)

### System Prompt (`buildIntakeSystemPrompt` in `src/lib/intake-prompt.ts`)
```text
You are a structured workload extraction assistant for an LLM cost optimizer.
Extract ONE JSON object describing the user's workload. Do NOT compute prices or costs.
Allowed model IDs (use ONLY these exact IDs):
- "<model-id>" (<displayName>, provider=<provider>, tier=<tier>)
...

Output strictly valid JSON matching this schema:
{
  "name": string (short workload label),
  "baselineModelId": string (one of the allowed model IDs),
  "inputTokens": number (>= 0, total input tokens for the period),
  "cachedInputTokens": number (>= 0, <= inputTokens, default 0),
  "outputTokens": number (>= 0, total output tokens for the period),
  "downgradeToModelId": string | null (optional allowed model ID),
  "routingTargetModelId": string | null (optional allowed model ID),
  "routedTrafficFraction": number (0 to 1, default 0),
  "cacheHitRate": number (0 to 1, default 0),
  "batchFraction": number (0 to 1, default 0),
  "applyCommitDiscount": boolean (default false),
  "inferredFields": string[] (list every field name whose value you inferred or estimated rather than reading verbatim from the user text)
}
```

### Guardrails & Fallback Policy
1. **Input Length Limit**: `10` to `2,000` characters (`IntakeRequestSchema`).
2. **IP Rate Limit**: `10` requests per `15` minutes per client IP (`HTTP 429` with `Retry-After`).
3. **Daily Spend Cap**: Default `$1.00 USD / UTC day` (configurable via `DAILY_INTAKE_SPEND_CAP_USD`), tracked using verified `gpt-4o-mini` token rates.
4. **Strict Zod Validation**: Every LLM response is parsed with `IntakeExtractionSchema`. Any malformed JSON, unknown model ID, or invalid token count (`cachedInputTokens > inputTokens`) is rejected (`HTTP 422`).
5. **Inferred Field Transparency**: Any field listed in `inferredFields` is badged `Inferred` in the UI so users can review estimates before calculating.
6. **Manual Form Fallback**: On missing API key (`503`), rate limit (`429`), spend cap (`429`), timeout (`504`), or validation error (`422`), the API returns `fallbackToManual: true` and the UI guides the user straight to the manual workload form.
