"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MODEL_PRICING_CATALOG } from "@/data/pricing";
import { INTAKE_MAX_CHARS, type InferredFieldKey, type IntakeExtraction } from "@/lib/intake-schemas";
import {
  QualityRequirementSchema,
  TaskTypeSchema,
  WorkloadListSchema,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/schemas";
import {
  DEFAULT_WORKLOAD_LINES,
  loadWorkloadLines,
  saveWorkloadLines,
} from "@/lib/workload-storage";

function createBlankLine(index: number): WorkloadLine {
  return {
    id: `line-${Date.now()}-${index}`,
    name: `Workload Line ${index}`,
    baselineModelId: MODEL_PRICING_CATALOG[0].id,
    requestsPerMonth: 10_000,
    avgInputTokensPerRequest: 1_000,
    avgOutputTokensPerRequest: 250,
    taskType: "chat",
    qualityRequirement: "good enough is fine",
    usage: {
      inputTokens: 10_000_000,
      cachedInputTokens: 0,
      outputTokens: 2_500_000,
    },
    options: {
      routedTrafficFraction: 0,
      cacheHitRate: 0,
      batchFraction: 0,
      applyCommitDiscount: false,
      commitDiscountRate: 0.2,
    },
  };
}

export function WorkloadForm() {
  const router = useRouter();
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_WORKLOAD_LINES);
  const [hydrated, setHydrated] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [intakeText, setIntakeText] = useState("");
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeStatus, setIntakeStatus] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);
  const [inferredByLineId, setInferredByLineId] = useState<Record<string, InferredFieldKey[]>>({});

  useEffect(() => {
    setLines(loadWorkloadLines());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveWorkloadLines(lines);
    }
  }, [lines, hydrated]);

  function updateLine(index: number, updater: (prev: WorkloadLine) => WorkloadLine) {
    setFormError(null);
    setLines((prev) => prev.map((line, i) => (i === index ? updater(line) : line)));
  }

  function updateVolume(
    index: number,
    patch: Partial<
      Pick<
        WorkloadLine,
        "requestsPerMonth" | "avgInputTokensPerRequest" | "avgOutputTokensPerRequest"
      >
    >,
  ) {
    updateLine(index, (prev) => {
      const requestsPerMonth = patch.requestsPerMonth ?? prev.requestsPerMonth;
      const avgInputTokensPerRequest =
        patch.avgInputTokensPerRequest ?? prev.avgInputTokensPerRequest;
      const avgOutputTokensPerRequest =
        patch.avgOutputTokensPerRequest ?? prev.avgOutputTokensPerRequest;

      return {
        ...prev,
        requestsPerMonth,
        avgInputTokensPerRequest,
        avgOutputTokensPerRequest,
        usage: {
          ...prev.usage,
          inputTokens: requestsPerMonth * avgInputTokensPerRequest,
          outputTokens: requestsPerMonth * avgOutputTokensPerRequest,
        },
      };
    });
  }

  function handleAddLine() {
    setFormError(null);
    setLines((prev) => [...prev, createBlankLine(prev.length + 1)]);
  }

  function handleRemoveLine(index: number) {
    if (lines.length <= 1) return;
    setFormError(null);
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  function handleReset() {
    setFormError(null);
    setInferredByLineId({});
    setLines(DEFAULT_WORKLOAD_LINES);
    saveWorkloadLines(DEFAULT_WORKLOAD_LINES);
  }

  async function handleIntakeParse() {
    setIntakeStatus(null);
    const trimmed = intakeText.trim();
    if (trimmed.length < 10) {
      setIntakeStatus({
        type: "error",
        message: "Please enter at least 10 characters, or use the manual form below.",
      });
      return;
    }

    setIntakeLoading(true);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const json = (await res.json()) as {
        extraction?: IntakeExtraction;
        error?: string;
      };

      if (!res.ok || !json.extraction) {
        setIntakeStatus({
          type: "error",
          message:
            json.error ??
            "Could not parse plain-English input. Please continue with the manual form below.",
        });
        return;
      }

      const ext = json.extraction;
      const newId = `line-intake-${Date.now()}`;
      const newLine: WorkloadLine = {
        id: newId,
        name: ext.name,
        baselineModelId: ext.baselineModelId,
        requestsPerMonth: ext.requestsPerMonth,
        avgInputTokensPerRequest: ext.avgInputTokensPerRequest,
        avgOutputTokensPerRequest: ext.avgOutputTokensPerRequest,
        taskType: ext.taskType,
        qualityRequirement: ext.qualityRequirement,
        usage: {
          inputTokens: ext.inputTokens,
          cachedInputTokens: ext.cachedInputTokens,
          outputTokens: ext.outputTokens,
        },
        options: {
          downgradeToModelId: ext.downgradeToModelId ?? undefined,
          routingTargetModelId: ext.routingTargetModelId ?? undefined,
          routedTrafficFraction: ext.routedTrafficFraction,
          cacheHitRate: ext.cacheHitRate,
          batchFraction: ext.batchFraction,
          applyCommitDiscount: ext.applyCommitDiscount,
          commitDiscountRate: 0.2,
        },
      };

      setLines((prev) => [...prev, newLine]);
      if (ext.inferredFields.length > 0) {
        setInferredByLineId((prev) => ({ ...prev, [newId]: ext.inferredFields }));
      }
      setIntakeText("");
      setIntakeStatus({
        type: "success",
        message:
          ext.inferredFields.length > 0
            ? `Added "${ext.name}". Fields marked "Inferred" were estimated—please review before calculating.`
            : `Added "${ext.name}" from your description.`,
      });
    } catch {
      setIntakeStatus({
        type: "error",
        message: "Network error reaching AI intake. Please use the manual form below.",
      });
    } finally {
      setIntakeLoading(false);
    }
  }

  function renderInferredBadge(lineId: string, field: InferredFieldKey) {
    if (!inferredByLineId[lineId]?.includes(field)) return null;
    return (
      <span className="ml-1.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
        Inferred
      </span>
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = WorkloadListSchema.safeParse(lines);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please fix invalid workload fields.");
      return;
    }
    saveWorkloadLines(parsed.data);
    router.push("/results");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <section
        aria-labelledby="plain-intake-heading"
        className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="plain-intake-heading" className="text-sm font-semibold text-indigo-950">
            Plain-English Intake (Optional)
          </h2>
          <span className="text-xs text-slate-600">
            {intakeText.length} / {INTAKE_MAX_CHARS} chars
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Describe a workload in plain English (e.g., &ldquo;40k chats a month on Claude Opus 5.6,
          long system prompt, plus a nightly job tagging 200k tickets&rdquo;) to pre-fill a line.
          Falls back to manual entry on error.
        </p>

        <div className="mt-3 space-y-2">
          <label htmlFor="plain-intake-text" className="sr-only">
            Plain-English workload description
          </label>
          <textarea
            id="plain-intake-text"
            rows={2}
            maxLength={INTAKE_MAX_CHARS}
            value={intakeText}
            onChange={(e) => setIntakeText(e.target.value)}
            placeholder="Describe your model, requests/month, prompt size, and task..."
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500"
          />
          <button
            type="button"
            onClick={handleIntakeParse}
            disabled={intakeLoading}
            className="rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {intakeLoading ? "Parsing..." : "Add Line from Description"}
          </button>
        </div>

        {intakeStatus && (
          <div
            role={intakeStatus.type === "error" ? "alert" : "status"}
            className={`mt-3 rounded-md border px-3 py-2 text-xs font-medium ${
              intakeStatus.type === "error"
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-emerald-300 bg-emerald-50 text-emerald-900"
            }`}
          >
            {intakeStatus.message}
          </div>
        )}
      </section>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {formError}
        </div>
      )}

      <div className="space-y-5">
        {lines.map((line, index) => {
          const linePrefix = `line-${index}`;

          return (
            <fieldset
              key={line.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
            >
              <legend className="px-2 text-sm font-semibold text-indigo-700">
                Workload #{index + 1}
              </legend>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor={`${linePrefix}-name`}
                    className="block text-sm font-medium text-slate-700"
                  >
                    Workload Name
                    {renderInferredBadge(line.id, "name")}
                  </label>
                  <input
                    id={`${linePrefix}-name`}
                    type="text"
                    required
                    value={line.name}
                    onChange={(e) =>
                      updateLine(index, (prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveLine(index)}
                  disabled={lines.length <= 1}
                  aria-label={`Remove ${line.name || `Workload ${index + 1}`}`}
                  className="mt-6 rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Remove
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label
                    htmlFor={`${linePrefix}-baseline`}
                    className="block text-sm font-medium text-slate-700"
                  >
                    Current Provider &amp; Model
                    {renderInferredBadge(line.id, "baselineModelId")}
                  </label>
                  <select
                    id={`${linePrefix}-baseline`}
                    value={line.baselineModelId}
                    onChange={(e) =>
                      updateLine(index, (prev) => ({ ...prev, baselineModelId: e.target.value }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs"
                  >
                    {MODEL_PRICING_CATALOG.map((model) => (
                      <option key={model.id} value={model.id}>
                        [{model.provider}] {model.displayName} (${model.inputPer1M}/${model.outputPer1M})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`${linePrefix}-task-type`}
                    className="block text-sm font-medium text-slate-700"
                  >
                    Task Type
                    {renderInferredBadge(line.id, "taskType")}
                  </label>
                  <select
                    id={`${linePrefix}-task-type`}
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(index, (prev) => ({
                        ...prev,
                        taskType: e.target.value as TaskType,
                      }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs"
                  >
                    {TaskTypeSchema.options.map((task) => (
                      <option key={task} value={task}>
                        {task}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`${linePrefix}-quality`}
                    className="block text-sm font-medium text-slate-700"
                  >
                    Quality Requirement
                    {renderInferredBadge(line.id, "qualityRequirement")}
                  </label>
                  <select
                    id={`${linePrefix}-quality`}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      updateLine(index, (prev) => ({
                        ...prev,
                        qualityRequirement: e.target.value as QualityRequirement,
                      }))
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs"
                  >
                    {QualityRequirementSchema.options.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor={`${linePrefix}-req-month`}
                    className="block text-sm font-medium text-slate-700"
                  >
                    Requests / Month
                    {renderInferredBadge(line.id, "requestsPerMonth")}
                  </label>
                  <input
                    id={`${linePrefix}-req-month`}
                    type="number"
                    min={0}
                    step={1000}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateVolume(index, {
                        requestsPerMonth: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${linePrefix}-avg-in`}
                    className="block text-sm font-medium text-slate-700"
                  >
                    Avg Input Tokens / Req
                    {renderInferredBadge(line.id, "avgInputTokensPerRequest")}
                  </label>
                  <input
                    id={`${linePrefix}-avg-in`}
                    type="number"
                    min={0}
                    step={100}
                    value={line.avgInputTokensPerRequest}
                    onChange={(e) =>
                      updateVolume(index, {
                        avgInputTokensPerRequest: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${linePrefix}-avg-out`}
                    className="block text-sm font-medium text-slate-700"
                  >
                    Avg Output Tokens / Req
                    {renderInferredBadge(line.id, "avgOutputTokensPerRequest")}
                  </label>
                  <input
                    id={`${linePrefix}-avg-out`}
                    type="number"
                    min={0}
                    step={50}
                    value={line.avgOutputTokensPerRequest}
                    onChange={(e) =>
                      updateVolume(index, {
                        avgOutputTokensPerRequest: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs"
                  />
                </div>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Monthly total:{" "}
                <span className="font-mono font-medium text-slate-700">
                  {(line.usage.inputTokens / 1_000_000).toFixed(2)}M
                </span>{" "}
                input tokens,{" "}
                <span className="font-mono font-medium text-slate-700">
                  {(line.usage.outputTokens / 1_000_000).toFixed(2)}M
                </span>{" "}
                output tokens
              </p>

              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Caching, Batch &amp; Optimization Levers
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label
                      htmlFor={`${linePrefix}-downgrade`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Downgrade Target
                    </label>
                    <select
                      id={`${linePrefix}-downgrade`}
                      value={line.options.downgradeToModelId ?? ""}
                      onChange={(e) =>
                        updateLine(index, (prev) => ({
                          ...prev,
                          options: {
                            ...prev.options,
                            downgradeToModelId: e.target.value || undefined,
                          },
                        }))
                      }
                      className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      <option value="">Auto (cheapest for tier)</option>
                      {MODEL_PRICING_CATALOG.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.displayName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`${linePrefix}-routing-model`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Route Easy Traffic To
                    </label>
                    <select
                      id={`${linePrefix}-routing-model`}
                      value={line.options.routingTargetModelId ?? ""}
                      onChange={(e) =>
                        updateLine(index, (prev) => ({
                          ...prev,
                          options: {
                            ...prev.options,
                            routingTargetModelId: e.target.value || undefined,
                          },
                        }))
                      }
                      className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      <option value="">None</option>
                      {MODEL_PRICING_CATALOG.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.displayName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`${linePrefix}-routing-pct`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Routed % (0–100)
                    </label>
                    <input
                      id={`${linePrefix}-routing-pct`}
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.options.routedTrafficFraction * 100)}
                      onChange={(e) =>
                        updateLine(index, (prev) => ({
                          ...prev,
                          options: {
                            ...prev.options,
                            routedTrafficFraction:
                              Math.min(100, Math.max(0, Number(e.target.value) || 0)) / 100,
                          },
                        }))
                      }
                      className="mt-1 block w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${linePrefix}-cache-pct`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Repeated Prefix % (Caching)
                    </label>
                    <input
                      id={`${linePrefix}-cache-pct`}
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.options.cacheHitRate * 100)}
                      onChange={(e) =>
                        updateLine(index, (prev) => ({
                          ...prev,
                          options: {
                            ...prev.options,
                            cacheHitRate:
                              Math.min(100, Math.max(0, Number(e.target.value) || 0)) / 100,
                          },
                        }))
                      }
                      className="mt-1 block w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${linePrefix}-batch-pct`}
                      className="block text-xs font-medium text-slate-700"
                    >
                      Can Wait 24h % (Batch)
                    </label>
                    <input
                      id={`${linePrefix}-batch-pct`}
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.options.batchFraction * 100)}
                      onChange={(e) =>
                        updateLine(index, (prev) => ({
                          ...prev,
                          options: {
                            ...prev.options,
                            batchFraction:
                              Math.min(100, Math.max(0, Number(e.target.value) || 0)) / 100,
                          },
                        }))
                      }
                      className="mt-1 block w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <input
                    id={`${linePrefix}-commit`}
                    type="checkbox"
                    checked={line.options.applyCommitDiscount}
                    onChange={(e) =>
                      updateLine(index, (prev) => ({
                        ...prev,
                        options: {
                          ...prev.options,
                          applyCommitDiscount: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor={`${linePrefix}-commit`} className="text-xs font-medium text-slate-700">
                    Include Meterline 20% committed-capacity discount on remaining spend
                  </label>
                </div>
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleAddLine}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs hover:bg-slate-100"
          >
            + Add Workload Line
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            Reset Defaults
          </button>
        </div>

        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Calculate &amp; View Results →
        </button>
      </div>
    </form>
  );
}
