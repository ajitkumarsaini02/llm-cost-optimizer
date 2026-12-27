import { optimizeWorkloadLines, rankTopModelsForWorkload } from "@/lib/cost-engine";
import type { PublicReportPayload } from "@/lib/lead-schemas";
import type { WorkloadLine } from "@/lib/schemas";
import {
  fetchPublicReportFromSupabase,
  saveLeadAndReportToSupabase,
} from "@/lib/supabase";

// Ephemeral in-memory fallback for local dev/tests when Supabase env vars are absent
const localReportCache = new Map<string, PublicReportPayload>();

export function buildPublicReportPayload(
  reportId: string,
  lines: readonly WorkloadLine[],
): PublicReportPayload {
  return {
    id: reportId,
    createdAt: new Date().toISOString(),
    lineCount: lines.length,
    summary: optimizeWorkloadLines(lines),
    top3Models: rankTopModelsForWorkload(lines, 3),
  };
}

export async function createAndStoreLeadReport(params: {
  email: string;
  companyName?: string;
  role?: string;
  monthlySpendBand?: string;
  lines: readonly WorkloadLine[];
}): Promise<{
  report: PublicReportPayload;
  persistedToSupabase: boolean;
  storageError?: string;
}> {
  const reportId = crypto.randomUUID();
  const report = buildPublicReportPayload(reportId, params.lines);

  const supabaseResult = await saveLeadAndReportToSupabase({
    id: reportId,
    email: params.email,
    company_name: params.companyName || null,
    role: params.role || null,
    monthly_spend_band: params.monthlySpendBand || null,
    report_payload: report,
  });

  if (!supabaseResult.saved) {
    localReportCache.set(reportId, report);
  }

  return {
    report,
    persistedToSupabase: supabaseResult.saved,
    storageError: supabaseResult.error,
  };
}

export async function getPublicReport(reportId: string): Promise<PublicReportPayload | null> {
  const fromSupabase = await fetchPublicReportFromSupabase(reportId);
  if (fromSupabase) return fromSupabase;
  return localReportCache.get(reportId) ?? null;
}

export function clearLocalReportCacheForTests(): void {
  localReportCache.clear();
}
