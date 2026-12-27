import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeverChart } from "@/components/LeverChart";
import { getModelPricing } from "@/data/pricing";
import { getPublicReport } from "@/lib/report-store";

interface ReportPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ReportPageProps): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReport(id);

  if (!report) {
    return {
      title: "Report Not Found | LLM Cost Optimizer",
    };
  }

  const { baselineCostUsd, finalCostUsd, totalSavingsPct } = report.summary.totals;
  const title = `LLM Cost Report: ${totalSavingsPct.toFixed(1)}% Potential Savings`;
  const description = `Deterministic optimization across ${report.lineCount} workload lines: $${baselineCostUsd.toFixed(2)} baseline reduced to $${finalCostUsd.toFixed(2)}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicReportPage({ params }: ReportPageProps) {
  const { id } = await params;
  const report = await getPublicReport(id);

  if (!report) {
    notFound();
  }

  const { summary, top3Models } = report;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            Shareable Public Report
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            LLM Cost Optimization Summary
          </h1>
          <p className="text-xs text-slate-600">
            Generated {new Date(report.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" })}{" "}
            • {report.lineCount} workload {report.lineCount === 1 ? "line" : "lines"}
          </p>
        </div>

        <Link
          href="/"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Build Your Own Estimate
        </Link>
      </div>

      <section aria-label="Report cost summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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

      <LeverChart
        leverTotals={summary.leverTotals}
        totalSavingsUsd={summary.totals.totalSavingsUsd}
      />

      <section
        aria-labelledby="public-top-models"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2 id="public-top-models" className="mb-4 text-lg font-semibold text-slate-900">
          Top 3 Lowest-Cost Models
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {top3Models.map((entry, idx) => (
            <div
              key={entry.model.id}
              className="rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                #{idx + 1} • {entry.model.tier}
              </span>
              <h3 className="mt-2 text-base font-bold text-slate-900">
                {entry.model.displayName}
              </h3>
              <p className="mt-2 font-mono text-lg font-bold text-slate-900">
                ${entry.costUsd.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="public-per-line" className="space-y-4">
        <h2 id="public-per-line" className="text-lg font-semibold text-slate-900">
          Per-Line Breakdown
        </h2>
        {summary.perLine.map((line) => {
          const baselineModel = getModelPricing(line.baselineModelId);
          return (
            <article
              key={line.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{line.name}</h3>
                  <p className="text-xs text-slate-600">Baseline: {baselineModel.displayName}</p>
                </div>
                <p className="font-mono text-sm font-bold text-indigo-700">
                  ${line.result.baselineCostUsd.toFixed(2)} → ${line.result.finalCostUsd.toFixed(2)}{" "}
                  <span className="text-emerald-700">
                    (-{line.result.totalSavingsPct.toFixed(1)}%)
                  </span>
                </p>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
