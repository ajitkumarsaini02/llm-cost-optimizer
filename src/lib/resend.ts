export interface SendReportEmailParams {
  toEmail: string;
  reportUrl: string;
  baselineCostUsd: number;
  finalCostUsd: number;
  totalSavingsPct: number;
}

export async function sendReportEmailViaResend(
  params: SendReportEmailParams,
): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "onboarding@resend.dev";

  if (!apiKey) {
    return { sent: false, error: "Resend API key is not configured." };
  }

  const subject = `Your LLM Cost Optimization Report (${params.totalSavingsPct.toFixed(1)}% potential savings)`;
  const html = [
    `<p>Your deterministic LLM cost optimization report is ready.</p>`,
    `<ul>`,
    `<li><strong>Baseline Spend:</strong> $${params.baselineCostUsd.toFixed(2)}</li>`,
    `<li><strong>Optimized Spend:</strong> $${params.finalCostUsd.toFixed(2)}</li>`,
    `<li><strong>Estimated Savings:</strong> ${params.totalSavingsPct.toFixed(1)}%</li>`,
    `</ul>`,
    `<p><a href="${params.reportUrl}">View your shareable report</a> (no email or company name is exposed on the public URL).</p>`,
  ].join("");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [params.toEmail],
      subject,
      html,
    }),
    signal: AbortSignal.timeout(8_000),
  });

  if (!res.ok) {
    return { sent: false, error: `Resend API returned status ${res.status}.` };
  }

  return { sent: true };
}
