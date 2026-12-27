"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LeadReportForm } from "@/components/LeadReportForm";
import { LeverChart } from "@/components/LeverChart";
import { getModelPricing } from "@/data/pricing";
import { optimizeWorkloadLines } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/schemas";
import { DEFAULT_WORKLOAD_LINES, loadWorkloadLines } from "@/lib/workload-storage";

export default function ResultsPage() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_WORKLOAD_LINES);

  useEffect(() => {
    setLines(loadWorkloadLines());
  }, []);

  const summary = optimizeWorkloadLines(lines);
  const monthlySavings = summary.totals.totalSavingsUsd;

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

      {/* Headline KPIs */}
      <section aria-label="Cost summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Current Monthly Spend
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 sm:text-3xl">
            ${summary.totals.baselineCostUsd.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Optimised Monthly Spend
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-indigo-700 sm:text-3xl">
            ${summary.totals.finalCostUsd.toFixed(2)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
            Annual Savings ({summary.totals.totalSavingsPct.toFixed(1)}%)
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-900 sm:text-3xl">
            ${summary.totals.annualSavingsUsd.toFixed(2)}
            <span className="block text-xs font-semibold text-emerald-800">
              (${monthlySavings.toFixed(2)}/mo)
            </span>
          </p>
        </div>
      </section>

      {/* Conditional Meterline / Low-Savings Banner */}
      {monthlySavings >= 1000 && (
        <section
          aria-label="Meterline committed capacity offer"
          className="rounded-xl border border-indigo-300 bg-indigo-950 p-5 text-white shadow-sm"
        >
          <h2 className="text-lg font-bold">
            Save ${monthlySavings.toFixed(0)}/month (${summary.totals.annualSavingsUsd.toFixed(0)}
            /year) with Meterline
          </h2>
          <p className="mt-1 text-sm text-indigo-100">
            At your volume, Meterline&rsquo;s routing gateway and 20% committed-capacity pricing
            can capture these savings automatically without engineering rewrites.
          </p>
          <a
            href="#share-report-heading"
            className="mt-3 inline-block rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-950 hover:bg-indigo-50"
          >
            Save Report &amp; Request a Meterline Call →
          </a>
        </section>
      )}

      {monthlySavings < 50 && (
        <section
          aria-label="Already efficient setup notice"
          className="rounded-xl border border-slate-200 bg-slate-100 p-4 text-slate-800"
        >
          <h2 className="text-sm font-bold">Your stack is already efficient</h2>
          <p className="mt-1 text-xs text-slate-600">
            Estimated savings are under $50/month (${monthlySavings.toFixed(2)}/mo), so a full
            migration isn&rsquo;t worth the engineering time right now. Enter your email below if
            you&rsquo;d like us to notify you when provider prices drop for your stack.
          </p>
        </section>
      )}

      {/* Lever Chart */}
      <LeverChart
        leverTotals={summary.leverTotals}
        totalSavingsUsd={summary.totals.totalSavingsUsd}
      />

      {/* Per-Line Breakdown & Top 3 Model Options per Line */}
      <section aria-labelledby="per-line-heading" className="space-y-4">
        <h2 id="per-line-heading" className="text-lg font-semibold text-slate-900">
          Per-Line Breakdown &amp; Top 3 Model Options
        </h2>
        <div className="space-y-5">
          {summary.perLine.map((line) => {
            const baselineModel = getModelPricing(line.baselineModelId);
            const recommendedModel = getModelPricing(line.recommendedModelId);
            return (
              <article
                key={line.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{line.name}</h3>
                    <p className="text-xs text-slate-600">
                      {baselineModel.displayName} →{" "}
                      <span className="font-semibold text-indigo-700">
                        {recommendedModel.displayName}
                      </span>
                    </p>
                  </div>
                  <div className="text-right font-mono text-sm">
                    <span className="text-slate-500 line-through">
                      ${line.result.baselineCostUsd.toFixed(2)}
                    </span>{" "}
                    <span className="font-bold text-indigo-700">
                      → ${line.result.finalCostUsd.toFixed(2)}
                    </span>{" "}
                    <span className="text-xs font-semibold text-emerald-700">
                      (-${line.result.totalSavingsUsd.toFixed(2)} /{" "}
                      {line.result.totalSavingsPct.toFixed(1)}%)
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-700">{line.oneSentenceReason}</p>

                {line.result.breakdown.length > 0 && (
                  <div className="mt-4 overflow-x-auto">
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
                )}

                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Top 3 Eligible Models for This Line
                  </p>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {line.top3Options.map((opt, idx) => (
                      <div
                        key={opt.model.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-indigo-700">
                            #{idx + 1} • {opt.model.tier}
                          </span>
                          <span className="uppercase text-slate-500">{opt.model.provider}</span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {opt.model.displayName}
                        </p>
                        <p className="font-mono text-sm font-semibold text-slate-900">
                          ${opt.costUsd.toFixed(2)}/mo
                        </p>
                        <p className="mt-1 text-xs text-slate-600">{opt.tradeOff}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Save & Email Shareable Report */}
      <LeadReportForm lines={lines} lowSavings={monthlySavings < 50} />
    </div>
  );
}
