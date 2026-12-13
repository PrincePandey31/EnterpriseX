# EnterpriseX Phase 2 upgrade

Stop Phase 1 backend/frontend processes with Ctrl+C. Extract the archive. Run the installer using Windows PowerShell 5.1 or later. It checks Node with `node --version` instead of the Phase 1 quoting expression. It overlays only listed files, backs up replacements under `.phase-backups/`, preserves Git and existing API configuration, and generates local random secrets. If you customized Phase 1, inspect the backup/diff. Do not run against a later phase.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\Downloads\EnterpriseX-Phase-2\EnterpriseX-Phase-2\install.ps1" -Destination 'P:\EnterpriseX'
cd P:\EnterpriseX
docker compose --env-file .env.phase2 -f compose.phase2.yml up -d --wait
npm run db:migrate
npm run db:seed
npm run test:core
npm test
npm run test:db
npm run typecheck
npm run build
```

Docker Desktop must be running. The pgvector PostgreSQL image and database volume consume disk space; no Ollama or local AI model is used. If using an existing compatible PostgreSQL server, ensure pgvector is available, create a separate EnterpriseX database and change DATABASE_URL. Do not run the Compose command in that case. Port 5546 is deliberately different from previous projects. Docker Desktop's disk image location is controlled separately from P:\EnterpriseX. Keep the database volume and .env.phase2 together; do not delete either casually.

Run `Get-Content apps/backend/.env | Select-String '^DEMO_PASSWORD='` to obtain your local demo password. Accounts are admin, finance, procurement, warehouse, sales, manager @enterprisex.example, plus isolated@enterprisex.example for tenant testing. Seed does not overwrite existing credentials; rerunning with another password does not reset existing accounts. All records are synthetic. Do not expose publicly.

Start `npm run dev:api` and `npm run dev:web` in separate terminals. Open http://localhost:3000. If the frontend binds to a different port, set WEB_ORIGIN in backend .env accordingly and restart backend. Use the displayed Refresh session button to renew the 10-minute access token. The manager can approve PO-001 (INR 24,000) but not PO-002 (INR 60,000) due to the INR 50,000 limit. The approval is persisted, so demonstrate once or use a separate test database to reset. Sign out and sign in as other users to verify permission boundaries.

The project uses node-postgres parameterized queries and SQL migrations rather than Prisma to reduce local tooling. This is an implementation choice, not an assessment requirement. See docs/assessments/phase-2.md for scope and limitations. Phase 2 is not production-ready. Record actual local results before committing.
