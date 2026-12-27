import { NextResponse } from "next/server";
import { LeadSubmissionSchema } from "@/lib/lead-schemas";
import { createAndStoreLeadReport } from "@/lib/report-store";
import { sendReportEmailViaResend } from "@/lib/resend";

function resolveAppOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const url = new URL(request.url);
  return url.origin;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = LeadSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid lead submission." },
      { status: 400 },
    );
  }

  const { email, companyName, role, monthlySpendBand, lines } = parsed.data;
  const { report, persistedToSupabase, storageError } = await createAndStoreLeadReport({
    email,
    companyName,
    role,
    monthlySpendBand,
    lines,
  });

  const reportPath = `/reports/${report.id}`;
  const reportUrl = `${resolveAppOrigin(request)}${reportPath}`;

  const emailResult = await sendReportEmailViaResend({
    toEmail: email,
    reportUrl,
    baselineCostUsd: report.summary.totals.baselineCostUsd,
    finalCostUsd: report.summary.totals.finalCostUsd,
    totalSavingsPct: report.summary.totals.totalSavingsPct,
  });

  return NextResponse.json(
    {
      reportId: report.id,
      reportPath,
      reportUrl,
      persistedToSupabase,
      emailSent: emailResult.sent,
      storageError: persistedToSupabase ? undefined : storageError,
      emailError: emailResult.sent ? undefined : emailResult.error,
    },
    { status: 201 },
  );
}
