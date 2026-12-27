# PRICING_SOURCES.md

Every price in `src/data/pricing.ts` traces directly to an official provider pricing page. No prices are invented.

**Last Checked:** `2026-12-27`

## OpenAI
- `gpt-4.1-2025-04-14`: input $2.00 / output $8.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-27
- `gpt-4o-2024-08-06`: input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-27
- `gpt-4.1-mini-2025-04-14`: input $0.40 / output $1.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-27
- `gpt-4.1-nano-2025-04-14`: input $0.10 / output $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-27
- `gpt-4o-mini`: input $0.15 / output $0.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-27
- Prompt caching: `gpt-4.1` cached input $0.50, `gpt-4.1-mini` $0.10, `gpt-4.1-nano` $0.025 (flagged: one secondary Azure listing rounded to $0.03), `gpt-4o` $1.25, `gpt-4o-mini` $0.075 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-27
- Batch API: 50% off standard input and output rates — https://openai.com/api/pricing/ — checked 2026-12-27

## Anthropic
- `claude-opus-5-6`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-27
- `claude-sonnet-5-6`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-27
- `claude-haiku-5-5` (<=100K): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-27
- Prompt caching: `claude-opus-5-6` write $5.00 (5m) / read $0.20; `claude-sonnet-5-6` write $2.50 (5m) / read $0.10; `claude-haiku-5-5` write $0.125 (5m) / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-27
- Batch API: 50% off input, output, cache writes, and cache reads — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-27

## Google (Gemini)
- `gemini-2.5-pro` (<=200K): input $1.25 / output $10.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-27
- `gemini-2.5-flash`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-27
- `gemini-2.0-flash`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-27
- Prompt caching: `gemini-2.5-pro` read $0.125, `gemini-2.5-flash` read $0.03, `gemini-2.0-flash` read $0.01 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-27
- Batch API: 50% off standard input and output rates — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-27

## Mistral
- `mistral-large-4`: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-27
- `mistral-small-4`: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-27
- `ministral-3-3b`: input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-27
- Prompt caching: `mistral-large-4` cached input $0.07 per 1M tokens (90% off); caching not verified for `mistral-small-4` or `ministral-3-3b` (modeled at 1.0x input) — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-27
- Batch API: 50% off standard rates — https://docs.mistral.ai/platform/pricing/ — checked 2026-12-27

## DeepSeek
- `deepseek-v4-pro` (Peak): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/ — checked 2026-12-27
- `deepseek-flash` (Peak): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/ — checked 2026-12-27
- Prompt caching: `deepseek-v4-pro` cache hit $0.044 (Peak), `deepseek-flash` cache hit $0.006 (Peak) per 1M tokens — https://api-docs.deepseek.com/ — checked 2026-12-27
- Off-peak & Batch: Off-peak hours (outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri) are 50% off Peak; no separate 24h Batch API discount is verified, so `batchDiscountRate` is conservatively set to `0` — https://api-docs.deepseek.com/ — checked 2026-12-27

## Together AI (Hosted Open-Weight Llama)
- `llama-3.3-70b-instruct`: input $1.04 / output $1.04 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-27
- `llama-4-maverick-17b`: input $0.27 / output $0.85 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-27
- `llama-4-scout-17b`: input $0.18 / output $0.59 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-27
- Prompt caching & Batch: No public prefix-cache discount verified on Together serverless (modeled at 1.0x input); asynchronous batch workloads qualify for up to 50% off — https://www.together.ai/pricing — checked 2026-12-27

## Flagged / Unverified Items
1. **Groq Llama Self-Serve**: Groq moved Llama 3.3 70B and Llama 3.1 8B to Enterprise/Contact Sales without public self-serve prices, so Together AI was selected for verified public Llama pricing.
2. **DeepSeek 3rd Tier**: DeepSeek's current API lists two active model tiers (`deepseek-v4-pro` and `deepseek-flash`) rather than three; both are included and flagged.
3. **Long-Context Overages & Cache Writes**: Standard context windows (`<=100K` Haiku, `<=200K` Gemini 2.5 Pro) are modeled; cache write TTL premiums and storage fees are excluded from steady-state cache-read math.
4. **Meterline 20% Commit Discount**: Modeled as a flat `20%` off list price per assignment specification.
