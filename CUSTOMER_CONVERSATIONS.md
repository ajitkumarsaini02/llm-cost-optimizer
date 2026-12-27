# CUSTOMER_CONVERSATIONS.md

> **Status**: No live customer interviews have been conducted yet in this build cycle. Below is the structured discovery script and hypothesis log prepared for Round 1 user validation (no fabricated quotes).

## Target Personas to Interview
1. **AI Startup Tech Lead**: Manages 2–5 production LLM endpoints (chat, extraction, classification) and tracks monthly OpenAI/Anthropic bills.
2. **FinOps / Engineering Manager**: Needs defensible savings projections (without double-counting) to justify engineering time on caching or batching.

## Discovery Questions
1. *Current Workflow*: "How do you currently estimate monthly LLM costs before shipping a new feature or switching models?"
2. *Pain Point*: "When you look at provider discounts (caching, batch, model downgrade), how do you combine them without overestimating savings?"
3. *Sharing & Buy-In*: "Who else needs to see a cost breakdown before you approve a model migration, and what format do they prefer?"
4. *Intake Preference*: "Would you rather paste a plain-English description of your traffic or fill in exact token counts?"

## Hypotheses to Validate
- **H1**: Teams overestimate combined savings when they add caching % + batch % + downgrade % naively instead of using a sequential waterfall.
- **H2**: Sharing an anonymized `/reports/[id]` link (without exposing company name or email) reduces friction when forwarding estimates to stakeholders.
