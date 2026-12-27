import { WorkloadListSchema, type WorkloadLine } from "@/lib/schemas";

export const WORKLOAD_STORAGE_KEY = "llm-cost-optimizer:workload-lines:v1";

export const DEFAULT_WORKLOAD_LINES: WorkloadLine[] = [
  {
    id: "line-support-triage",
    name: "Customer Support Triage",
    baselineModelId: "claude-opus-5-6",
    usage: {
      inputTokens: 10_000_000,
      cachedInputTokens: 0,
      outputTokens: 2_000_000,
    },
    options: {
      downgradeToModelId: "claude-sonnet-5-6",
      routingTargetModelId: "claude-haiku-5-5",
      routedTrafficFraction: 0.4,
      cacheHitRate: 0.6,
      batchFraction: 0.25,
      applyCommitDiscount: true,
      commitDiscountRate: 0.2,
    },
  },
  {
    id: "line-doc-extraction",
    name: "Nightly Document Extraction",
    baselineModelId: "gpt-4.1-2025-04-14",
    usage: {
      inputTokens: 25_000_000,
      cachedInputTokens: 5_000_000,
      outputTokens: 3_000_000,
    },
    options: {
      downgradeToModelId: "gpt-4.1-mini-2025-04-14",
      routedTrafficFraction: 0,
      cacheHitRate: 0.5,
      batchFraction: 1,
      applyCommitDiscount: false,
      commitDiscountRate: 0.2,
    },
  },
];

export function loadWorkloadLines(): WorkloadLine[] {
  if (typeof window === "undefined") {
    return DEFAULT_WORKLOAD_LINES;
  }
  try {
    const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKLOAD_LINES;
    const parsed = WorkloadListSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_WORKLOAD_LINES;
  } catch {
    return DEFAULT_WORKLOAD_LINES;
  }
}

export function saveWorkloadLines(lines: WorkloadLine[]): void {
  if (typeof window === "undefined") return;
  const parsed = WorkloadListSchema.safeParse(lines);
  if (!parsed.success) return;
  window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(parsed.data));
}
