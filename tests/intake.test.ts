import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/intake/route";
import {
  checkAndConsumeIpRateLimit,
  checkDailySpendCap,
  recordIntakeSpend,
  resetIntakeGuardsForTests,
} from "@/lib/intake-guards";
import { parseAndValidateIntakeJson } from "@/lib/intake-prompt";
import { INTAKE_MAX_CHARS, IntakeRequestSchema } from "@/lib/intake-schemas";

describe("Plain-English intake validation, guards, and fallback", () => {
  afterEach(() => {
    resetIntakeGuardsForTests();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("1. validates valid LLM JSON and preserves inferredFields", () => {
    const raw = JSON.stringify({
      name: "Support Summarizer",
      baselineModelId: "claude-opus-5-6",
      inputTokens: 5_000_000,
      cachedInputTokens: 0,
      outputTokens: 1_000_000,
      downgradeToModelId: "claude-sonnet-5-6",
      routingTargetModelId: null,
      routedTrafficFraction: 0,
      cacheHitRate: 0.5,
      batchFraction: 0.25,
      applyCommitDiscount: false,
      inferredFields: ["name", "outputTokens"],
    });

    const parsed = parseAndValidateIntakeJson(raw);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.inferredFields).toEqual(["name", "outputTokens"]);
      expect(parsed.data.baselineModelId).toBe("claude-opus-5-6");
    }
  });

  it("2. rejects malformed LLM JSON, unknown model IDs, and cachedInputTokens > inputTokens", () => {
    expect(parseAndValidateIntakeJson("{not valid json").success).toBe(false);

    const unknownModel = parseAndValidateIntakeJson(
      JSON.stringify({
        name: "Test",
        baselineModelId: "non-existent-model",
        inputTokens: 1000,
        outputTokens: 500,
      }),
    );
    expect(unknownModel.success).toBe(false);

    const invalidCache = parseAndValidateIntakeJson(
      JSON.stringify({
        name: "Test",
        baselineModelId: "gpt-4.1-2025-04-14",
        inputTokens: 1000,
        cachedInputTokens: 2000,
        outputTokens: 500,
      }),
    );
    expect(invalidCache.success).toBe(false);
  });

  it("3. enforces input length limits", () => {
    expect(IntakeRequestSchema.safeParse({ text: "short" }).success).toBe(
      false,
    );
    expect(
      IntakeRequestSchema.safeParse({ text: "a".repeat(INTAKE_MAX_CHARS + 1) })
        .success,
    ).toBe(false);
    expect(
      IntakeRequestSchema.safeParse({ text: "10M input tokens on gpt-4.1" })
        .success,
    ).toBe(true);
  });

  it("4. enforces IP rate limit and daily spend cap", () => {
    for (let i = 0; i < 10; i++) {
      expect(checkAndConsumeIpRateLimit("203.0.113.5", 1000).allowed).toBe(
        true,
      );
    }
    const blocked = checkAndConsumeIpRateLimit("203.0.113.5", 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    recordIntakeSpend(0.999);
    const capCheck = checkDailySpendCap(0.005);
    expect(capCheck.allowed).toBe(false);
  });

  it("5. falls back to manual form when API key is missing or upstream times out", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    const reqMissingKey = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.1",
      },
      body: JSON.stringify({
        text: "10M input tokens and 2M output tokens on gpt-4o",
      }),
    });
    const resMissing = await POST(reqMissingKey);
    expect(resMissing.status).toBe(503);
    const bodyMissing = (await resMissing.json()) as {
      fallbackToManual: boolean;
    };
    expect(bodyMissing.fallbackToManual).toBe(true);

    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      Object.assign(new Error("Timed out"), { name: "TimeoutError" }),
    );
    const reqTimeout = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.2",
      },
      body: JSON.stringify({
        text: "10M input tokens and 2M output tokens on gpt-4o",
      }),
    });
    const resTimeout = await POST(reqTimeout);
    expect(resTimeout.status).toBe(504);
    const bodyTimeout = (await resTimeout.json()) as {
      fallbackToManual: boolean;
    };
    expect(bodyTimeout.fallbackToManual).toBe(true);
  });

  it("6. supports Gemini API key for plain-English intake extraction", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");
    vi.stubEnv("OPENAI_API_KEY", "");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      name: "Ticket Classifier",
                      baselineModelId: "gpt-4.1-2025-04-14",
                      requestsPerMonth: 50_000,
                      avgInputTokensPerRequest: 400,
                      avgOutputTokensPerRequest: 50,
                      taskType: "classification/extraction",
                      qualityRequirement: "cheapest that works",
                      inputTokens: 20_000_000,
                      cachedInputTokens: 0,
                      outputTokens: 2_500_000,
                      inferredFields: ["avgInputTokensPerRequest", "avgOutputTokensPerRequest"],
                    }),
                  },
                ],
              },
            },
          ],
          usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 150 },
        }),
        { status: 200 },
      ),
    );

    const req = new Request("http://localhost/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.9" },
      body: JSON.stringify({ text: "50k tickets a month on GPT-4.1 for classification" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      extraction: { name: string; baselineModelId: string };
      fallbackToManual: boolean;
    };
    expect(body.fallbackToManual).toBe(false);
    expect(body.extraction.name).toBe("Ticket Classifier");
    expect(body.extraction.baselineModelId).toBe("gpt-4.1-2025-04-14");
  });
});
