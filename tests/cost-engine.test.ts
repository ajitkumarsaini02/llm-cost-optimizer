import { describe, expect, it } from "vitest";
import { getModelPricing, MODEL_PRICING_CATALOG } from "@/data/pricing";
import {
  applyBatch,
  applyCaching,
  applyCommitDiscount,
  applyDowngrade,
  applyRouting,
  calculateModelCostUsd,
  getMinimumTierForTask,
  optimizeWorkload,
  optimizeWorkloadLines,
  rankTopModelsForWorkload,
} from "@/lib/cost-engine";

describe("Model pricing catalog & deterministic cost engine", () => {
  it("1. computes exact baseline cost and rejects invalid cached token counts", () => {
    const gpt41 = getModelPricing("gpt-4.1-2025-04-14");
    // 1M uncached input ($2.00) + 1M cached input ($0.50) + 0.5M output ($4.00) = $6.50
    const cost = calculateModelCostUsd(gpt41, {
      inputTokens: 2_000_000,
      cachedInputTokens: 1_000_000,
      outputTokens: 500_000,
    });
    expect(cost).toBeCloseTo(6.5, 10);

    expect(() =>
      calculateModelCostUsd(gpt41, {
        inputTokens: 1_000,
        cachedInputTokens: 2_000,
        outputTokens: 500,
      }),
    ).toThrow(/cachedInputTokens cannot exceed inputTokens/);

    expect(MODEL_PRICING_CATALOG.length).toBeGreaterThanOrEqual(10);
  });

  it("2. applies model downgrade deterministically", () => {
    const opus = getModelPricing("claude-opus-5-6");
    const sonnet = getModelPricing("claude-sonnet-5-6");
    const usage = { inputTokens: 1_000_000, cachedInputTokens: 0, outputTokens: 1_000_000 };

    const baseline = calculateModelCostUsd(opus, usage); // $4 + $20 = $24
    const downgraded = applyDowngrade([{ model: opus, usage, weight: 1 }], sonnet);
    const after = calculateModelCostUsd(downgraded[0].model, downgraded[0].usage); // $2 + $10 = $12

    expect(baseline).toBeCloseTo(24.0, 10);
    expect(after).toBeCloseTo(12.0, 10);
  });

  it("3. routes a fraction of traffic without duplicating total weight", () => {
    const gpt41 = getModelPricing("gpt-4.1-2025-04-14");
    const nano = getModelPricing("gpt-4.1-nano-2025-04-14");
    const usage = { inputTokens: 1_000_000, cachedInputTokens: 0, outputTokens: 1_000_000 };

    const slices = applyRouting([{ model: gpt41, usage, weight: 1 }], nano, 0.6);
    const totalWeight = slices.reduce((sum, s) => sum + s.weight, 0);
    expect(totalWeight).toBeCloseTo(1.0, 10);

    // 40% * ($2 + $8) + 60% * ($0.10 + $0.40) = $4.00 + $0.30 = $4.30
    const blended = slices.reduce(
      (sum, s) => sum + s.weight * calculateModelCostUsd(s.model, s.usage),
      0,
    );
    expect(blended).toBeCloseTo(4.3, 10);
  });

  it("4. applies caching only to uncached input tokens and never re-discounts cached tokens", () => {
    const geminiPro = getModelPricing("gemini-2.5-pro");
    // 1M total input, 400K already cached => 600K uncached. 50% cacheHitRate caches 300K more => 700K cached, 300K uncached.
    const usage = { inputTokens: 1_000_000, cachedInputTokens: 400_000, outputTokens: 0 };
    const [updated] = applyCaching([{ model: geminiPro, usage, weight: 1 }], 0.5);

    expect(updated.usage.cachedInputTokens).toBeCloseTo(700_000, 10);
    // 300K * $1.25/M + 700K * $0.125/M = $0.375 + $0.0875 = $0.4625
    expect(calculateModelCostUsd(updated.model, updated.usage)).toBeCloseTo(0.4625, 10);
  });

  it("5. applies batch discount and 20% commit discount sequentially", () => {
    const gpt4o = getModelPricing("gpt-4o-2024-08-06");
    const usage = { inputTokens: 1_000_000, cachedInputTokens: 0, outputTokens: 1_000_000 };
    // Baseline = $2.50 + $10.00 = $12.50
    // 100% batch (50% off) => $6.25
    const batch = applyBatch([{ model: gpt4o, usage, weight: 1 }], 1.0);
    expect(batch.costUsd).toBeCloseTo(6.25, 10);
    expect(batch.savingsUsd).toBeCloseTo(6.25, 10);

    // 20% commit on remaining $6.25 => $5.00 (saves $1.25, NOT 20% of $12.50)
    const commit = applyCommitDiscount(batch.costUsd, 0.2);
    expect(commit.costUsd).toBeCloseTo(5.0, 10);
    expect(commit.savingsUsd).toBeCloseTo(1.25, 10);
  });

  it("6. proves zero double-counting when all 5 levers are combined", () => {
    // Baseline: claude-opus-5-6 with 2M input, 1M output => $8 + $20 = $28.00
    const result = optimizeWorkload(
      "claude-opus-5-6",
      { inputTokens: 2_000_000, cachedInputTokens: 0, outputTokens: 1_000_000 },
      {
        downgradeToModelId: "claude-sonnet-5-6", // $4 + $10 = $14.00 (saves $14.00)
        routingTargetModelId: "claude-haiku-5-5", // 50% routed => 0.5*$14 + 0.5*($0.20+$0.50) = $7.35 (saves $6.65)
        routedTrafficFraction: 0.5,
        cacheHitRate: 0.8, // 80% of input tokens cached across both slices
        batchFraction: 1.0, // 50% off remaining post-caching cost
        applyCommitDiscount: true, // 20% off remaining post-batch cost
        commitDiscountRate: 0.2,
      },
    );

    const sumOfLeverSavings = result.breakdown.reduce((sum, step) => sum + step.savingsUsd, 0);

    expect(result.baselineCostUsd).toBeCloseTo(28.0, 10);
    expect(sumOfLeverSavings).toBeCloseTo(result.totalSavingsUsd, 10);
    expect(result.baselineCostUsd - result.finalCostUsd).toBeCloseTo(result.totalSavingsUsd, 10);
    expect(result.finalCostUsd).toBeGreaterThan(0);
    expect(result.totalSavingsPct).toBeLessThan(100);
    expect(result.breakdown.map((b) => b.lever)).toEqual([
      "downgrade",
      "routing",
      "caching",
      "batch",
      "commit",
    ]);
  });

  it("7. aggregates multi-line savings, annual savings, and ranks top 3 models deterministically", () => {
    const lines = [
      {
        id: "l1",
        name: "Line 1",
        baselineModelId: "claude-opus-5-6",
        requestsPerMonth: 1000,
        avgInputTokensPerRequest: 1000,
        avgOutputTokensPerRequest: 1000,
        taskType: "chat" as const,
        qualityRequirement: "good enough is fine" as const,
        usage: { inputTokens: 1_000_000, cachedInputTokens: 0, outputTokens: 1_000_000 },
        options: {
          downgradeToModelId: "claude-sonnet-5-6",
          routedTrafficFraction: 0,
          cacheHitRate: 0,
          batchFraction: 0,
          applyCommitDiscount: false,
          commitDiscountRate: 0.2,
        },
      },
      {
        id: "l2",
        name: "Line 2",
        baselineModelId: "gpt-4o-2024-08-06",
        requestsPerMonth: 1000,
        avgInputTokensPerRequest: 1000,
        avgOutputTokensPerRequest: 1000,
        taskType: "classification/extraction" as const,
        qualityRequirement: "must stay frontier" as const,
        usage: { inputTokens: 1_000_000, cachedInputTokens: 0, outputTokens: 1_000_000 },
        options: {
          downgradeToModelId: "gpt-4o-2024-08-06",
          routedTrafficFraction: 0,
          cacheHitRate: 0,
          batchFraction: 0.5,
          applyCommitDiscount: true,
          commitDiscountRate: 0.2,
        },
      },
    ];

    const summary = optimizeWorkloadLines(lines);
    // Line 1: $24 -> $12 (saves $12)
    // Line 2: $12.50 -> batch 50% ($9.375, saves $3.125) -> commit 20% ($7.50, saves $1.875)
    expect(summary.totals.baselineCostUsd).toBeCloseTo(36.5, 10);
    expect(summary.totals.finalCostUsd).toBeCloseTo(19.5, 10);
    expect(summary.totals.totalSavingsUsd).toBeCloseTo(17.0, 10);
    expect(summary.totals.annualSavingsUsd).toBeCloseTo(204.0, 10);
    expect(summary.perLine[0].top3Options).toHaveLength(3);
    expect(summary.perLine[0].oneSentenceReason.length).toBeGreaterThan(10);

    const leverSum = summary.leverTotals.reduce((acc, l) => acc + l.savingsUsd, 0);
    expect(leverSum).toBeCloseTo(summary.totals.totalSavingsUsd, 10);

    const top3 = rankTopModelsForWorkload(lines, 3);
    expect(top3).toHaveLength(3);
    expect(top3[0].costUsd).toBeLessThanOrEqual(top3[1].costUsd);
    expect(top3[1].costUsd).toBeLessThanOrEqual(top3[2].costUsd);
  });

  it("8. enforces task-type and quality-requirement tier floors", () => {
    expect(getMinimumTierForTask("classification/extraction", "must stay frontier")).toBe("flagship");
    expect(getMinimumTierForTask("code generation", "cheapest that works")).toBe("standard");
    expect(getMinimumTierForTask("classification/extraction", "cheapest that works")).toBe("mini");
  });
});
