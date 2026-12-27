import type { LeverTotal } from "@/lib/cost-engine";

const LEVER_LABELS: Record<LeverTotal["lever"], string> = {
  downgrade: "Model Downgrade",
  routing: "Traffic Routing",
  caching: "Prompt / Context Caching",
  batch: "Batch API (50% off)",
  commit: "20% Commit Discount",
};

const LEVER_COLORS: Record<LeverTotal["lever"], string> = {
  downgrade: "bg-indigo-600",
  routing: "bg-sky-600",
  caching: "bg-emerald-600",
  batch: "bg-amber-500",
  commit: "bg-violet-600",
};

interface LeverChartProps {
  leverTotals: LeverTotal[];
  totalSavingsUsd: number;
}

export function LeverChart({ leverTotals, totalSavingsUsd }: LeverChartProps) {
  const maxSavings = Math.max(...leverTotals.map((l) => l.savingsUsd), 0.01);

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="lever-chart-heading" className="text-lg font-semibold text-slate-900">
          Savings by Optimization Lever
        </h2>
        <span className="text-xs text-slate-500">
          Sequential waterfall (zero double-counting)
        </span>
      </div>

      <div
        role="img"
        aria-label="Horizontal bar chart showing dollar savings contributed by each optimization lever"
        className="space-y-3"
      >
        {leverTotals.map((item) => {
          const barWidthPct = totalSavingsUsd > 0 ? (item.savingsUsd / maxSavings) * 100 : 0;
          const sharePct = totalSavingsUsd > 0 ? (item.savingsUsd / totalSavingsUsd) * 100 : 0;

          return (
            <div key={item.lever} className="space-y-1">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-medium text-slate-700">{LEVER_LABELS[item.lever]}</span>
                <span className="font-mono font-semibold text-slate-900">
                  ${item.savingsUsd.toFixed(2)}{" "}
                  <span className="font-normal text-slate-500">({sharePct.toFixed(1)}%)</span>
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${LEVER_COLORS[item.lever]}`}
                  style={{ width: `${Math.max(0, Math.min(100, barWidthPct))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
