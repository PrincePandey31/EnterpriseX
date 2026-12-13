# Phase 6 — quality gates and end-to-end verification

Assessments 11 and 12. GitHub Actions runs unit/API/UI/Python tests, TypeScript, production build, deterministic AI evaluation, npm and Python vulnerability audits and a tracked-file credential heuristic. A separate dependent job builds Docker images, starts an isolated stack, seeds synthetic data, verifies migration replay, runs DB tests, API concurrent invoice posting, worker smoke and Chromium browser checks. Only the CI runner removes its disposable volumes. No publishing or production deployment is configured (Phase 7).

## Evaluation contract
The golden dataset is versioned. All 14 deterministic cases must pass (100% threshold), including authorization, citation ID validation, bounded retry, structured output, mock summaries and agent transitions. Existing API tests exercise prompt injection; database tests exercise actual tenant/role retrieval and revoked documents. The fixture fetch is intercepted; no Gemini calls or cost are incurred. Case latency is local test runtime, not model latency. Conflicting records are preserved in fixture output; semantic conflict resolution is not established. For live model evaluation, manually review each response for evidence relevance, factual consistency, refusals, tool permission, and whether uncertainty is disclosed (score 0–2 each; any unauthorized disclosure or action fails). Never send real data or keys. Record live results separately if available.

## Evidence
Use Actions artifacts and logs, local test output and `artifacts/phase6/ai-evaluation.json`. Do not claim hosted model quality, passing CI, vulnerability-free status or cloud deployment until verified. Security scans are heuristic, not proof of absence. High vulnerability audit findings block CI; update affected dependencies deliberately and retest. The Python audit is against installed versions; pinning/hashes remain a future hardening task. Browser tests do not write business records, but create/revoke demo sessions. Live mutation tests only run with disposable CI flags and must never be pointed at real data.

## Rollback
Revert the Phase 6 commit through a reviewed PR; no schema changes are included. Keep the prior package-lock and evaluation dataset history. Configure branch protection to require `quality` and `integration` checks once the workflow has run.
