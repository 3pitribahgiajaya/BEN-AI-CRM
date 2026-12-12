# BEN AI CRM — Cloudflare Free Migration Runbook

Status: Phase 0 inventory / preparation. The current Floot production app remains the source of truth and MUST remain online until explicit cutover approval.

## Production source (verified 2026-12-12)

- Current live URL: https://pipelineeast.floot.app
- Floot project ID: 0e2e5c5f-d107-4b04-9e5e-99d5c4fc312b
- Production release: 1797063634301424f401a-8343-4aaf-b362-126037e79f14
- Source inventory: 325 project files.
- Existing services: Floot-managed PostgreSQL and app-owned JWT/password authentication.
- Current data inventory: 28 public tables. Counts below are an inventory snapshot only; counts can change while production remains live.

| Table | Rows at inventory |
|---|---:|
| agent_conversations | 0 |
| agent_memories | 0 |
| agent_message_queue | 0 |
| agent_messages | 0 |
| agent_pending_approvals | 0 |
| app_audit_log | 22 |
| ben_ai_approval_requests | 0 |
| ben_ai_conversations | 8 |
| ben_ai_messages | 28 |
| conversation_memory_reads | 0 |
| login_attempts | 5 |
| market_alerts | 0 |
| market_leads | 0 |
| market_regulatory_updates | 0 |
| market_scans | 3 |
| password_reset_codes | 1 |
| sales_target_annual | 8 |
| sales_target_monthly | 96 |
| sales_target_national | 1 |
| sales_target_national_history | 1 |
| sales_target_national_monthly | 12 |
| sessions | 11 |
| standing_instructions | 0 |
| user_passwords | 3 |
| users | 3 |
| workflow_events | 2 |
| workflow_items | 2 |
| workflow_snapshots | 1 |

## Target architecture (free-tier-first)

- Cloudflare Workers + Static Assets: web UI and API in one Worker deployment.
- Cloudflare D1: SQLite-compatible target database, subject to schema conversion and migration tests.
- Cloudflare Cron Triggers: scheduled jobs; keep the schedule count within the Free account limit.
- GitHub Actions / Cloudflare Git integration: build and deploy from a dedicated migration branch.
- Secrets: set only through Cloudflare dashboard/secret store; never commit database credentials, JWT secrets, API keys, cookies, password material or customer personal data.

Free-plan ceilings are not unlimited. Current official Workers Free limits include 100,000 requests/day, 10 ms CPU per request, and five Cron Triggers per account. D1 Free includes 5 million rows read/day, 100,000 rows written/day and 5 GB total storage. Monitor usage and fail safely at quotas; do not promise uninterrupted service if a free quota is exceeded.


## Free AI allowance

Cloudflare Workers AI is available on Free with a published allocation of 10,000 Neurons/day. Choose a model that is explicitly available on Free, set a per-user and global budget, cap input/output tokens, cache repeatable research, and stop/fallback when the daily allowance is exhausted. Do not assume every model is free; some catalog models require a paid billing method. AI output must remain draft/recommendation-only.

## Migration invariants

1. Floot production remains live and unchanged during build, data mapping, and QA.
2. No destructive operation against Floot production.
3. Take a verified full backup/export before any data import or cutover.
4. Preserve all 28 tables, primary keys, foreign keys, indexes, unique constraints, enum semantics, timestamps, numeric precision, JSON payloads, audit history, user roles and password hashes where technically compatible.
5. Never copy live session tokens or active reset codes into a new auth system without an explicit security design. Revoke/expire sessions and require sign-in again at cutover if token compatibility cannot be proven. Keep password hashes only if algorithm/parameters are verified compatible.
6. Build an initial snapshot in a separate Cloudflare staging database. Production Floot continues to accept writes.
7. Test a final delta/snapshot process. At cutover, use a short maintenance/read-only window or a verified delta export to avoid losing writes made after the initial snapshot.
8. Do not enable two-way writes between the old and new databases unless conflict handling, idempotency and audit behavior are implemented and tested.
9. New deployment uses a temporary workers.dev URL first. Do not change DNS/custom domain or announce the new primary URL until acceptance tests pass.
10. Keep a rollback path: restore old DNS/app entry point to Floot and leave the Floot database intact.

## Functional acceptance matrix

- Authentication: login, logout, session expiry, password reset, disabled account rejection.
- Authorization: every role and server-side data-scope boundary; direct API calls must not bypass role checks.
- CRM: workflow create/read/update, ownership, status transitions, sampling/analysis, quotation, PKS reminders, operational schedule and audit log.
- Sales: national/monthly/PIC targets, forecast inputs, pipeline values clearly separated from realized revenue.
- Market Intelligence: source URLs and timestamps, factual vs estimated vs hypothesis labels, lead scoring caveats, saved scan history and regulatory source monitoring.
- AI: preserve draft/recommendation-only behavior; no automatic external customer contact, regulatory submission, contract issuance, payment or transaction.
- Data: compare per-table row counts, key checksums/sums, relationships, date/time and numeric precision.
- Mobile: responsive layout and file upload/download behavior.

## Current feature/code inventory to port

- 325 files in the current Floot app.
- Core pages include Command Center, CRM legacy workflow view, Market Intelligence, AI Agents, Virtual Office, Targets, National Targets, Users, Admin Control, Login and Live Chat.
- API groups include auth, admin, AI agents/approvals, market scanning/leads/dashboard, workflow snapshots, targets, virtual office and chat/supervisor endpoints.
- The app has 15 endpoints not currently called by an in-app page/component according to the source inventory. Audit these individually; preserve intentional external endpoints and do not blindly remove them.

## Current blocker / required account-side access

No Cloudflare account deployment or D1 database has been provisioned in this phase. The connected GitHub repository is available, but Cloudflare credentials/API token are not available to the migration process. The owner must connect the GitHub repository to Cloudflare or create the Worker/D1 resources in their Cloudflare account. Never ask for Cloudflare API tokens in chat; use Cloudflare's secret/settings UI.

## Next implementation sequence

A. Recover/verify the existing GitHub source tree and identify whether it is the canonical export of the live Floot project.
B. Generate a reproducible schema migration from PostgreSQL catalog metadata, including all constraints and indexes; convert to SQLite/D1 with explicit tests.
C. Create a sanitized staging dataset and migration script; then owner-approved secure full export/import for actual production rows.
D. Port backend endpoints and authentication to Workers; add server-side RBAC and audit logging before exposing any UI.
E. Port UI pages and run automated acceptance tests against staging.
F. Deploy to a temporary workers.dev URL, compare with live Floot, and run user acceptance.
G. Only after explicit user approval, perform final data sync and controlled cutover. Keep Floot available as rollback until the new service is stable.

Last updated: 2026-12-12.
