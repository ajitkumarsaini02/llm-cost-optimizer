import { getModelPricing, MODEL_PRICING_CATALOG } from "@/data/pricing";
import {
  OptimizationOptionsSchema,
  TokenUsageSchema,
  type ModelPricing,
  type ModelTier,
  type OptimizationOptions,
  type QualityRequirement,
  type TaskType,
  type TokenUsage,
  type WorkloadLine,
} from "@/lib/schemas";

const TOKENS_PER_MILLION = 1_000_000;

export interface TrafficSlice {
  model: ModelPricing;
  usage: TokenUsage;
  weight: number;
}

export interface LeverStepResult {
  lever: "downgrade" | "routing" | "caching" | "batch" | "commit";
  costBeforeUsd: number;
  costAfterUsd: number;
  savingsUsd: number;
}

export interface OptimizationResult {
  baselineCostUsd: number;
  finalCostUsd: number;
  totalSavingsUsd: number;
  totalSavingsPct: number;
  breakdown: LeverStepResult[];
}

/**
 * Deterministic token cost for a single model and usage profile (USD).
 */
export function calculateModelCostUsd(model: ModelPricing, usage: TokenUsage): number {
  const parsedUsage = TokenUsageSchema.parse(usage);
  const uncachedInputTokens = parsedUsage.inputTokens - parsedUsage.cachedInputTokens;

  const uncachedInputCost = (uncachedInputTokens / TOKENS_PER_MILLION) * model.inputPer1M;
  const cachedInputCost = (parsedUsage.cachedInputTokens / TOKENS_PER_MILLION) * model.cachedInputPer1M;
  const outputCost = (parsedUsage.outputTokens / TOKENS_PER_MILLION) * model.outputPer1M;

  return uncachedInputCost + cachedInputCost + outputCost;
}

/**
 * Sum weighted cost across traffic slices.
 */
export function calculateSlicesCostUsd(slices: readonly TrafficSlice[]): number {
  return slices.reduce((sum, slice) => sum + slice.weight * calculateModelCostUsd(slice.model, slice.usage), 0);
}

/**
 * Lever 1: Downgrade 100% of traffic to a target model.
 */
export function applyDowngrade(
  slices: readonly TrafficSlice[],
  targetModel: ModelPricing,
): TrafficSlice[] {
  return slices.map((slice) => ({
    ...slice,
    model: targetModel,
  }));
}

/**
 * Lever 2: Route a fraction of traffic to a cheaper target model.
 * Splits each existing slice proportionally without duplicating total weight.
 */
export function applyRouting(
  slices: readonly TrafficSlice[],
  targetModel: ModelPricing,
  routedFraction: number,
): TrafficSlice[] {
  if (routedFraction <= 0) return [...slices];
  if (routedFraction >= 1) return applyDowngrade(slices, targetModel);

  const next: TrafficSlice[] = [];
  for (const slice of slices) {
    const keepWeight = slice.weight * (1 - routedFraction);
    const routeWeight = slice.weight * routedFraction;
    if (keepWeight > 0) {
      next.push({ ...slice, weight: keepWeight });
    }
    if (routeWeight > 0) {
      next.push({ ...slice, model: targetModel, weight: routeWeight });
    }
  }
  return next;
}

/**
 * Lever 3: Apply prompt/context caching to currently uncached input tokens.
 * Never re-discounts tokens that are already cached.
 */
export function applyCaching(
  slices: readonly TrafficSlice[],
  cacheHitRate: number,
): TrafficSlice[] {
  if (cacheHitRate <= 0) return [...slices];
  const clampedRate = Math.min(1, cacheHitRate);

  return slices.map((slice) => {
    const uncached = slice.usage.inputTokens - slice.usage.cachedInputTokens;
    const newlyCached = uncached * clampedRate;
    return {
      ...slice,
      usage: {
        ...slice.usage,
        cachedInputTokens: slice.usage.cachedInputTokens + newlyCached,
      },
    };
  });
}

/**
 * Lever 4: Apply each slice model's verified Batch API discount to a fraction of traffic.
 */
export function applyBatch(
  slices: readonly TrafficSlice[],
  batchFraction: number,
): { costUsd: number; savingsUsd: number } {
  const clampedBatch = Math.max(0, Math.min(1, batchFraction));
  let costBeforeUsd = 0;
  let costAfterUsd = 0;

  for (const slice of slices) {
    const sliceCost = slice.weight * calculateModelCostUsd(slice.model, slice.usage);
    costBeforeUsd += sliceCost;
    const effectiveDiscount = clampedBatch * slice.model.batchDiscountRate;
    costAfterUsd += sliceCost * (1 - effectiveDiscount);
  }

  return {
    costUsd: costAfterUsd,
    savingsUsd: costBeforeUsd - costAfterUsd,
  };
}

/**
 * Lever 5: Apply a contractual committed-use discount (default 20%) on remaining spend.
 */
export function applyCommitDiscount(
  currentCostUsd: number,
  commitDiscountRate = 0.2,
): { costUsd: number; savingsUsd: number } {
  const clampedRate = Math.max(0, Math.min(1, commitDiscountRate));
  const costAfterUsd = currentCostUsd * (1 - clampedRate);
  return {
    costUsd: costAfterUsd,
    savingsUsd: currentCostUsd - costAfterUsd,
  };
}

/**
 * Run the full deterministic optimization waterfall:
 * downgrade -> routing -> caching -> batch -> commit.
 * Each step operates strictly on the post-previous-step cost so savings never double-count.
 */
export function optimizeWorkload(
  baselineModelId: string,
  usage: TokenUsage,
  rawOptions: Partial<OptimizationOptions> = {},
): OptimizationResult {
  const baselineModel = getModelPricing(baselineModelId);
  const parsedUsage = TokenUsageSchema.parse(usage);
  const options = OptimizationOptionsSchema.parse(rawOptions);

  let slices: TrafficSlice[] = [{ model: baselineModel, usage: parsedUsage, weight: 1 }];
  const baselineCostUsd = calculateSlicesCostUsd(slices);
  const breakdown: LeverStepResult[] = [];

  // 1. Downgrade
  if (options.downgradeToModelId) {
    const target = getModelPricing(options.downgradeToModelId);
    const before = calculateSlicesCostUsd(slices);
    slices = applyDowngrade(slices, target);
    const after = calculateSlicesCostUsd(slices);
    breakdown.push({
      lever: "downgrade",
      costBeforeUsd: before,
      costAfterUsd: after,
      savingsUsd: before - after,
    });
  }

  // 2. Routing
  if (options.routingTargetModelId && options.routedTrafficFraction > 0) {
    const target = getModelPricing(options.routingTargetModelId);
    const before = calculateSlicesCostUsd(slices);
    slices = applyRouting(slices, target, options.routedTrafficFraction);
    const after = calculateSlicesCostUsd(slices);
    breakdown.push({
      lever: "routing",
      costBeforeUsd: before,
      costAfterUsd: after,
      savingsUsd: before - after,
    });
  }

  // 3. Caching
  if (options.cacheHitRate > 0) {
    const before = calculateSlicesCostUsd(slices);
    slices = applyCaching(slices, options.cacheHitRate);
    const after = calculateSlicesCostUsd(slices);
    breakdown.push({
      lever: "caching",
      costBeforeUsd: before,
      costAfterUsd: after,
      savingsUsd: before - after,
    });
  }

  // 4. Batch
  let currentCostUsd = calculateSlicesCostUsd(slices);
  if (options.batchFraction > 0) {
    const before = currentCostUsd;
    const batchResult = applyBatch(slices, options.batchFraction);
    currentCostUsd = batchResult.costUsd;
    breakdown.push({
      lever: "batch",
      costBeforeUsd: before,
      costAfterUsd: currentCostUsd,
      savingsUsd: batchResult.savingsUsd,
    });
  }

  // 5. 20% Commit Discount
  if (options.applyCommitDiscount && options.commitDiscountRate > 0) {
    const before = currentCostUsd;
    const commitResult = applyCommitDiscount(currentCostUsd, options.commitDiscountRate);
    currentCostUsd = commitResult.costUsd;
    breakdown.push({
      lever: "commit",
      costBeforeUsd: before,
      costAfterUsd: currentCostUsd,
      savingsUsd: commitResult.savingsUsd,
    });
  }

  const totalSavingsUsd = baselineCostUsd - currentCostUsd;
  const totalSavingsPct = baselineCostUsd > 0 ? (totalSavingsUsd / baselineCostUsd) * 100 : 0;

  return {
    baselineCostUsd,
    finalCostUsd: currentCostUsd,
    totalSavingsUsd,
    totalSavingsPct,
    breakdown,
  };
}

export interface RankedModelOption {
  model: ModelPricing;
  costUsd: number;
  savingsVsBaselineUsd: number;
  tradeOff: string;
}

export interface LineOptimizationSummary {
  id: string;
  name: string;
  baselineModelId: string;
  recommendedModelId: string;
  oneSentenceReason: string;
  top3Options: RankedModelOption[];
  result: OptimizationResult;
}

export interface LeverTotal {
  lever: LeverStepResult["lever"];
  savingsUsd: number;
}

export interface MultiLineOptimizationSummary {
  perLine: LineOptimizationSummary[];
  totals: {
    baselineCostUsd: number;
    finalCostUsd: number;
    totalSavingsUsd: number;
    totalSavingsPct: number;
    annualSavingsUsd: number;
  };
  leverTotals: LeverTotal[];
}

const ALL_LEVERS: readonly LeverStepResult["lever"][] = [
  "downgrade",
  "routing",
  "caching",
  "batch",
  "commit",
];

const TIER_RANK: Record<ModelTier, number> = {
  mini: 1,
  standard: 2,
  flagship: 3,
};

export function getMinimumTierForTask(
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): ModelTier {
  if (qualityRequirement === "must stay frontier") {
    return "flagship";
  }
  if (taskType === "code generation" || taskType === "agentic/multi-step") {
    return "standard";
  }
  if (qualityRequirement === "good enough is fine") {
    return taskType === "classification/extraction" || taskType === "summarisation"
      ? "mini"
      : "standard";
  }
  return "mini";
}

function getEligibleModelsForLine(
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): ModelPricing[] {
  const minTier = getMinimumTierForTask(taskType, qualityRequirement);
  return MODEL_PRICING_CATALOG.filter((m) => TIER_RANK[m.tier] >= TIER_RANK[minTier]);
}

function describeModelTradeOff(model: ModelPricing, baseline: ModelPricing): string {
  if (model.id === baseline.id) return "Current baseline model; zero migration effort.";
  if (model.tier === "mini") return "Lowest token cost; best for structured or high-volume tasks.";
  if (model.tier === "standard") return "Balanced quality and cost; safe mid-tier migration.";
  return "Frontier capability; maximizes accuracy at higher per-token cost.";
}

export function rankTopModelsForLine(
  line: WorkloadLine,
  topN = 3,
): RankedModelOption[] {
  const baselineModel = getModelPricing(line.baselineModelId);
  const baselineCostUsd = calculateModelCostUsd(baselineModel, line.usage);
  const eligible = getEligibleModelsForLine(
    line.taskType ?? "chat",
    line.qualityRequirement ?? "good enough is fine",
  );

  return eligible
    .map((model) => {
      const costUsd = calculateModelCostUsd(model, line.usage);
      return {
        model,
        costUsd,
        savingsVsBaselineUsd: baselineCostUsd - costUsd,
        tradeOff: describeModelTradeOff(model, baselineModel),
      };
    })
    .sort((a, b) => a.costUsd - b.costUsd || a.model.id.localeCompare(b.model.id))
    .slice(0, Math.max(0, topN));
}

/**
 * Evaluate multiple workload lines deterministically and aggregate per-lever savings.
 */
export function optimizeWorkloadLines(lines: readonly WorkloadLine[]): MultiLineOptimizationSummary {
  const leverMap = new Map<LeverStepResult["lever"], number>(
    ALL_LEVERS.map((lever) => [lever, 0]),
  );

  let baselineCostUsd = 0;
  let finalCostUsd = 0;

  const perLine: LineOptimizationSummary[] = lines.map((line) => {
    const top3Options = rankTopModelsForLine(line, 3);
    const baselineModel = getModelPricing(line.baselineModelId);
    const cheapestEligible = top3Options[0]?.model;

    const effectiveDowngradeId =
      line.options.downgradeToModelId ??
      (cheapestEligible &&
      calculateModelCostUsd(cheapestEligible, line.usage) <
        calculateModelCostUsd(baselineModel, line.usage)
        ? cheapestEligible.id
        : undefined);

    const effectiveOptions: OptimizationOptions = {
      ...line.options,
      downgradeToModelId: effectiveDowngradeId,
    };

    const result = optimizeWorkload(line.baselineModelId, line.usage, effectiveOptions);
    baselineCostUsd += result.baselineCostUsd;
    finalCostUsd += result.finalCostUsd;
    for (const step of result.breakdown) {
      leverMap.set(step.lever, (leverMap.get(step.lever) ?? 0) + step.savingsUsd);
    }

    const recommendedModelId = effectiveDowngradeId ?? line.baselineModelId;
    const recommendedModel = getModelPricing(recommendedModelId);
    const oneSentenceReason =
      recommendedModelId !== line.baselineModelId
        ? `Switching ${line.taskType ?? "chat"} traffic from ${baselineModel.displayName} to ${recommendedModel.displayName} meets your "${line.qualityRequirement ?? "good enough is fine"}" bar while cutting monthly spend by $${result.totalSavingsUsd.toFixed(2)}.`
        : `Keeping ${baselineModel.displayName} meets your "${line.qualityRequirement ?? "good enough is fine"}" bar, with remaining savings driven by caching, batch, routing, or commit levers.`;

    return {
      id: line.id,
      name: line.name,
      baselineModelId: line.baselineModelId,
      recommendedModelId,
      oneSentenceReason,
      top3Options,
      result,
    };
  });

  const totalSavingsUsd = baselineCostUsd - finalCostUsd;
  const totalSavingsPct = baselineCostUsd > 0 ? (totalSavingsUsd / baselineCostUsd) * 100 : 0;

  return {
    perLine,
    totals: {
      baselineCostUsd,
      finalCostUsd,
      totalSavingsUsd,
      totalSavingsPct,
      annualSavingsUsd: totalSavingsUsd * 12,
    },
    leverTotals: ALL_LEVERS.map((lever) => ({
      lever,
      savingsUsd: leverMap.get(lever) ?? 0,
    })),
  };
}

/**
 * Rank the top N lowest-cost models from the verified catalog for the combined workload tokens.
 */
export function rankTopModelsForWorkload(
  lines: readonly WorkloadLine[],
  topN = 3,
): RankedModelOption[] {
  const totalUsage = lines.reduce<TokenUsage>(
    (acc, line) => ({
      inputTokens: acc.inputTokens + line.usage.inputTokens,
      cachedInputTokens: acc.cachedInputTokens + line.usage.cachedInputTokens,
      outputTokens: acc.outputTokens + line.usage.outputTokens,
    }),
    { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0 },
  );

  const baselineCostUsd = lines.reduce(
    (sum, line) => sum + calculateModelCostUsd(getModelPricing(line.baselineModelId), line.usage),
    0,
  );

  return MODEL_PRICING_CATALOG.map((model) => {
    const costUsd = calculateModelCostUsd(model, totalUsage);
    return {
      model,
      costUsd,
      savingsVsBaselineUsd: baselineCostUsd - costUsd,
      tradeOff: `${model.tier} tier ($${model.inputPer1M}/1M in, $${model.outputPer1M}/1M out)`,
    };
  })
    .sort((a, b) => a.costUsd - b.costUsd || a.model.id.localeCompare(b.model.id))
    .slice(0, Math.max(0, topN));
}
