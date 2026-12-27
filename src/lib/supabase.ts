import type { PublicReportPayload } from "@/lib/lead-schemas";

interface SupabaseLeadInsert {
  id: string;
  email: string;
  company_name?: string | null;
  role?: string | null;
  monthly_spend_band?: string | null;
  report_payload: PublicReportPayload;
}

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return { url: url.replace(/\/+$/, ""), serviceKey };
}

export async function saveLeadAndReportToSupabase(
  record: SupabaseLeadInsert,
): Promise<{ saved: boolean; error?: string }> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return { saved: false, error: "Supabase environment variables are not configured." };
  }

  const res = await fetch(`${cfg.url}/rest/v1/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify(record),
    signal: AbortSignal.timeout(8_000),
  });

  if (!res.ok) {
    return { saved: false, error: `Supabase insert failed with status ${res.status}.` };
  }

  return { saved: true };
}

/**
 * Fetch ONLY the anonymized `report_payload` column—never `email` or `company_name`.
 */
export async function fetchPublicReportFromSupabase(
  reportId: string,
): Promise<PublicReportPayload | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const encodedId = encodeURIComponent(reportId);
  const res = await fetch(
    `${cfg.url}/rest/v1/leads?id=eq.${encodedId}&select=report_payload&limit=1`,
    {
      method: "GET",
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    },
  );

  if (!res.ok) return null;

  const rows = (await res.json()) as Array<{ report_payload?: PublicReportPayload }>;
  return rows[0]?.report_payload ?? null;
}
