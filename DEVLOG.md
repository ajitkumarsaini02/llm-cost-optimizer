# DEVLOG.md

## Session Summary (`2026-12-24`)
- **Goal**: Build an end-to-end, deterministic LLM cost optimizer with Next.js App Router, strict TypeScript, Zod validation, and Vitest coverage.
- **Key Engineering Decisions**:
  1. **Sequential Waterfall Math**: Applied levers in order (`downgrade -> routing -> caching -> batch -> commit`) on remaining spend rather than summing independent percentages, guaranteeing `finalCost >= 0` and zero double-counting.
  2. **Zero External Charting Dependencies**: Built `<LeverChart />` using semantic HTML/CSS bars and `role="img"` + `aria-label` for fast static builds and mobile responsiveness.
  3. **Fetch-Based Integrations**: Used native `fetch` with `AbortSignal.timeout(8000)` for OpenAI, Supabase REST, and Resend APIs to keep bundle size small and unit testing straightforward via `vi.spyOn(globalThis, "fetch")`.
  4. **Privacy Boundary**: `PublicReportPayload` excludes `email` and `companyName` at the type and query level (`select=report_payload`).
