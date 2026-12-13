# Phase 4 — ERP workflows and integrations (assessments 07 and 08)

## Implementation

- Purchase approval stays in Phase 2, including the manager limit. An approved full receipt creates stock and a balanced accrual journal in one PostgreSQL transaction. Invoice matching checks purchase lines against receipt quantities and the supplied invoice total. Invoice posting reclassifies the receipt accrual; full simulated payment settles accounts payable.
- Confirmed sales are fulfilled from the assigned warehouse. A moving weighted average uses integer minor-unit values with rounding at issue; consuming the last unit consumes the exact remaining value. Sales invoice and simulated collection post to receivables and cash. No tax is automatically posted.
- Financial entries are immutable under existing migration 001 guards. Stock locks are acquired in sorted product order; order and invoice row locks, unique constraints and idempotency keys prevent duplicate posting. A failure rolls back the current stage; earlier successful stages remain valid and can be resumed. No destructive ledger rollback is offered.
- Agent orchestration is a bounded deterministic state machine: inspect → validate → checkpoint → human decision → receive or reject/fail. The proposed line prices and quantities are checked again; the human operator has to be authorized for that warehouse. A failed tool action rolls back to a savepoint, then records a failure checkpoint. The existing AI assistant remains available separately; the deterministic workflow does not rely on Gemini. Two allowlisted REST tools expose JSON Schema contracts (`inspect_purchase`, `propose_receipt`); this is not a full MCP transport server.
- Integrations: transactional outbox for mock email/vendor dispatch, explicit retries with exponential delays capped at three attempts, local synthetic text storage with deduplication, CSV validation preview and scoped journal export. All network integrations are simulated. No real emails or payments are sent. Export limit: 1,000 journal lines, not a complete financial statement.

## Demonstration

1. Sign in as manager; approve PO-001 on Approvals (or use an already approved order). PO-002 is over the manager limit. Admin can approve within their own limit.
2. Sign in as warehouse; open ERP operations; plan a receipt. Confirm the proposal and verify stock value increases. Repeating the same agent decision cannot create a second receipt. For a direct manual receipt use Receive goods instead.
3. Sign in as finance; match invoice against PO-001. Try a deliberately wrong amount first, then the exact value of 2400000 paise. Use a unique invoice reference such as INV-PO-001. Post and simulate payment.
4. Sign in as warehouse; fulfill SO-001. If there is insufficient stock the operation must reject. Finance posts the existing pending INV-001 for SO-001, then simulates collection.
5. Open the integration sandbox; simulate one failed dispatch, wait for its retry deadline, and dispatch successfully. Try invalid CSV then valid CSV; preview does not write accounting data. Save synthetic text and download the scoped journal export.
6. Run `npm run test:phase4` and `npm run test:workflow:db`. The latter uses dedicated temporary records inside an outer rollback transaction, including the posting and agent paths. Start PostgreSQL, migrate and seed first. Do not run it against production data.

## Limits and evidence

Existing seed stock has no opening accounting journal, so reports cannot be interpreted as a complete balanced real-world inventory subledger. This phase operates on seeded orders; full purchase/sales creation, partial fulfillment, tax posting, returns, multi-currency, actual payment networks, full MCP transport and external email/document providers are not included. The agent uses deterministic tools, not an LLM-selected plan; the separate Phase 1–3 assistant can still use Gemini or mock mode. Actual cross-module integration, Windows installer, UI build and concurrent multi-connection stress tests require local verification; Phase 6 will extend concurrency and browser testing. Keep test output and screenshots under `docs/evidence/phase-4/` without secrets.
