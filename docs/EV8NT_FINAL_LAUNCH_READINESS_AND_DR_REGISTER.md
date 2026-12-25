# EV8NT — Final Commercial Launch Readiness, Reconciliation & Disaster Recovery Register

> **Snapshot Date:** 25 Dec 2026 · **Branch:** `ev8nt-v2` · **Architecture:** Hostinger-First Launch (`EV8NT_CLOUD_PROFILE=hostinger`), AWS Mumbai Terraform Archived (`EV8NT_CLOUD_PROFILE=aws`).

## 1. Specification Traceability Reconciliation
| Artifact | Approved Target | Verified Actual | Verification Evidence |
|---|---:|---:|---|
| Product Domains | 6 | 6 | Live across API, Mobile, Marketplace Web & Provider Console |
| User Journeys | 123 | **123** | `node scripts/verify-journey-traceability.mjs` → Exact Match |
| Primary Journey Steps | 702 | **702** | `EV8NT_JOURNEY_TRACEABILITY.md` exact check |
| Conditional Branches | 260 | **260** | `EV8NT_JOURNEY_TRACEABILITY.md` exact check |
| Screen & Interaction States | 433 | **433 Accounted** | `EV8NT_433_SPECIMEN_ACCEPTANCE_REGISTER.md` (consolidated mobile modules + states) |
| Canonical Reports / Hubs | 136 / 37 | **136 / 37** | Live PG16 HTTP 200 (0 NaN, incl. `U06`, redacted CSV/XLS/PDF-HTML/JSON) |
| Internal REST Endpoints | 106 | **106 Decorated** | 13 controllers, 0 undecorated routes, 2 Provider Integration Health routes added |

## 2. Backup, Restoration, Disaster Recovery & Rollback Plan (Hostinger-First)
- **Daily Automated Encrypted Backup:** `infra/hostinger/backup-postgres-to-r2.sh` (`pg_dump | gzip -9 | openssl aes-256-cbc` → Cloudflare R2 off-box, 30-day retention).
- **Restore Drill Procedure (RTO < 30 min, RPO ≤ 24h):**
  1. Pull latest `.sql.gz.enc` from `r2:ev8nt-prod-backups/pg16/`
  2. Decrypt: `openssl enc -d -aes-256-cbc -pbkdf2 -pass env:EV8NT_BACKUP_PASSPHRASE -in dump.sql.gz.enc -out dump.sql.gz`
  3. Restore into clean isolated PG16 DB: `gunzip -c dump.sql.gz | psql "$TARGET_DB_URL"`
  4. Verify table count (`64` tables) & smoke-test `/v1/health` + `/v1/reports/M03/execute`.
- **Production Rollback Procedure (< 5 min):**
  - Pin previous Docker image tag in `docker-compose.yml` → `docker compose up -d --no-deps ev8nt-api`
  - All Prisma schema migrations are additive/reversible; keep pre-deploy DB snapshot before any schema push.

## 3. Security, Privacy & Dev-Mode Bypass Audit
- [x] `NODE_ENV=production` **aborts startup** if `EV8NT_DEV_TESTING_MODE=true` or `EV8NT_DEV_PREVIEW_SEED=true`.
- [x] `NODE_ENV=production` **aborts startup** if `JWT_ACCESS_SECRET` or `QR_SIGNING_SECRET` `<32` chars or contains `dev_`.
- [x] All `/dev/*` endpoints decorated `@DevOnlyRoute()` → HTTP `404` unconditionally in production.
- [x] Forged Bearer tokens → HTTP `401` unconditionally in ALL environments.
- [x] `x-ev8nt-user-id` mismatch vs verified session → HTTP `403` (anti-spoofing).
- [x] Cross-workspace event access → HTTP `403`/`404`.
- [x] Client-supplied media safety flags (`malwareClean`, `moderationSafe`) **ignored server-side**.
- [x] ClamAV malware scan separated from local AI content safety moderation.
- [x] Integration Health Dashboard masks all credential identifiers (zero raw secrets exposed).
- [x] `.env`, `.env.development`, `.env.staging`, `.env.production`, `*.pem`, `*.p8`, `*.jks`, `*.keystore` gitignored.

## 4. Genuine External Dependencies Blocking Commercial Launch
1. Existing Hostinger server tier verification (`./infra/hostinger/validate-hostinger-capacity.sh` — confirm KVM VPS).
2. Legal Counsel Policy Pack (`DEC-07`) & CA GST/SAC confirmation for `₹10` guest check-in fee (`DEC-03`).
3. 10 external API credentials (see `docs/EV8NT_Master_API_and_Third_Party_Integration_Register.xlsx` Sheet `08` & `docs/EV8NT_ENVIRONMENT_CONFIGURATION_REGISTER.xlsx`).
4. TRAI DLT (`~₹5,900`), Google Play (`$25`), Apple Developer (`$99/yr` + D-U-N-S + APNs `.p8`).
5. Physical device Maestro E2E sign-off & owner final visual/functional acceptance from ongoing APK testing.
