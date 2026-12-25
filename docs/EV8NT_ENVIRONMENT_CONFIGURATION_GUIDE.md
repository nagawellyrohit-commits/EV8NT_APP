# EV8NT — Centralised Environment Configuration, Locations & Activation Guide

> **Single Authoritative Source Rule:** One root environment file per deployment environment. All duplicate templates (including `infra/hostinger/.env.hostinger.example`) have been removed. `infra/hostinger/docker-compose.yml` consumes the root file directly via `${EV8NT_ENV_FILE:-../../.env.production}`.

## 1. Authoritative File Locations
| Environment | Template (Committed, No Secrets) | Active File (Gitignored, `chmod 600`) |
|---|---|---|
| **Master Reference (All 91 Keys)** | `.env.example` | — |
| **Development** | `.env.development.example` | `.env.development` |
| **Staging** | `.env.staging.example` | `.env.staging` |
| **Production** | `.env.production.example` | `.env.production` |

> **Client Allowlist (Strict):** Only `EXPO_PUBLIC_API_URL`, `NEXT_PUBLIC_API_URL`, `EXPO_PUBLIC_WEB_URL`, `NEXT_PUBLIC_WEB_URL`, `EXPO_PUBLIC_MEDIA_URL`, `NEXT_PUBLIC_MEDIA_URL`, `EXPO_PUBLIC_SUPPORT_EMAIL`, `EXPO_PUBLIC_SUPPORT_PHONE_E164`, and `EXPO_PUBLIC_PLATFORM_WHATSAPP_E164` may ever be injected into Mobile/Web bundles.

## 2. Local Setup & Validation Commands
```bash
# 1. Safely generate .env.<env> with fresh 64-hex random secrets (NEVER overwrites existing files!)
pnpm env:init --env=development
pnpm env:init --env=staging
pnpm env:init --env=production

# 2. Validate missing, invalid, conflicting, or leaked keys (NEVER prints secret values!)
pnpm env:validate --env=development
pnpm env:validate --env=staging
pnpm env:validate --env=production
```

## 3. Restart vs. Rebuild Matrix (Zero Source-Code Changes Required!)
| Config Change | Required Action | Source Code Edit? |
|---|---|---|
| API keys, webhooks, SMTP creds, Gemini key, R2 keys, `EV8NT_ENABLE_LIVE_*` flags | **API Service Restart** (`docker compose up -d --no-deps ev8nt-api`) | **NO** |
| Platform mobile/WhatsApp/support emails, `EV8NT_MASTER_ADMIN_MOBILES`, `REDIS_URL` | **API Service Restart** | **NO** |
| `JWT_ACCESS_SECRET` / `QR_SIGNING_SECRET` | **API Restart** *(invalidates active sessions / personal QRs — plan rotation!)* | **NO** |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_WEB_URL` / `NEXT_PUBLIC_MEDIA_URL` | **Next.js Web Rebuild** (`pnpm build`) | **NO** |
| `EXPO_PUBLIC_API_URL` / `EXPO_PUBLIC_SUPPORT_*` | **Mobile APK/IPA Rebuild** (embedded at Metro bundle time) | **NO** |
| PostgreSQL / Redis / ClamAV container port or image changes | **Docker Compose Restart** (`docker compose up -d`) | **NO** |

## 4. Future Live API Activation Sequence (Hostinger Production VPS)
```bash
cd /opt/ev8nt
pnpm env:init --env=production
chmod 600 .env.production
# Edit .env.production with live credentials, then validate:
pnpm env:validate --env=production
# Start/reload stack:
docker compose -f infra/hostinger/docker-compose.yml up -d --no-deps ev8nt-api
# Open Provider Admin Console -> Integration Health -> click "Test Connection"
# (Runs real non-chargeable auth/HEAD/zPING/SELECT 1 checks — zero paid transactions!)
```
