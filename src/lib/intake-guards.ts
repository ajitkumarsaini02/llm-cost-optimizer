interface RateBucket {
  count: number;
  resetAtMs: number;
}

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface SpendCapConfig {
  dailyCapUsd: number;
}

const DEFAULT_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 10,
  windowMs: 15 * 60 * 1000, // 15 minutes
};

const DEFAULT_DAILY_CAP_USD = 1.0;

// In-memory stores (reset per server instance; sufficient for single-node & test determinism)
const ipBuckets = new Map<string, RateBucket>();
let spendState = {
  utcDate: new Date().toISOString().slice(0, 10),
  spentUsd: 0,
};

export function checkAndConsumeIpRateLimit(
  ip: string,
  nowMs = Date.now(),
  config: RateLimitConfig = DEFAULT_RATE_LIMIT,
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const key = ip.trim() || "unknown";
  const existing = ipBuckets.get(key);

  if (!existing || nowMs >= existing.resetAtMs) {
    ipBuckets.set(key, { count: 1, resetAtMs: nowMs + config.windowMs });
    return { allowed: true, retryAfterSec: 0, remaining: config.maxRequests - 1 };
  }

  if (existing.count >= config.maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000));
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  existing.count += 1;
  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, config.maxRequests - existing.count),
  };
}

export function getDailySpendCapUsd(): number {
  const envVal = Number(process.env.DAILY_INTAKE_SPEND_CAP_USD);
  return Number.isFinite(envVal) && envVal > 0 ? envVal : DEFAULT_DAILY_CAP_USD;
}

export function checkDailySpendCap(
  estimatedRequestUsd: number,
  nowDate = new Date(),
  capUsd = getDailySpendCapUsd(),
): { allowed: boolean; spentUsd: number; capUsd: number } {
  const today = nowDate.toISOString().slice(0, 10);
  if (spendState.utcDate !== today) {
    spendState = { utcDate: today, spentUsd: 0 };
  }

  if (spendState.spentUsd + estimatedRequestUsd > capUsd) {
    return { allowed: false, spentUsd: spendState.spentUsd, capUsd };
  }

  return { allowed: true, spentUsd: spendState.spentUsd, capUsd };
}

export function recordIntakeSpend(costUsd: number, nowDate = new Date()): void {
  const today = nowDate.toISOString().slice(0, 10);
  if (spendState.utcDate !== today) {
    spendState = { utcDate: today, spentUsd: 0 };
  }
  if (Number.isFinite(costUsd) && costUsd > 0) {
    spendState.spentUsd += costUsd;
  }
}

export function resetIntakeGuardsForTests(): void {
  ipBuckets.clear();
  spendState = {
    utcDate: new Date().toISOString().slice(0, 10),
    spentUsd: 0,
  };
}
