# EnterpriseX

EnterpriseX is an educational integrated ERP for finance, procurement, inventory, vendors, sales and reporting. It implements a purchase-to-pay and order-to-cash workflow using synthetic records, explicit authorization and PostgreSQL transactions. It also includes a read-only AI assistant and approval-controlled deterministic agent workflow.

## Stack and architecture

Next.js / TypeScript frontend, Express / Node.js backend, PostgreSQL with pgvector, Redis / BullMQ, Python FastAPI, Docker Compose, Nginx and GitHub Actions. PostgreSQL is the system of record. The Python service handles finance calculations and knowledge processing; the Express API enforces permissions and owns business writes. Mock AI is the default; Gemini is optional and requires valid credentials and quota. No local model is required.

```mermaid
flowchart TD
  B[Browser] --> G[Nginx gateway]
  G --> W[Next.js]
  G --> A[Express API]
  A --> P[(PostgreSQL + pgvector)]
  A --> F[FastAPI processing]
  F -. optional .-> M[Hosted embedding API]
  A -. optional .-> M
  Q[BullMQ worker] --> P
  Q --> R[(Redis)]
```

See `docs/architecture/phase7.md` for the database and service diagrams and `docs/assessments/` for design and evidence by phase.

## Modules

Finance, procurement, stock ledger, sales, vendors, executive reports, approval management, accounting journals, simulated payments, document and vendor/email sandbox integrations. The principal purchase-to-pay path is approve purchase → goods receipt → match vendor invoice → post accounting journal → simulated payment. Receipt, stock, journal and workflow state changes commit atomically within a stage. Duplicate requests use idempotency keys and unique constraints. Sales fulfillment uses moving weighted-average costing. Core workflows continue without AI.

## Getting started

Requirements: Node 22 or newer, Python and Git, Docker Desktop or Docker Engine with Compose. Configure the ignored `apps/backend/.env`, `services/erp-processing/.env` and `.env.phase2` using the setup documentation and environment examples. Use matching database passwords and internal service tokens. Never add actual env files to Git.

```powershell
npm ci
# Stop any database-only Compose stack before starting the full stack.
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml --parallel 1 build
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml up -d --wait
```

The migration service applies the four versioned migrations. To seed a **local synthetic** database only, configure the desired strong `DEMO_PASSWORD` before container creation, then run:

```powershell
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml exec -T -e NODE_ENV=development api node apps/backend/db/seed.js
```

The seed does not reset existing account passwords. Use localhost settings for local login; do not expose shared credentials publicly. See `docs/phase-2-setup.md` through `docs/phase-8-setup.md` for phase-specific setup and upgrades.

## Demo accounts

| Role | Email |
|---|---|
| Administrator | admin@enterprisex.example |
| Finance | finance@enterprisex.example |
| Procurement | procurement@enterprisex.example |
| Warehouse | warehouse@enterprisex.example |
| Sales | sales@enterprisex.example |
| Manager | manager@enterprisex.example |
| Separate organization admin | isolated@enterprisex.example |

Passwords are configured locally and must be communicated securely to the authorized reviewer. A publicly reachable demo must use unique, restricted credentials and synthetic data. Do not publish the shared local password or API keys in the repository.

## URLs

- Application: http://localhost:8080
- Health/readiness: http://localhost:8080/health and /ready
- API reference: http://localhost:8080/api-docs/
- OpenAPI: `docs/api/openapi.json`
- Postman: `docs/api/EnterpriseX.postman_collection.json`
- Public project URL: record the actually verified deployment URL in submission evidence.

## Testing and operations

```powershell
npm run test:unit:all
npm run typecheck
npm run build
npm run security:check
npm audit --audit-level=high
npm run ai:evaluate
npm run ops:integrity
npm run ops:incident-drill
npm run ops:backup
npm run ops:status
```

Run Python tests via the service virtual environment (`python -m pytest tests -q`). Database host tests need the Phase 2 database-only configuration and local port 5546; see Phase 6 instructions. GitHub Actions runs the integration pipeline against disposable data; local Playwright browser installation is optional. The incident drill creates and removes only a newly generated temporary database; run on a local synthetic stack. See `docs/phase-8-setup.md` for restore verification and `docs/runbooks/phase8-incident-response.md` for incident response.

## Deployment and security

Phase 7 includes a Caddy HTTPS configuration and local demo tunnel instructions. A laptop tunnel requires the laptop, Docker and tunnel to stay online. An independent cloud VM requires its own verified resources and DNS. Use a private database network, least-privilege access and protected secrets. Never commit backups, credentials or real business data. Confirm backup restore and CI before claiming deployment readiness.

## Assessment coverage and limitations

Eight development phases group the fifteen required assessments. See `docs/submission-checklist.md`. The implementation uses seeded orders and synthetic data; partial fulfillment and real payments are not supported. Email/vendor integrations are mock, the tool API is not a full MCP server, AI evaluations are deterministic, and hosted Gemini quality/availability must be independently verified. Tax calculations are configurable simulations rather than compliance advice. Monitoring is on demand. Not every response schema is fully typed. The incident drill is simulated and the audit checks selected invariants, not full accounting compliance. Live test results, cloud deployment, CI and evidence must be verified by the learner. This is an educational project, not a production-certified ERP.
