import { ImageResponse } from "next/og";
import { getPublicReport } from "@/lib/report-store";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function ReportOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReport(id);

  const baseline = report ? `$${report.summary.totals.baselineCostUsd.toFixed(2)}` : "$0.00";
  const optimized = report ? `$${report.summary.totals.finalCostUsd.toFixed(2)}` : "$0.00";
  const savingsPct = report ? `${report.summary.totals.totalSavingsPct.toFixed(1)}%` : "0.0%";
  const lineLabel = report
    ? `${report.lineCount} workload ${report.lineCount === 1 ? "line" : "lines"}`
    : "LLM Cost Optimizer";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ fontSize: "24px", color: "#818cf8", fontWeight: 700 }}>
            LLM COST OPTIMIZER • SHAREABLE REPORT
          </div>
          <div style={{ fontSize: "52px", fontWeight: 800, lineHeight: 1.15 }}>
            {savingsPct} Deterministic Cost Reduction
          </div>
          <div style={{ fontSize: "24px", color: "#94a3b8" }}>{lineLabel}</div>
        </div>

        <div style={{ display: "flex", gap: "28px" }}>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#1e293b",
              borderRadius: "16px",
              padding: "28px",
            }}
          >
            <span style={{ fontSize: "20px", color: "#94a3b8" }}>Baseline Spend</span>
            <span style={{ fontSize: "44px", fontWeight: 800, marginTop: "8px" }}>{baseline}</span>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#1e293b",
              borderRadius: "16px",
              padding: "28px",
            }}
          >
            <span style={{ fontSize: "20px", color: "#94a3b8" }}>Optimized Spend</span>
            <span style={{ fontSize: "44px", fontWeight: 800, color: "#818cf8", marginTop: "8px" }}>
              {optimized}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#064e3b",
              borderRadius: "16px",
              padding: "28px",
            }}
          >
            <span style={{ fontSize: "20px", color: "#a7f3d0" }}>Savings</span>
            <span style={{ fontSize: "44px", fontWeight: 800, color: "#34d399", marginTop: "8px" }}>
              {savingsPct}
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
