# EnterpriseX — Integrated ERP

Current development: Phase 2 of 8. This is a synthetic, local assessment implementation. No real payments or financial data.

## Run Phase 2

See [setup instructions](docs/phase-2-setup.md) and [assessment notes](docs/assessments/phase-2.md). Start PostgreSQL with `docker compose --env-file .env.phase2 -f compose.phase2.yml up -d --wait`, then `npm run db:migrate` and `npm run db:seed`. Start `npm run dev:api` and `npm run dev:web` in separate terminals. Open http://localhost:3000. Use seeded accounts and the generated local demo password in backend `.env`.

The previous demo role header is no longer accepted. Access uses JWT, rotating refresh sessions and database-backed scopes. PostgreSQL stores business data; pgvector retrieval currently uses fixture embeddings. Core workflows do not need a hosted LLM.

Run `npm run test:core`, `npm test`, `npm run test:db`, `npm run typecheck`, `npm run build`. Never commit environment files, credentials or private data.

## Phase 1 historical notes

The following describes the original Phase 1 prototype, not the current authentication or setup.

# EnterpriseX

EnterpriseX is an educational ERP platform for connected procurement, finance, inventory, sales, vendor management and approvals. Phase 1 establishes the local user interface and modular read-only API. It uses synthetic fixtures; no actual purchase, stock or accounting transaction is posted yet.

## Prerequisites

Windows PowerShell, Git, Node.js 22+ and npm. No Docker, database, Python, Ollama or model downloads are required for this phase. The frontend uses Next.js, TypeScript, Tailwind CSS and TanStack Query. The backend uses Express, Zod, Helmet and a rate-limited provider interface.

## Local setup

From the project root, copy `apps/backend/.env.example` to `apps/backend/.env` and `apps/frontend/.env.example` to `apps/frontend/.env.local` if not already created. Run `npm install --cache .npm-cache`. The installer already performs these steps unless dependencies were skipped. Keep `.env` files private.

In separate terminals run `npm run dev:api` and `npm run dev:web`. Open http://localhost:3000. API health: http://127.0.0.1:5000/health. If a port is occupied, stop only the process you recognize or change both backend PORT and frontend API_ORIGIN (for the frontend port, use `npm exec -w @enterprisex/frontend -- next dev -p 3001`). Restart after changing config.

## Demo roles

Select a role in the UI header. Administrator, finance officer, procurement officer, warehouse operator, sales user and manager see different modules. This is intentionally a local demonstration: `x-demo-role` is a caller-selected header, not authentication. Production is blocked by the backend. Real JWT, tenancy, scoped authorization and persisted users arrive in Phase 2. Do not expose Phase 1 through tunnels or public hosting.

## AI assistant

Mock mode is the default, free, deterministic, and ignores question semantics while summarizing authorized fixture records. It is not a live AI result. The assistant uses progressive NDJSON responses, cancellation, session-only history, source references and feedback metadata. Feedback correction text is intentionally not retained; only its presence is logged. Hosted mode is optional: obtain a Gemini API key in Google AI Studio and select an available model supporting the OpenAI-compatible chat completions API and JSON responses. In `apps/backend/.env` set `AI_PROVIDER=openai-compatible`, `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`, `AI_MODEL=<available model ID>`, `AI_API_KEY=<your key>`. Restart API. Quotas and pricing depend on provider. No local model. Use synthetic records only. Set `AI_ENABLED=false` to disable AI without disabling modules. Provider errors surface as safe status messages. Do not put secrets in prompts. No unrestricted tool execution is implemented in Phase 1.

## Verification

Run `npm run test:core`, `npm test`, `npm run typecheck`, `npm run build`. Run `npm audit` and inspect findings before changing dependencies; do not blindly force upgrades. Commit the generated package-lock.json. Record actual test results in `docs/evidence/phase-1/`. See assessment notes for remaining work.

## API

`GET /health`, `GET /ready`, `GET /api/v1/modules`, `GET /api/v1/modules/:module`, `POST /api/v1/ai/ask`, `POST /api/v1/ai/feedback`. Module/AI requests require `x-demo-role` (local only). Ask body: `{ "module": "inventory", "question": "Summarize stock" }`. Successful ask returns NDJSON events: status, then answer (or error). Metadata is appended to ignored `apps/backend/.data/ai-events.jsonl`; raw questions, corrections and secrets are not logged. Request IDs correlate responses and events. Feedback is not bound to authenticated user identity until Phase 2.

## Status

Phase 1 scaffold only. Financial processing, database, authentication, transactional workflows, retrieval, agent checkpoints, CI/CD, deployment and incident tests are deferred. Do not present fixtures as completed ERP transactions or mock responses as live model output.

## Phase 3: Finance processing and analytics

Phase 3 adds the private FastAPI service on port 8015, read-only scoped reports, CSV exports, tax/journal/reconciliation simulation and optional Gemini retrieval. See [setup](docs/phase-3-setup.md) and [assessment evidence](docs/assessments/phase-3.md). The existing ERP remains operational when this service is unavailable. No Ollama or downloaded models are needed.
