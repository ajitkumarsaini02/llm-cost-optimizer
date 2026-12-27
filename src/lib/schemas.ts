import { z } from "zod";

export const ProviderSchema = z.enum(["openai", "anthropic", "google"]);
export type Provider = z.infer<typeof ProviderSchema>;

export const ModelTierSchema = z.enum(["flagship", "standard", "mini"]);
export type ModelTier = z.infer<typeof ModelTierSchema>;

export const ModelPricingSchema = z.object({
  id: z.string().min(1),
  provider: ProviderSchema,
  tier: ModelTierSchema,
  displayName: z.string().min(1),
  inputPer1M: z.number().nonnegative(),
  cachedInputPer1M: z.number().nonnegative(),
  outputPer1M: z.number().nonnegative(),
  batchDiscountRate: z.number().min(0).max(1),
  sourceUrl: z.string().url(),
  verifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type ModelPricing = z.infer<typeof ModelPricingSchema>;

export const TokenUsageSchema = z
  .object({
    inputTokens: z.number().nonnegative(),
    cachedInputTokens: z.number().nonnegative().default(0),
    outputTokens: z.number().nonnegative(),
  })
  .refine((u) => u.cachedInputTokens <= u.inputTokens, {
    message: "cachedInputTokens cannot exceed inputTokens",
  });
export type TokenUsage = z.infer<typeof TokenUsageSchema>;

export const OptimizationOptionsSchema = z.object({
  downgradeToModelId: z.string().min(1).optional(),
  routingTargetModelId: z.string().min(1).optional(),
  routedTrafficFraction: z.number().min(0).max(1).default(0),
  cacheHitRate: z.number().min(0).max(1).default(0),
  batchFraction: z.number().min(0).max(1).default(0),
  applyCommitDiscount: z.boolean().default(false),
  commitDiscountRate: z.number().min(0).max(1).default(0.2),
});
export type OptimizationOptions = z.infer<typeof OptimizationOptionsSchema>;

export const WorkloadLineSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Workload name is required"),
  baselineModelId: z.string().min(1),
  usage: TokenUsageSchema,
  options: OptimizationOptionsSchema,
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadListSchema = z.array(WorkloadLineSchema).min(1);
