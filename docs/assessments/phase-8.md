# Assessment 15 — ERP incident simulation and capstone

| Requirement | Implementation / evidence |
|---|---|
| Ledger imbalance | Unbalanced posting rejected; transaction rolled back; read-only audit detects posted imbalance |
| Duplicate invoices | Same idempotency key replay and concurrent posting; duplicate with new key rejected |
| Stock valuation and inconsistent data | Inject negative stock and mismatched receipt state in temporary transaction; detect and roll back; sales cost reconciliation |
| Partial completion | Closed financial period prevents receipt posting after attempted stock writes; no receipt/stock survives; reopen and retry |
| Purchase-to-pay | Approve, receive, match invoice, post, simulate settlement; verify all invariants |
| AI incident | Deterministic provider failure and mock fallback; reject invented references; disabled AI; agent rejection and scope guard |
| Operational resilience | Sandbox outbox failure, bounded retries, requeue and duplicate prevention; Phase 7 backup and restore verification |
| Evidence | Actual JSON from `ops:incident-drill`, `ops:integrity`, CI, backup restore results, incident narrative, live demonstration |

Design choice: a fresh seeded database on the same local PostgreSQL server isolates mutations without a second container or model download. Production-like incident simulation is not a real outage. The audit is a focused reconciliation, not a certified accounting audit or full historical valuation replay. No live Redis outage, real payment, live model call or actual cloud failover is asserted. Test execution is pending until performed on the learner's machine.
