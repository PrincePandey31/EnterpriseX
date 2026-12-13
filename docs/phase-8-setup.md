# Phase 8 setup and acceptance

Prerequisites: Phase 7, Node 22+, Docker Desktop, existing `.env.phase2` and service env files. No new dependencies, model downloads or migration changes. Keep public tunnels off during operational drills, use synthetic data only and retain sufficient free disk space for a small temporary seeded database. Do not delete Docker volumes.

```powershell
cd P:\EnterpriseX
npm run test:phase8
npm run test:unit:all
npm run typecheck
npm run security:check
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml up -d --wait
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml ps -a
npm run ops:integrity
npm run ops:incident-drill
npm run ops:integrity
npm run ops:backup
$backup = Get-ChildItem .\backups\*.dump | Sort-Object LastWriteTime -Descending | Select-Object -First 1
npm run ops:restore-check -- "$($backup.FullName)"
npm run ops:status
npm run ai:evaluate
```

If Phase 7 was installed but the API image has not been rebuilt since, run `docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml --parallel 1 build` first. Phase 8 alone does not require a rebuild. The host runner streams its code into the existing API container; it needs the Phase 7 AI module in that image. Each drill runs on a fresh `erp_drill_<16 hex digits>` database and exits nonzero on failure. Only the generated database is removed. The existing live DB is checked separately in a read-only snapshot. A failed check does not imply the data can safely be automatically repaired. If interrupted, inspect the exact temporary database name before manual cleanup; never drop `enterprisex`.

The output JSON is written to `artifacts/phase8/` (ignored by Git). Copy only reviewed count-only reports to `docs/evidence/phase-8/` if desired. Backups and credentials must never be committed. The drill does not change provider settings or send any live Gemini requests; worker retry logic is exercised directly rather than through live Redis. For live Redis and HTTP evidence use Phase 5 and 6 checks. For actual deployment use Phase 7 instructions; laptop tunnels are not independent cloud hosting. Rotate shared demo credentials before public access, and disable the tunnel after evaluation.
