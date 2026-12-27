import { z } from "zod";
import { WorkloadListSchema } from "@/lib/schemas";
import type {
  MultiLineOptimizationSummary,
  RankedModelOption,
} from "@/lib/cost-engine";

export const LeadSubmissionSchema = z.object({
  email: z.string().trim().email("Please enter a valid work email address."),
  companyName: z
    .string()
    .trim()
    .max(120, "Company name must be 120 characters or fewer.")
    .optional(),
  role: z.string().trim().max(80).optional(),
  monthlySpendBand: z
    .enum(["<$500", "$500–$2,000", "$2,000–$10,000", "$10,000+"])
    .optional(),
  lines: WorkloadListSchema,
});
export type LeadSubmission = z.infer<typeof LeadSubmissionSchema>;

export interface PublicReportPayload {
  id: string;
  createdAt: string;
  lineCount: number;
  summary: MultiLineOptimizationSummary;
  top3Models: RankedModelOption[];
}
