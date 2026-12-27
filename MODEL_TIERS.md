# MODEL_TIERS.md

Models are grouped into three quality tiers (`flagship`, `standard`, `mini`) and mapped to **per-task-type suitability** (`chat`, `classification/extraction`, `summarisation`, `code generation`, `RAG/Q&A`, `agentic/multi-step`).

## Quality Tiers & Official Sources

| Model ID | Provider | Tier | Official Source |
| :--- | :--- | :--- | :--- |
| `gpt-4.1-2025-04-14` | OpenAI | `flagship` | [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `gpt-4o-2024-08-06` | OpenAI | `flagship` | [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `claude-opus-5-6` | Anthropic | `flagship` | [Anthropic Pricing](https://www.anthropic.com/pricing) |
| `gemini-2.5-pro` | Google | `flagship` | [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| `mistral-large-4` | Mistral | `flagship` | [Mistral Pricing](https://docs.mistral.ai/platform/pricing/) |
| `deepseek-v4-pro` | DeepSeek | `flagship` | [DeepSeek API Docs](https://api-docs.deepseek.com/) |
| `llama-3.3-70b-instruct` | Together | `flagship` | [Together AI Pricing](https://www.together.ai/pricing) |
| `gpt-4.1-mini-2025-04-14` | OpenAI | `standard` | [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `claude-sonnet-5-6` | Anthropic | `standard` | [Anthropic Pricing](https://www.anthropic.com/pricing) |
| `gemini-2.5-flash` | Google | `standard` | [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| `mistral-small-4` | Mistral | `standard` | [Mistral Pricing](https://docs.mistral.ai/platform/pricing/) |
| `deepseek-flash` | DeepSeek | `standard` | [DeepSeek API Docs](https://api-docs.deepseek.com/) |
| `llama-4-maverick-17b` | Together | `standard` | [Together AI Pricing](https://www.together.ai/pricing) |
| `gpt-4.1-nano-2025-04-14` | OpenAI | `mini` | [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `gpt-4o-mini` | OpenAI | `mini` | [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `claude-haiku-5-5` | Anthropic | `mini` | [Anthropic Pricing](https://www.anthropic.com/pricing) |
| `gemini-2.0-flash` | Google | `mini` | [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| `ministral-3-3b` | Mistral | `mini` | [Mistral Pricing](https://docs.mistral.ai/platform/pricing/) |
| `llama-4-scout-17b` | Together | `mini` | [Together AI Pricing](https://www.together.ai/pricing) |

## Task-Type Tier Rules (Used by Cost Engine)

The engine maps `(taskType, qualityRequirement)` to the **minimum acceptable model tier**:
- **`must stay frontier`**: Always requires `flagship`.
- **`good enough is fine`**:
  - `classification/extraction`, `summarisation`: `mini` models are sufficient (structured extraction and summarization do not require frontier reasoning).
  - `chat`, `RAG/Q&A`: `standard` models are sufficient for high-accuracy grounded responses.
  - `code generation`, `agentic/multi-step`: requires `flagship` or `standard` (`standard` minimum) to avoid multi-step tool-use regressions.
- **`cheapest that works`**:
  - `classification/extraction`, `summarisation`, `chat`, `RAG/Q&A`: `mini` is eligible.
  - `code generation`, `agentic/multi-step`: `standard` minimum (judgment call: `mini` 3B/nano models fail too often on multi-file code and multi-step tool calls).

## Judgment Notes
- `llama-3.3-70b-instruct` is placed in `flagship` within Together AI's open-weight Llama lineup because it is the largest general-purpose dense Llama model with verified public serverless pricing.
- `code generation` and `agentic/multi-step` never auto-downgrade below `standard` even under `cheapest that works`, prioritizing task reliability over raw token savings.
