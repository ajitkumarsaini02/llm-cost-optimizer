"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LeadReportForm } from "@/components/LeadReportForm";
import { LeverChart } from "@/components/LeverChart";
import { getModelPricing } from "@/data/pricing";
import { optimizeWorkloadLines, rankTopModelsForWorkload } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/schemas";
import { DEFAULT_WORKLOAD_LINES, loadWorkloadLines } from "@/lib/workload-storage";

export default function ResultsPage() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_WORKLOAD_LINES);

  useEffect(() => {
    setLines(loadWorkloadLines());
  }, []);

  const summary = optimizeWorkloadLines(lines);
  const top3Models = rankTopModelsForWorkload(lines, 3);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Optimization Results
          </h1>
          <p className="text-sm text-slate-600">
            Deterministic breakdown across {lines.length} workload{" "}
            {lines.length === 1 ? "line" : "lines"}.
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
        >
          ← Edit Workloads
        </Link>
      </div>

      {/* Summary KPIs */}
      <section aria-label="Cost summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Baseline Spend
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
            ${summary.totals.baselineCostUsd.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Optimized Spend
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-indigo-700">
            ${summary.totals.finalCostUsd.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
            Total Savings
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-900">
            ${summary.totals.totalSavingsUsd.toFixed(2)}{" "}
            <span className="text-base font-semibold">
              ({summary.totals.totalSavingsPct.toFixed(1)}%)
            </span>
          </p>
        </div>
      </section>

      {/* Lever Chart */}
      <LeverChart
        leverTotals={summary.leverTotals}
        totalSavingsUsd={summary.totals.totalSavingsUsd}
      />

      {/* Save & Email Shareable Report */}
      <LeadReportForm lines={lines} />

      {/* Top 3 Models */}
      <section
        aria-labelledby="top-models-heading"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2 id="top-models-heading" className="mb-4 text-lg font-semibold text-slate-900">
          Top 3 Lowest-Cost Models for Combined Workload
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {top3Models.map((entry, idx) => (
            <div
              key={entry.model.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                    #{idx + 1} • {entry.model.tier}
                  </span>
                  <span className="text-xs font-medium uppercase text-slate-500">
                    {entry.model.provider}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-slate-900">
                  {entry.model.displayName}
                </h3>
                <p className="text-xs text-slate-600">
                  ${entry.model.inputPer1M}/1M in • ${entry.model.outputPer1M}/1M out
                </p>
              </div>
              <div className="mt-4 border-t border-slate-200 pt-3">
                <p className="font-mono text-lg font-bold text-slate-900">
                  ${entry.costUsd.toFixed(2)}
                </p>
                <p className="text-xs font-medium text-emerald-700">
                  Saves ${entry.savingsVsBaselineUsd.toFixed(2)} vs baseline
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Per-Line Breakdown */}
      <section aria-labelledby="per-line-heading" className="space-y-4">
        <h2 id="per-line-heading" className="text-lg font-semibold text-slate-900">
          Per-Line Cost Breakdown
        </h2>
        <div className="space-y-4">
          {summary.perLine.map((line) => {
            const baselineModel = getModelPricing(line.baselineModelId);
            return (
              <article
                key={line.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{line.name}</h3>
                    <p className="text-xs text-slate-600">Baseline: {baselineModel.displayName}</p>
                  </div>
                  <div className="text-right font-mono text-sm">
                    <span className="text-slate-500 line-through">
                      ${line.result.baselineCostUsd.toFixed(2)}
                    </span>{" "}
                    <span className="font-bold text-indigo-700">
                      → ${line.result.finalCostUsd.toFixed(2)}
                    </span>{" "}
                    <span className="text-xs font-semibold text-emerald-700">
                      (-{line.result.totalSavingsPct.toFixed(1)}%)
                    </span>
                  </div>
                </div>

                {line.result.breakdown.length > 0 ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-3 font-medium">Lever</th>
                          <th className="py-2 pr-3 font-medium">Before</th>
                          <th className="py-2 pr-3 font-medium">After</th>
                          <th className="py-2 font-medium text-right">Savings</th>
                        </tr>
                      </thead>
                      <tbody>
                        {line.result.breakdown.map((step) => (
                          <tr key={step.lever} className="border-b border-slate-100 last:border-0">
                            <td className="py-2 pr-3 font-medium capitalize text-slate-800">
                              {step.lever}
                            </td>
                            <td className="py-2 pr-3 font-mono text-slate-600">
                              ${step.costBeforeUsd.toFixed(2)}
                            </td>
                            <td className="py-2 pr-3 font-mono text-slate-800">
                              ${step.costAfterUsd.toFixed(2)}
                            </td>
                            <td className="py-2 font-mono font-semibold text-emerald-700 text-right">
                              -${step.savingsUsd.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">
                    No optimization levers enabled for this line.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
