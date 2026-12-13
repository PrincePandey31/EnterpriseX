# Phase 7 setup (Windows / local)

Run from P:\EnterpriseX. Stop local development servers; ensure Docker Desktop is running and sufficient space is available. The installer adds no npm dependencies and leaves CI fixes, database migrations and secrets intact. Existing local package-lock.json is required.

```powershell
npm run test:phase7
npm run test:unit:all
npm run typecheck
npm run build
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml config --quiet
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml --parallel 1 build
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml up -d --wait
```

If old phase2-only database is running, stop its Compose configuration first; do not remove volumes. Seed only if needed with `docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml exec -T api node apps/backend/db/seed.js` in development mode. Existing seed does not reset decisions or passwords. Browse http://localhost:8080 and http://localhost:8080/api-docs/.

```powershell
npm run ops:status
npm run ops:backup
$backup = Get-ChildItem .\backups\*.dump | Sort-Object LastWriteTime -Descending | Select-Object -First 1
npm run ops:restore-check -- "$($backup.FullName)"
```

Backup creates a custom PostgreSQL archive and SHA-256 sidecar. Binary transfer uses Docker cp, not PowerShell redirection. The restore drill creates and drops only a random temporary database in the same container. Allow additional disk space roughly equal to the restored database size; do not run with low storage. Verify the report and preserve backup off-host, encrypted and access-controlled; never commit backups. The archive contains password hashes and records. The database is authoritative; Redis can be reconstructed from pending outbox rows. Save configuration/secrets separately and securely. Recovery to a live replacement database is an operator-reviewed process; see runbook.

The status command checks readiness and aggregate 24-hour AI audit counts, average latency, reported tokens, fallback count, outbox status and agent states; threshold warnings exit nonzero. Tokens are unavailable if provider omits usage. It does not provide real currency cost, percentiles, historical dashboards or continuous alert delivery; schedule externally if needed. Retrieval fallback is logged, not aggregated. Do not expose status via HTTP. Logs rotate (3 x 5MB per configured container). No new migration.

## Public demonstration (Tailscale Funnel, laptop must stay on)

Use a free-eligible Tailscale account and installed client. Only synthetic data, and never publish the same credentials you use elsewhere. Inspect `tailscale funnel status` first; select an unused supported HTTPS port (443, 8443 or 10000). If 443 is free, get the DNS name, configure secure cookies and restart API/stack before exposing it:

```powershell
$dns = (tailscale status --json | ConvertFrom-Json).Self.DNSName.TrimEnd('.')
$env:ERP_WEB_ORIGIN = "https://$dns"
$env:ERP_SECURE_COOKIES = 'true'
$env:ERP_NODE_ENV = 'production'
$env:ERP_AI_PROVIDER = 'mock'
$env:ERP_EMBED_PROVIDER = 'mock'
$env:ERP_HOSTED_RETRIEVAL = 'false'
$env:ERP_OUTBOX_SIMULATE_FAILURE = 'false'
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml up -d --wait
tailscale funnel --bg --https=443 8080
tailscale funnel status
```

For 8443/10000, include `:8443`/`:10000` in ERP_WEB_ORIGIN and use the matching `--https` flag. Check HTTPS /health, /ready, login and /api-docs/ from another device. Keep laptop, Docker and Tailscale online. Secure cookies require HTTPS; local HTTP login may no longer work. Stop public access with `tailscale funnel --https=443 off` (or chosen port). Restore local config in the same terminal by removing the ERP_* variables above and running compose up again. Do not reset all tunnels if other projects use them. This is a temporary public demo, not the required always-on cloud deployment.

## Cloud VM (Linux, domain and VM required)

Provision Linux VM with enough RAM/storage for Docker and builds; cloud credits may be limited. Verify pricing before provisioning. Install Git/Docker Compose using official instructions, clone the repo, configure DNS A record, allow inbound TCP 80/443 and restrict SSH. Do not publish PostgreSQL/Redis. Copy only protected configuration files to the VM, not credentials in Git. Use random unique secrets and rotate the exposed Gemini key. Local `.env.phase2` uses ERP_DB_PASSWORD; backend `.env` requires JWT_SECRET, PROCESSING_TOKEN and demo password for initial synthetic seed; Python `.env` requires matching PROCESSING_TOKEN. See existing phase docs. Files chmod 600. For a fresh database, first start base stack in private development mode and seed synthetic data using container command above; then switch to TLS. Do not seed in production mode. Do not use real financial data. Set `ERP_PUBLIC_DOMAIN` to your owned DNS hostname, no scheme or path.

```bash
export ERP_PUBLIC_DOMAIN=your-owned-domain.example
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml -f compose.tls.yml config --quiet
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml -f compose.tls.yml --parallel 1 build
docker compose --env-file .env.phase2 -f compose.yml -f compose.phase7.yml -f compose.tls.yml up -d --wait
```
Caddy provisions TLS if DNS and firewall are correct. Keep using the same Compose project/volumes. Verify URL externally. Backups, restore drill, status, TLS and deployment logs are evidence. For rollback, disable AI first and redeploy the prior reviewed version; never undo applied SQL blindly. Secure the VM; no provider charges or domain availability guaranteed. No deployment has been performed by this package.

References: https://caddyserver.com/docs/automatic-https ; https://tailscale.com/docs/reference/tailscale-cli/funnel
