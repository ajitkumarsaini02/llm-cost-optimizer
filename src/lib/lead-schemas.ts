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
    .min(1, "Company name is required.")
    .max(120, "Company name must be 120 characters or fewer."),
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
