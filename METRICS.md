# METRICS.md

## North Star & Funnel Metrics (Instrumentation Plan)
*Note: Baseline conversion rates are not yet measured pending production deployment.*

| Stage | Metric | Source / Event |
| :--- | :--- | :--- |
| **Activation** | % of `/` visitors who navigate to `/results` | Client navigation to `/results` |
| **Intake Adoption** | Plain-English intake attempts vs. manual-only sessions | `POST /api/intake` request count & `200` vs. `fallbackToManual` rate |
| **Lead Conversion** | % of `/results` sessions creating a shareable report | `POST /api/leads` (`201` responses) |
| **Email Delivery** | Resend delivery success rate | `emailSent: true` ratio in `POST /api/leads` |
| **Viral / Share Loop** | Unique views on `/reports/[id]` and OG image fetches | Server requests to `/reports/[id]` and `/reports/[id]/opengraph-image` |

## Reliability & Cost Guardrail Metrics
- **AI Intake Daily Spend**: Tracked against `DAILY_INTAKE_SPEND_CAP_USD` (`$1.00/day` default).
- **Rate-Limit Triggers**: `429` responses from `checkAndConsumeIpRateLimit`.
- **CI Quality Gate**: `100%` pass required on `npm run lint`, `npm run typecheck`, `npm test` (`14/14` tests), and `npm run build`.
