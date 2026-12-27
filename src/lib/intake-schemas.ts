import { z } from "zod";
import { MODEL_PRICING_CATALOG } from "@/data/pricing";
import { QualityRequirementSchema, TaskTypeSchema } from "@/lib/schemas";

export const INTAKE_MAX_CHARS = 2000;
export const INTAKE_MIN_CHARS = 10;

const VALID_MODEL_IDS = MODEL_PRICING_CATALOG.map((m) => m.id) as [string, ...string[]];

export const IntakeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(INTAKE_MIN_CHARS, `Please enter at least ${INTAKE_MIN_CHARS} characters.`)
    .max(INTAKE_MAX_CHARS, `Input cannot exceed ${INTAKE_MAX_CHARS} characters.`),
});

export const InferredFieldKeySchema = z.enum([
  "name",
  "baselineModelId",
  "requestsPerMonth",
  "avgInputTokensPerRequest",
  "avgOutputTokensPerRequest",
  "taskType",
  "qualityRequirement",
  "inputTokens",
  "cachedInputTokens",
  "outputTokens",
  "downgradeToModelId",
  "routingTargetModelId",
  "routedTrafficFraction",
  "cacheHitRate",
  "batchFraction",
  "applyCommitDiscount",
]);
export type InferredFieldKey = z.infer<typeof InferredFieldKeySchema>;

export const IntakeExtractionSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    baselineModelId: z.enum(VALID_MODEL_IDS),
    requestsPerMonth: z.number().nonnegative().default(1000),
    avgInputTokensPerRequest: z.number().nonnegative().default(1000),
    avgOutputTokensPerRequest: z.number().nonnegative().default(250),
    taskType: TaskTypeSchema.default("chat"),
    qualityRequirement: QualityRequirementSchema.default("good enough is fine"),
    inputTokens: z.number().nonnegative(),
    cachedInputTokens: z.number().nonnegative().default(0),
    outputTokens: z.number().nonnegative(),
    downgradeToModelId: z.enum(VALID_MODEL_IDS).nullable().optional(),
    routingTargetModelId: z.enum(VALID_MODEL_IDS).nullable().optional(),
    routedTrafficFraction: z.number().min(0).max(1).default(0),
    cacheHitRate: z.number().min(0).max(1).default(0),
    batchFraction: z.number().min(0).max(1).default(0),
    applyCommitDiscount: z.boolean().default(false),
    inferredFields: z.array(InferredFieldKeySchema).default([]),
  })
  .refine((d) => d.cachedInputTokens <= d.inputTokens, {
    message: "cachedInputTokens cannot exceed inputTokens",
  });

export type IntakeExtraction = z.infer<typeof IntakeExtractionSchema>;
