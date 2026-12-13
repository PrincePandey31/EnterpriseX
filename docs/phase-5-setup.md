# Phase 5 setup (Windows PowerShell)

Run the upgrade installer from the extracted package. It preserves existing environment files and migrations, backs up replaced files, and runs npm install with the project-local cache to update the lockfile for BullMQ. Stop local API, frontend and Python processes before building. Docker Desktop stores images and volumes in its own disk image (not necessarily P:); move its disk image using Docker Desktop settings if necessary, and do not delete volumes. Build stages need additional disk space and internet.

```powershell
cd P:\EnterpriseX
docker compose --env-file .env.phase2 -f compose.phase2.yml stop
# Same project and volume, no down -v.
docker compose --env-file .env.phase2 config --quiet
docker compose --env-file .env.phase2 --parallel 1 build
docker compose --env-file .env.phase2 up -d --wait
```

If migrate fails, inspect `docker compose --env-file .env.phase2 logs migrate`. Do not change prior SQL checksums. If demo data was never created: `docker compose --env-file .env.phase2 exec -T api node apps/backend/db/seed.js`. Open http://localhost:8080. Existing passwords are unchanged. Smoke: `powershell -ExecutionPolicy Bypass -File scripts/phase5/smoke.ps1`. The database is not published in container mode; use `docker compose --env-file .env.phase2 exec -T postgres psql -U enterprisex -d enterprisex` for SQL.

Create a new integration event by receiving an approved, not-yet-received PO or posting an invoice using the existing workflow. Worker auto-dispatches pending events. Inspect with:

```powershell
docker compose --env-file .env.phase2 exec -T postgres psql -U enterprisex -d enterprisex -c "SELECT org_id,id,kind,status,attempts FROM workflow_outbox ORDER BY created_at DESC LIMIT 10;"
docker compose --env-file .env.phase2 logs --tail 40 worker
```

Sandbox retry drill: set `$env:ERP_OUTBOX_SIMULATE_FAILURE='true'`, recreate worker, create a fresh synthetic event, observe PENDING attempts then FAILED. Disable failure and recreate worker; recover only the identified FAILED event via `docker compose --env-file .env.phase2 exec -T worker node apps/backend/db/retry-outbox.js ORG_UUID EVENT_UUID "sandbox recovery"`. Never requeue DELIVERED events. Redis unavailable leaves committed outbox rows in PostgreSQL; restarting Redis/worker resumes eligible rows. Real integration side effects would require receiver-side idempotency.

For hosted AI opt-in, set `$env:ERP_AI_PROVIDER='openai-compatible'`, `$env:ERP_EMBED_PROVIDER='gemini'` and `$env:ERP_HOSTED_RETRIEVAL='true'` only after correct backend and Python .env settings and hosted indexing verification. `ERP_AI_ENABLED=false` disables assistant; core workflow remains available. Recreate affected services. Mock is default. Never expose the development gateway publicly.

To return to host-mode tests, stop/remove the full stack without deleting volumes, then start only Phase 2 database with its original port mapping:

```powershell
docker compose --env-file .env.phase2 down
docker compose --env-file .env.phase2 -f compose.phase2.yml up -d --wait
npm run test:db
npm run test:workflow:db
```

Use `git check-ignore` for secret files, review staged changes, and push a feature branch. Configure branch protection/required reviews manually on GitHub. Create a release tag only after tests and smoke pass. No paid provider or local model downloads required.

For an automated live Redis/worker/database smoke test, run `docker compose --env-file .env.phase2 exec -T worker node apps/backend/db/worker-smoke.js`. This inserts one uniquely labeled EMAIL_MOCK event into the synthetic demo organization, waits for delivery and checks a single audit event; it retains the fixture as evidence. No real email or financial record is created. Run with failure simulation disabled.
