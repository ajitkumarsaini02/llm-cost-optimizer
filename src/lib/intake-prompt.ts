import { MODEL_PRICING_CATALOG } from "@/data/pricing";
import { IntakeExtractionSchema, type IntakeExtraction } from "@/lib/intake-schemas";

export const INTAKE_LLM_MODEL_ID = "gpt-4o-mini";

export function buildIntakeSystemPrompt(): string {
  const modelList = MODEL_PRICING_CATALOG.map(
    (m) => `- "${m.id}" (${m.displayName}, provider=${m.provider}, tier=${m.tier})`,
  ).join("\n");

  return [
    "You are a structured workload extraction assistant for an LLM cost optimizer.",
    "Extract ONE JSON object describing the user's workload. Do NOT compute prices or costs.",
    "Allowed model IDs (use ONLY these exact IDs):",
    modelList,
    "",
    "Output strictly valid JSON matching this schema:",
    "{",
    '  "name": string (short workload label),',
    '  "baselineModelId": string (one of the allowed model IDs),',
    '  "inputTokens": number (>= 0, total input tokens for the period),',
    '  "cachedInputTokens": number (>= 0, <= inputTokens, default 0),',
    '  "outputTokens": number (>= 0, total output tokens for the period),',
    '  "downgradeToModelId": string | null (optional allowed model ID),',
    '  "routingTargetModelId": string | null (optional allowed model ID),',
    '  "routedTrafficFraction": number (0 to 1, default 0),',
    '  "cacheHitRate": number (0 to 1, default 0),',
    '  "batchFraction": number (0 to 1, default 0),',
    '  "applyCommitDiscount": boolean (default false),',
    '  "inferredFields": string[] (list every field name whose value you inferred or estimated rather than reading verbatim from the user text)',
    "}",
  ].join("\n");
}

export function parseAndValidateIntakeJson(rawJsonText: string):
  | { success: true; data: IntakeExtraction }
  | { success: false; error: string } {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJsonText);
  } catch {
    return { success: false, error: "LLM returned invalid JSON." };
  }

  const result = IntakeExtractionSchema.safeParse(parsedJson);
  if (!result.success) {
    return {
      success: false,
      error: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }

  return { success: true, data: result.data };
}
