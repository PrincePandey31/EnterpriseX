# EnterpriseX Phase 4

Stop old frontend/backend processes, extract this archive, then run the bundled `install.ps1` with `-Destination P:\EnterpriseX`. No new dependencies. Existing database, Python files and environment secrets are not replaced. Replaced source files are backed up under `.phase-backups`.

From the project root:

```powershell
docker compose --env-file .env.phase2 -f compose.phase2.yml up -d --wait
npm run db:migrate
npm run test:phase4
npm run test:workflow:db
npm run test:db
npm run typecheck
npm run build
```

If demo data was never seeded, run `npm run db:seed` before database tests. Existing order states are not reset. The migration is additive and intentionally refuses duplicate receipts/invoices if inconsistent old data exists. Never edit checksums or delete data to force a migration. If migration reports modified 001/002, restore the exact original applied bytes first.

Run Python FastAPI on 8015, Express on 5000, Next on 3000 as before. Login and open ERP operations. Demo payment, email and vendor integration only. See `docs/assessments/phase-4.md` for walkthrough and limitations.
