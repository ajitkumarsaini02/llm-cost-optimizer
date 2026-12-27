# PRICING_SOURCES.md

All model prices in `src/data/pricing.ts` are sourced strictly from official provider pricing pages. No prices or benchmarks are invented.

**Last Verified Date:** `2026-12-24`

> **Scope Note:** `docs/` did not contain an assignment PDF (only `LCAT_Certificate_Ajit_Kumar_Saini.pdf`), so this dataset covers the three primary commercial LLM API providers (**OpenAI**, **Anthropic**, and **Google Gemini**). Additional providers can be added once specified.

---

## 1. OpenAI
- **Official Pricing URL:** https://openai.com/api/pricing/
- **Check Date:** `2026-12-24`
- **Batch API Discount:** `50%` off standard input and output rates (24-hour async turnaround).

| Model ID | Standard Input ($/1M) | Cached Input ($/1M) | Output ($/1M) | Batch Discount |
| :--- | ---: | ---: | ---: | ---: |
| `gpt-4.1-2025-04-14` | $2.00 | $0.50 | $8.00 | 50% |
| `gpt-4.1-mini-2025-04-14` | $0.40 | $0.10 | $1.60 | 50% |
| `gpt-4.1-nano-2025-04-14` | $0.10 | $0.025 | $0.40 | 50% |
| `gpt-4o-2024-08-06` | $2.50 | $1.25 | $10.00 | 50% |
| `gpt-4o-mini` | $0.15 | $0.075 | $0.60 | 50% |

---

## 2. Anthropic (Claude)
- **Official Pricing URL:** https://www.anthropic.com/pricing (and https://platform.claude.com/docs/en/about-claude/pricing)
- **Check Date:** `2026-12-24`
- **Batch API Discount:** `50%` off standard input, output, cache write, and cache read rates.

| Model ID | Standard Input ($/1M) | Cache Read ($/1M) | Output ($/1M) | Batch Discount |
| :--- | ---: | ---: | ---: | ---: |
| `claude-opus-5-6` | $4.00 | $0.20 | $20.00 | 50% |
| `claude-sonnet-5-6` | $2.00 | $0.10 | $10.00 | 50% |
| `claude-haiku-5-5` (<=100K) | $0.10 | $0.01 | $0.50 | 50% |

---

## 3. Google (Gemini API)
- **Official Pricing URL:** https://ai.google.dev/gemini-api/docs/pricing (and https://ai.google.dev/pricing)
- **Check Date:** `2026-12-24`
- **Batch API Discount:** `50%` off standard input and output rates (24-hour async turnaround).

| Model ID | Standard Input ($/1M) | Cached Input ($/1M) | Output ($/1M) | Batch Discount |
| :--- | ---: | ---: | ---: | ---: |
| `gemini-2.5-pro` (<=200K) | $1.25 | $0.125 | $10.00 | 50% |
| `gemini-2.5-flash` | $0.30 | $0.03 | $2.50 | 50% |
| `gemini-2.0-flash` | $0.10 | $0.01 | $0.40 | 50% |

---

## Flagged / Unverified Items
1. **Required Providers List:** Because `docs/` did not contain the assignment PDF, the exact list of required providers from the assignment could not be verified.
2. **`gpt-4.1-nano` Cached Input:** OpenAI's pricing breakdown lists `$0.025 / 1M` (25% of `$0.10`), while one secondary Azure/Microsoft listing rounded it to `$0.03 / 1M`. We use `$0.025 / 1M` per OpenAI's tier math and flag this for review.
3. **Long-Context Tier Overages:** `claude-haiku-5-5` (>100K tokens: `$0.50` input / `$2.50` output) and `gemini-2.5-pro` (>200K tokens) have higher long-context rates; the exact `gemini-2.5-pro` >200K rate was not verified in this pass and is flagged. Base pricing entries model the standard context tier (`<=100K` / `<=200K`).
4. **Cache Write & Storage Fees:** Anthropic cache write premiums (1.25x for 5m TTL, 2.0x for 1h TTL) and Gemini context-cache hourly storage fees are noted, while the deterministic cache-hit model evaluates steady-state cache read savings.
5. **20% Commit Discount:** Modeled as a configurable/contractual `20%` enterprise or committed-use discount parameter in the cost engine rather than a public list price.
