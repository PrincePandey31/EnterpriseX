# ERP incident response

1. Record time, affected workflow, correlation IDs from application logs, symptoms and scope. Restrict write access if transaction integrity is uncertain. Preserve logs and take a verified backup. Do not disable database constraints or rewrite a posted journal.
2. Run `npm run ops:integrity` and `npm run ops:status`. Check the service health endpoints and container logs. Reports contain aggregate counts, not tenant data; inspect individual records through authorized database access only.
3. Ledger imbalance: stop posting and investigate journal lines and posting guard. Correct through a reviewed reversal or compensating entry; never edit posted entries directly. Duplicate invoice: compare order, idempotency record and journal reference; do not replay with new keys blindly. Stock discrepancy: compare receipt or sale quantities, source-keyed stock movements, valuation and journal. Investigate partial completion using receipt/invoice/payment states and outbox events.
4. AI outage: keep ordinary ERP workflows available. Disable AI or enable the documented mock fallback; preserve approval boundaries. Repeated or unsafe proposals must be rejected. Do not bypass permissions. Inspect usage/error/fallback metrics and rotate leaked secrets. Restore a reviewed model/prompt configuration only after deterministic evaluation.
5. Integration failure: check retry attempts and outbox status. Confirm external outcome before requeueing; current integrations are sandbox only. Retry boundedly. Reconcile and verify before reopening writes.
6. Reproduce using `npm run ops:incident-drill` on the local demo stack; never inject failures into the live database. Record the actual results and regression evidence. Recheck live integrity and backup restoration before reopening service.

## Incident report template
- Incident ID, UTC time, environment and owner:
- Symptom, affected components and data scope:
- Detection evidence / correlation IDs (redacted):
- Root cause (observed, or hypothesis if unconfirmed):
- Containment, recovery and consistency verification:
- Regression test and result:
- Remaining risks and follow-up owner:

The automated drill simulates failures and records outcomes; the operator must complete the real root-cause and impact narrative. No live provider outage or external payment is induced.
