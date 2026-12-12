# BEN AI CRM — Cloudflare Account Setup Checklist

Status: account-link preparation only. Do not deploy a Worker from this repository yet: the application source/build manifest has not been exported and validated.

## Safety rules
- Keep https://pipelineeast.floot.app live as production source of truth.
- Do not delete, pause, rename, or change the Floot project/database.
- Do not run a production migration or point users to Cloudflare yet.
- Never paste API tokens, passwords, JWT secrets, database URLs, or customer data into chat or Git.
- Use Cloudflare dashboard's GitHub authorization flow and dashboard Secret/Environment Variable controls.

## Step A — authorize GitHub in Cloudflare
1. Sign in to the Cloudflare dashboard.
2. Open **Workers & Pages**.
3. Choose **Create application** only after the source scaffold is ready. For now, use the dashboard's Git integration / GitHub connection prompt if available to authorize the GitHub account.
4. Approve the Cloudflare GitHub App only for the repository `3pitribahgiajaya/BEN-AI-CRM`, if the GitHub permission screen offers repository selection.
5. Return to Cloudflare and confirm the repository is visible. Do not choose Save and Deploy yet.

Official guide: https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/

## Step B — report the connection status
Send only a non-secret status in chat:
- "GitHub connected" or "GitHub not connected"
- Whether repository `3pitribahgiajaya/BEN-AI-CRM` appears in Cloudflare
- Whether Cloudflare asks for a Worker name or build settings

Never send screenshots that expose account IDs, tokens, secret values, billing details, or private customer data.

## Step C — after source scaffold is ready
The deployment configuration will specify the exact build command, output directory, Worker name, D1 binding, and migration branch. These values must come from the actual exported source, not guesses. Create a separate staging Worker and D1 database first. Use a staging-only dataset, validate login/roles/CRM/workflows/quotations/unit conversions/market intelligence/AI approval gates, and verify rollback before any production cutover.

## Free-tier guardrails
Cloudflare Free quotas are finite. Workers currently have a 100,000 requests/day limit and 10 ms CPU time per request; D1 Free has 5 million rows read/day, 100,000 rows written/day, and 5 GB total storage. Exceeding D1 daily limits can cause queries to fail until reset. Implement usage monitoring, indexes, caching, and safe AI fallbacks before launch.

Sources:
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/reference/faq/
