# AGENTS.md

## Tech Stack
- **Framework**: Next.js (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **Testing**: Vitest

## Core Engineering Rules
1. **Deterministic Cost Math**: All cost, token, and savings calculations must be 100% deterministic. Never use an LLM to compute or estimate numbers.
2. **No Invented Data**: Never invent model prices, rate limits, latency numbers, or benchmarks. Only use verified, cited, or explicitly user-provided values.
3. **No Secrets in Code**: Never hardcode API keys, tokens, credentials, or secrets in source files. Use environment variables (`.env.local`, excluded from git).
4. **Small Steps & Clear Explanations**: Work in small, verifiable increments and explain each change clearly before or alongside making it.
5. **No Unrequested Coding**: Wait for plan approval before writing application code.
