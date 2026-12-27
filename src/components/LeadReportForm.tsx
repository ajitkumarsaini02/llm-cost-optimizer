"use client";

import { useState } from "react";
import Link from "next/link";
import type { WorkloadLine } from "@/lib/schemas";

interface LeadReportFormProps {
  lines: WorkloadLine[];
  lowSavings?: boolean;
}

export function LeadReportForm({ lines, lowSavings = false }: LeadReportFormProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    reportPath: string;
    reportUrl: string;
    emailSent: boolean;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName: companyName || undefined,
          role: role || undefined,
          monthlySpendBand: monthlySpendBand || undefined,
          lines,
        }),
      });

      const json = (await res.json()) as {
        reportPath?: string;
        reportUrl?: string;
        emailSent?: boolean;
        error?: string;
      };

      if (!res.ok || !json.reportPath) {
        setError(json.error ?? "Failed to create shareable report.");
        return;
      }

      setResult({
        reportPath: json.reportPath,
        reportUrl: json.reportUrl ?? json.reportPath,
        emailSent: Boolean(json.emailSent),
      });
    } catch {
      setError("Network error while creating report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="share-report-heading"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <h2 id="share-report-heading" className="text-lg font-semibold text-slate-900">
        {lowSavings
          ? "Tell Me When Prices Drop for My Stack"
          : "Email & Save Shareable Report"}
      </h2>
      <p className="mt-1 text-xs text-slate-600">
        Receive a public report link via email. Your email and company name are stored privately and
        never shown on the public report URL.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="lead-email" className="block text-xs font-medium text-slate-700">
            Work Email *
          </label>
          <input
            id="lead-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="lead-company" className="block text-xs font-medium text-slate-700">
            Company Name (Optional)
          </label>
          <input
            id="lead-company"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Acme Corp"
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="lead-role" className="block text-xs font-medium text-slate-700">
            Role (Optional)
          </label>
          <input
            id="lead-role"
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="CTO / Eng Lead"
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="lead-spend" className="block text-xs font-medium text-slate-700">
            Monthly LLM Spend (Optional)
          </label>
          <select
            id="lead-spend"
            value={monthlySpendBand}
            onChange={(e) => setMonthlySpendBand(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">Select band</option>
            <option value="<$500">&lt;$500</option>
            <option value="$500–$2,000">$500–$2,000</option>
            <option value="$2,000–$10,000">$2,000–$10,000</option>
            <option value="$10,000+">$10,000+</option>
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? "Generating..." : "Create & Email Report"}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      {result && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
        >
          <p className="font-semibold">
            Report created!{" "}
            {result.emailSent
              ? "Email sent via Resend."
              : "Email delivery skipped (Resend not configured)."}
          </p>
          <p className="mt-1">
            Public link:{" "}
            <Link href={result.reportPath} className="font-mono underline">
              {result.reportUrl}
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}
