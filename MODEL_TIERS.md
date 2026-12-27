# MODEL_TIERS.md

Each model is placed into one of three deterministic capability/cost tiers (`flagship`, `standard`, `mini`) based on its official provider positioning and pricing page tiering.

| Model ID | Provider | Tier | Rationale & Official Source |
| :--- | :--- | :--- | :--- |
| `gpt-4.1-2025-04-14` | OpenAI | `flagship` | Flagship non-reasoning GPT-4.1 model ($2.00/$8.00 per 1M). [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `gpt-4o-2024-08-06` | OpenAI | `flagship` | Multimodal flagship GPT-4o model ($2.50/$10.00 per 1M). [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `gpt-4.1-mini-2025-04-14` | OpenAI | `standard` | Balanced cost/performance mini tier ($0.40/$1.60 per 1M). [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `gpt-4.1-nano-2025-04-14` | OpenAI | `mini` | Ultra-low-cost, high-throughput nano tier ($0.10/$0.40 per 1M). [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `gpt-4o-mini` | OpenAI | `mini` | Lightweight, low-cost GPT-4o variant ($0.15/$0.60 per 1M). [OpenAI API Pricing](https://openai.com/api/pricing/) |
| `claude-opus-5-6` | Anthropic | `flagship` | Highest-capability Claude Opus tier ($4.00/$20.00 per 1M). [Anthropic Pricing](https://www.anthropic.com/pricing) |
| `claude-sonnet-5-6` | Anthropic | `standard` | Balanced intelligence and speed Claude Sonnet tier ($2.00/$10.00 per 1M). [Anthropic Pricing](https://www.anthropic.com/pricing) |
| `claude-haiku-5-5` | Anthropic | `mini` | Fastest, lowest-cost Claude Haiku tier ($0.10/$0.50 per 1M <=100K). [Anthropic Pricing](https://www.anthropic.com/pricing) |
| `gemini-2.5-pro` | Google | `flagship` | Flagship Gemini reasoning/coding Pro tier ($1.25/$10.00 per 1M <=200K). [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| `gemini-2.5-flash` | Google | `standard` | Balanced price-performance Flash tier ($0.30/$2.50 per 1M). [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| `gemini-2.0-flash` | Google | `mini` | High-efficiency, lowest-cost Flash tier ($0.10/$0.40 per 1M). [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
