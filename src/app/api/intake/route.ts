import { NextResponse } from "next/server";
import { getModelPricing } from "@/data/pricing";
import { calculateModelCostUsd } from "@/lib/cost-engine";
import {
  checkAndConsumeIpRateLimit,
  checkDailySpendCap,
  recordIntakeSpend,
} from "@/lib/intake-guards";
import {
  buildIntakeSystemPrompt,
  INTAKE_LLM_MODEL_ID,
  parseAndValidateIntakeJson,
} from "@/lib/intake-prompt";
import { IntakeRequestSchema } from "@/lib/intake-schemas";

const INTAKE_TIMEOUT_MS = 8_000;
const ESTIMATED_MAX_REQUEST_USD = 0.005;
const GEMINI_INTAKE_MODEL_ID = "gemini-2.0-flash";

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

async function callGeminiIntake(apiKey: string, userText: string) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_INTAKE_MODEL_ID}:generateContent`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildIntakeSystemPrompt() }],
      },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
  });

  if (!response.ok) {
    return { ok: false as const, status: response.status };
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };

  const model = getModelPricing(GEMINI_INTAKE_MODEL_ID);
  const spend = calculateModelCostUsd(model, {
    inputTokens: payload.usageMetadata?.promptTokenCount ?? 1000,
    cachedInputTokens: 0,
    outputTokens: payload.usageMetadata?.candidatesTokenCount ?? 400,
  });
  recordIntakeSpend(spend);

  return {
    ok: true as const,
    content: payload.candidates?.[0]?.content?.parts?.[0]?.text,
  };
}

async function callOpenAiIntake(apiKey: string, userText: string) {
  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: INTAKE_LLM_MODEL_ID,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildIntakeSystemPrompt() },
        { role: "user", content: userText },
      ],
    }),
    signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
  });

  if (!response.ok) {
    return { ok: false as const, status: response.status };
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  const model = getModelPricing(INTAKE_LLM_MODEL_ID);
  const spend = calculateModelCostUsd(model, {
    inputTokens: payload.usage?.prompt_tokens ?? 1000,
    cachedInputTokens: 0,
    outputTokens: payload.usage?.completion_tokens ?? 400,
  });
  recordIntakeSpend(spend);

  return {
    ok: true as const,
    content: payload.choices?.[0]?.message?.content,
  };
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkAndConsumeIpRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many intake requests from this IP. Please use the manual form.",
        fallbackToManual: true,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", fallbackToManual: true },
      { status: 400 },
    );
  }

  const parsedReq = IntakeRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json(
      {
        error: parsedReq.error.issues[0]?.message ?? "Invalid input.",
        fallbackToManual: false,
      },
      { status: 400 },
    );
  }

  const spendCheck = checkDailySpendCap(ESTIMATED_MAX_REQUEST_USD);
  if (!spendCheck.allowed) {
    return NextResponse.json(
      {
        error: "Daily AI intake spend cap reached. Please continue with the manual form.",
        fallbackToManual: true,
      },
      { status: 429 },
    );
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    return NextResponse.json(
      {
        error: "AI intake is not configured on this server. Please use the manual form below.",
        fallbackToManual: true,
      },
      { status: 503 },
    );
  }

  try {
    const llmResult = geminiKey
      ? await callGeminiIntake(geminiKey, parsedReq.data.text)
      : await callOpenAiIntake(openaiKey!, parsedReq.data.text);

    if (!llmResult.ok) {
      return NextResponse.json(
        {
          error: `Upstream AI service returned ${llmResult.status}. Falling back to manual form.`,
          fallbackToManual: true,
        },
        { status: 502 },
      );
    }

    if (!llmResult.content) {
      return NextResponse.json(
        {
          error: "Empty response from AI intake. Please use the manual form.",
          fallbackToManual: true,
        },
        { status: 422 },
      );
    }

    const validated = parseAndValidateIntakeJson(llmResult.content);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: `AI output failed validation (${validated.error}). Please use the manual form.`,
          fallbackToManual: true,
        },
        { status: 422 },
      );
    }

    return NextResponse.json({
      extraction: validated.data,
      fallbackToManual: false,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "AI intake timed out. Please use the manual form below."
          : "AI intake failed unexpectedly. Please use the manual form below.",
        fallbackToManual: true,
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
