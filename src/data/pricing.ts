import { ModelPricingSchema, type ModelPricing, type Provider } from "@/lib/schemas";

const RAW_MODEL_PRICING: ModelPricing[] = [
  // OpenAI — https://openai.com/api/pricing/ (checked 2026-12-27)
  {
    id: "gpt-4.1-2025-04-14",
    provider: "openai",
    tier: "flagship",
    displayName: "GPT-4.1",
    inputPer1M: 2.0,
    cachedInputPer1M: 0.5,
    outputPer1M: 8.0,
    batchDiscountRate: 0.5,
    sourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: "2026-12-27",
  },
  {
    id: "gpt-4o-2024-08-06",
    provider: "openai",
    tier: "flagship",
    displayName: "GPT-4o",
    inputPer1M: 2.5,
    cachedInputPer1M: 1.25,
    outputPer1M: 10.0,
    batchDiscountRate: 0.5,
    sourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: "2026-12-27",
  },
  {
    id: "gpt-4.1-mini-2025-04-14",
    provider: "openai",
    tier: "standard",
    displayName: "GPT-4.1 mini",
    inputPer1M: 0.4,
    cachedInputPer1M: 0.1,
    outputPer1M: 1.6,
    batchDiscountRate: 0.5,
    sourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: "2026-12-27",
  },
  {
    id: "gpt-4.1-nano-2025-04-14",
    provider: "openai",
    tier: "mini",
    displayName: "GPT-4.1 nano",
    inputPer1M: 0.1,
    cachedInputPer1M: 0.025,
    outputPer1M: 0.4,
    batchDiscountRate: 0.5,
    sourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: "2026-12-27",
  },
  {
    id: "gpt-4o-mini",
    provider: "openai",
    tier: "mini",
    displayName: "GPT-4o mini",
    inputPer1M: 0.15,
    cachedInputPer1M: 0.075,
    outputPer1M: 0.6,
    batchDiscountRate: 0.5,
    sourceUrl: "https://openai.com/api/pricing/",
    verifiedAt: "2026-12-27",
  },

  // Anthropic — https://www.anthropic.com/pricing (checked 2026-12-27)
  {
    id: "claude-opus-5-6",
    provider: "anthropic",
    tier: "flagship",
    displayName: "Claude Opus 5.6",
    inputPer1M: 4.0,
    cachedInputPer1M: 0.2,
    outputPer1M: 20.0,
    batchDiscountRate: 0.5,
    sourceUrl: "https://www.anthropic.com/pricing",
    verifiedAt: "2026-12-27",
  },
  {
    id: "claude-sonnet-5-6",
    provider: "anthropic",
    tier: "standard",
    displayName: "Claude Sonnet 5.6",
    inputPer1M: 2.0,
    cachedInputPer1M: 0.1,
    outputPer1M: 10.0,
    batchDiscountRate: 0.5,
    sourceUrl: "https://www.anthropic.com/pricing",
    verifiedAt: "2026-12-27",
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    tier: "mini",
    displayName: "Claude Haiku 5.5 (<=100K)",
    inputPer1M: 0.1,
    cachedInputPer1M: 0.01,
    outputPer1M: 0.5,
    batchDiscountRate: 0.5,
    sourceUrl: "https://www.anthropic.com/pricing",
    verifiedAt: "2026-12-27",
  },

  // Google Gemini — https://ai.google.dev/gemini-api/docs/pricing (checked 2026-12-27)
  {
    id: "gemini-2.5-pro",
    provider: "google",
    tier: "flagship",
    displayName: "Gemini 2.5 Pro (<=200K)",
    inputPer1M: 1.25,
    cachedInputPer1M: 0.125,
    outputPer1M: 10.0,
    batchDiscountRate: 0.5,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    verifiedAt: "2026-12-27",
  },
  {
    id: "gemini-2.5-flash",
    provider: "google",
    tier: "standard",
    displayName: "Gemini 2.5 Flash",
    inputPer1M: 0.3,
    cachedInputPer1M: 0.03,
    outputPer1M: 2.5,
    batchDiscountRate: 0.5,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    verifiedAt: "2026-12-27",
  },
  {
    id: "gemini-2.0-flash",
    provider: "google",
    tier: "mini",
    displayName: "Gemini 2.0 Flash",
    inputPer1M: 0.1,
    cachedInputPer1M: 0.01,
    outputPer1M: 0.4,
    batchDiscountRate: 0.5,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    verifiedAt: "2026-12-27",
  },

  // Mistral — https://docs.mistral.ai/platform/pricing/ (checked 2026-12-27)
  {
    id: "mistral-large-4",
    provider: "mistral",
    tier: "flagship",
    displayName: "Mistral Large 4",
    inputPer1M: 0.7,
    cachedInputPer1M: 0.07,
    outputPer1M: 2.1,
    batchDiscountRate: 0.5,
    sourceUrl: "https://docs.mistral.ai/platform/pricing/",
    verifiedAt: "2026-12-27",
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    tier: "standard",
    displayName: "Mistral Small 4",
    inputPer1M: 0.15,
    cachedInputPer1M: 0.15,
    outputPer1M: 0.6,
    batchDiscountRate: 0.5,
    sourceUrl: "https://docs.mistral.ai/platform/pricing/",
    verifiedAt: "2026-12-27",
  },
  {
    id: "ministral-3-3b",
    provider: "mistral",
    tier: "mini",
    displayName: "Ministral 3 3B",
    inputPer1M: 0.1,
    cachedInputPer1M: 0.1,
    outputPer1M: 0.1,
    batchDiscountRate: 0.5,
    sourceUrl: "https://docs.mistral.ai/platform/pricing/",
    verifiedAt: "2026-12-27",
  },

  // DeepSeek — https://api-docs.deepseek.com/ (Peak rates, checked 2026-12-27)
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    tier: "flagship",
    displayName: "DeepSeek V4 Pro (Peak)",
    inputPer1M: 1.32,
    cachedInputPer1M: 0.044,
    outputPer1M: 3.96,
    batchDiscountRate: 0,
    sourceUrl: "https://api-docs.deepseek.com/",
    verifiedAt: "2026-12-27",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    tier: "standard",
    displayName: "DeepSeek Flash (Peak)",
    inputPer1M: 0.3,
    cachedInputPer1M: 0.006,
    outputPer1M: 1.2,
    batchDiscountRate: 0,
    sourceUrl: "https://api-docs.deepseek.com/",
    verifiedAt: "2026-12-27",
  },

  // Together AI (Hosted Open-Weight Llama) — https://www.together.ai/pricing (checked 2026-12-27)
  {
    id: "llama-3.3-70b-instruct",
    provider: "together",
    tier: "flagship",
    displayName: "Llama 3.3 70B (Together)",
    inputPer1M: 1.04,
    cachedInputPer1M: 1.04,
    outputPer1M: 1.04,
    batchDiscountRate: 0.5,
    sourceUrl: "https://www.together.ai/pricing",
    verifiedAt: "2026-12-27",
  },
  {
    id: "llama-4-maverick-17b",
    provider: "together",
    tier: "standard",
    displayName: "Llama 4 Maverick 17B (Together)",
    inputPer1M: 0.27,
    cachedInputPer1M: 0.27,
    outputPer1M: 0.85,
    batchDiscountRate: 0.5,
    sourceUrl: "https://www.together.ai/pricing",
    verifiedAt: "2026-12-27",
  },
  {
    id: "llama-4-scout-17b",
    provider: "together",
    tier: "mini",
    displayName: "Llama 4 Scout 17B (Together)",
    inputPer1M: 0.18,
    cachedInputPer1M: 0.18,
    outputPer1M: 0.59,
    batchDiscountRate: 0.5,
    sourceUrl: "https://www.together.ai/pricing",
    verifiedAt: "2026-12-27",
  },
];

export const MODEL_PRICING_CATALOG: readonly ModelPricing[] = RAW_MODEL_PRICING.map((entry) =>
  ModelPricingSchema.parse(entry),
);

export const MODEL_PRICING_BY_ID: ReadonlyMap<string, ModelPricing> = new Map(
  MODEL_PRICING_CATALOG.map((model) => [model.id, model]),
);

export function getModelPricing(modelId: string): ModelPricing {
  const model = MODEL_PRICING_BY_ID.get(modelId);
  if (!model) {
    throw new Error(`Unknown model ID: ${modelId}`);
  }
  return model;
}

export function getModelsByProvider(provider: Provider): ModelPricing[] {
  return MODEL_PRICING_CATALOG.filter((model) => model.provider === provider);
}
