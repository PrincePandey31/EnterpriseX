# Assessments 05 and 06 — Python finance processing and FastAPI business reporting

## Design
Express authenticates users, applies organization and branch/department/warehouse scopes, and aggregates PostgreSQL rows using indexed filters. It sends only scoped aggregates to FastAPI for deterministic reports. The Python service has no database access. Money uses integer minor units and basis points with half-up tax rounding. Financial calculators are simulations and cannot post a journal or payment. Reports measure invoice/purchase/sales document totals by status, not recognized revenue, cash flow or profit. Inventory measures warehouse-product groups by availability and is not valuation. Full accounting workflows come in Phase 4.

The AI pipeline normalizes whitespace and Unicode, chunks with overlap, computes a content digest, supports deterministic hash embeddings and optional Gemini embeddings, and validates dimensions. Hosted vectors are versioned separately from the existing 32-dimensional fixture index. The CLI reindexes synthetic seeded documents with digest-based idempotency, transactional replacement and stale/revoked checks. Retrieval filters authorization scope, active retention, document version and model version before ranking. No untrusted record can invoke tools. API failures fall back to fixture retrieval or a safe error; core business functions are not dependent on AI.

## Evidence and limits
- Python tests cover tax rounding, journal balance and invalid lines, reconciliation, authorization, report contracts, chunking, mock retrieval preparation and provider failure.
- Node tests cover scoped SQL construction, amount bounds, CSV, unauthorized retrieval and vector dimensions. These use fake DB query objects, not a running PostgreSQL database.
- Versioned synthetic sample dataset and a deterministic calculation benchmark are included.
- Service concurrency is bounded; provider calls have timeouts and bounded retries. Logs record path/status/duration, not prompt bodies. No live token/cost measurements or calibrated confidence scoring yet. Hosted embeddings and real PostgreSQL migrations are unverified here. The hosted ingestion CLI handles the seeded fixture corpus, not general document upload or durable worker queues. Live model quality evaluation, full metrics and deployment remain later phases.
- Record local migrations, API responses, dashboard screenshots, test output and provider evidence (if used). Do not claim an unverified test passed.
