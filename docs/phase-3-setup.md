# Phase 3 setup

Prerequisites: installed Phase 2, Python 3.10+ (3.11/3.12 recommended), Node 22+, Docker Desktop. Stop running frontend/backend before installing. From the extracted archive:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\Downloads\EnterpriseX-Phase-3\EnterpriseX-Phase-3\install.ps1" -Destination "P:\EnterpriseX"
cd P:\EnterpriseX
docker compose --env-file .env.phase2 -f compose.phase2.yml up -d --wait
npm run db:migrate
```

If the database is empty, run `npm run db:seed`. Existing credentials and data are preserved. Start three terminals:

```powershell
cd P:\EnterpriseX\services\erp-processing
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8015
```

```powershell
cd P:\EnterpriseX
npm run dev:api
```

```powershell
cd P:\EnterpriseX
npm run dev:web
```

Login at http://localhost:3000 with an existing Phase 2 account. The finance dashboard includes a tax calculator and CSV report; procurement, sales and inventory have scoped reports. The processing service is intentionally loopback-only and requires a shared secret for business endpoints. Express owns all database access. Health and readiness are public only on the loopback interface; readiness means configuration loaded, not a live provider test.

## Optional Gemini embeddings (synthetic data only)

Default mock mode requires no API key. To enable hosted retrieval, obtain a key from https://aistudio.google.com/apikey, select an available text embedding model supporting 768 dimensions, and update `services/erp-processing/.env` (keep existing PROCESSING_TOKEN):

```env
EMBED_PROVIDER=gemini
EMBED_MODEL=YOUR_AVAILABLE_EMBEDDING_MODEL_ID
EMBED_API_KEY=YOUR_KEY
```

Restart FastAPI. In `apps/backend/.env` set (replace model placeholder with the exact same model identifier):

```env
ALLOW_SYNTHETIC_HOSTED_INDEX=true
HOSTED_RETRIEVAL=true
HOSTED_EMBED_VERSION=gemini:YOUR_AVAILABLE_EMBEDDING_MODEL_ID:768:v1
```

Run `npm run ai:reindex` from the root while FastAPI is running. The command indexes the two seeded demo organizations only, in batches of at most 500 existing chunks, and skips matching version/digest rows on reruns. A failed chunk can be retried by rerunning. It does not ingest arbitrary real records. Restart Express after configuration changes. The assistant uses the original fixture index if hosted retrieval fails or no hosted matches exist. For live generated answers also configure the Phase 1/2 chat provider separately. Do not send confidential data, secrets or real ERP records to hosted providers. Use only synthetic demo questions and data. To disable, reset HOSTED_RETRIEVAL=false, ALLOW_SYNTHETIC_HOSTED_INDEX=false, EMBED_PROVIDER=mock and restart both services. No cost guarantee; provider availability, quota and model support vary.

## Tests

```powershell
cd P:\EnterpriseX\services\erp-processing
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe benchmark.py
cd P:\EnterpriseX
npm run test:phase3
npm run test:core
npm test
npm run test:db
npm run typecheck
npm run build
```
