import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as submitLead } from "@/app/api/leads/route";
import { generateMetadata } from "@/app/reports/[id]/page";
import { clearLocalReportCacheForTests, getPublicReport } from "@/lib/report-store";
import type { WorkloadLine } from "@/lib/schemas";

const SAMPLE_LINES: WorkloadLine[] = [
  {
    id: "line-1",
    name: "Support Chat",
    baselineModelId: "claude-opus-5-6",
    requestsPerMonth: 1000,
    avgInputTokensPerRequest: 1000,
    avgOutputTokensPerRequest: 500,
    taskType: "chat",
    qualityRequirement: "good enough is fine",
    usage: { inputTokens: 1_000_000, cachedInputTokens: 0, outputTokens: 500_000 },
    options: {
      downgradeToModelId: "claude-sonnet-5-6",
      routedTrafficFraction: 0,
      cacheHitRate: 0.5,
      batchFraction: 0,
      applyCommitDiscount: false,
      commitDiscountRate: 0.2,
    },
  },
];

describe("Supabase lead storage, Resend email, and public report privacy", () => {
  afterEach(() => {
    clearLocalReportCacheForTests();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("1. stores lead in Supabase, sends Resend email with report link, and strips email/companyName from public report", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role");
    vi.stubEnv("RESEND_API_KEY", "test-resend-key");
    vi.stubEnv("RESEND_FROM_EMAIL", "reports@example.com");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://optimizer.example.com");

    const supabaseBodies: Record<string, unknown>[] = [];
    const resendBodies: Record<string, unknown>[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.startsWith("https://example.supabase.co/rest/v1/leads") && init?.method === "POST") {
        supabaseBodies.push(JSON.parse(String(init.body)) as Record<string, unknown>);
        return new Response(null, { status: 201 });
      }
      if (url === "https://api.resend.com/emails") {
        resendBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        return new Response(JSON.stringify({ id: "email_123" }), { status: 200 });
      }
      if (url.startsWith("https://example.supabase.co/rest/v1/leads?id=eq.")) {
        return new Response(
          JSON.stringify([
            {
              report_payload: supabaseBodies[0]?.report_payload,
            },
          ]),
          { status: 200 },
        );
      }
      return new Response("Not found", { status: 404 });
    });

    const req = new Request("https://optimizer.example.com/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "secret-user@acme.com",
        companyName: "Secret Acme Corp",
        lines: SAMPLE_LINES,
      }),
    });

    const res = await submitLead(req);
    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      reportId: string;
      reportPath: string;
      reportUrl: string;
      persistedToSupabase: boolean;
      emailSent: boolean;
    };

    expect(json.persistedToSupabase).toBe(true);
    expect(json.emailSent).toBe(true);
    expect(json.reportUrl).toBe(`https://optimizer.example.com/reports/${json.reportId}`);

    // Verify Resend email includes the public report link
    expect(resendBodies).toHaveLength(1);
    expect(String(resendBodies[0]?.html)).toContain(json.reportUrl);

    // Verify public report payload & metadata contain ZERO email or company name
    const publicReport = await getPublicReport(json.reportId);
    expect(publicReport).not.toBeNull();
    const serialized = JSON.stringify(publicReport);
    expect(serialized).not.toContain("secret-user@acme.com");
    expect(serialized).not.toContain("Secret Acme Corp");

    const metadata = await generateMetadata({ params: Promise.resolve({ id: json.reportId }) });
    const metaSerialized = JSON.stringify(metadata);
    expect(metaSerialized).not.toContain("secret-user@acme.com");
    expect(metaSerialized).not.toContain("Secret Acme Corp");
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("2. rejects invalid email or empty company name", async () => {
    const req = new Request("http://localhost/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "not-an-email",
        companyName: "",
        lines: SAMPLE_LINES,
      }),
    });

    const res = await submitLead(req);
    expect(res.status).toBe(400);
  });
});
