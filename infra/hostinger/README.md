# EV8NT — Hostinger-First Production Deployment Guide

> **Approved Architecture (25 Dec 2026):** Launches EV8NT on existing **Hostinger KVM VPS + Hostinger SMTP + Cloudflare R2 + Open-Source (ClamAV, Tesseract, Piper TTS, MIT Local AI NSFW) + Google Gemini API (SQL-first)** with **ZERO AWS services required at launch**.
> **Future Scale-Out:** Complete AWS Mumbai (`ap-south-1`) Terraform IaC remains preserved separately in [`infra/terraform/ap-south-1/`](../terraform/ap-south-1/) — switch seamlessly via `EV8NT_CLOUD_PROFILE=aws` when subscriber scale exceeds VPS limits (~1,000–2,000+ paid subscribers).

## Step 1 — Validate Existing Hostinger Capacity
```bash
chmod +x validate-hostinger-capacity.sh
./validate-hostinger-capacity.sh
```
- **Confirm KVM VPS** (Shared Hosting cannot run Docker / NestJS / PostgreSQL 16).
- **Recommended:** **KVM 4** (`4 vCPU / 16 GB RAM / 200 GB NVMe`, Mumbai datacenter).
- **Tight minimum:** **KVM 2** (`2 vCPU / 8 GB RAM`) with 4 GB swap.

## Step 2 — Configure Environment & Secrets
```bash
cp .env.hostinger.example .env
# Fill in live secrets only after obtaining owner approval!
```

## Step 3 — Deploy Stack & Enable Off-Box R2 Backups
```bash
docker compose up -d --build
# Schedule daily encrypted PG16 backup to Cloudflare R2 at 03:00 UTC:
# 0 3 * * * /opt/ev8nt/infra/hostinger/backup-postgres-to-r2.sh >> /var/log/ev8nt-backup.log 2>&1
```

## Security & Operational Notes
- Put **Cloudflare Free DNS/WAF/DDoS** in front of `api.ev8nt.com` (Full Strict SSL).
- Keep `EV8NT_DEV_TESTING_MODE=false` and `EV8NT_STRICT_AUTH=true` in production.
- **ClamAV detects malware ONLY** — run a separate MIT/Apache local AI NSFW classifier (`LOCAL_NSFW_MODERATION_URL`, e.g., `Falconsai/nsfw_image_detection` ONNX) and avoid `AGPL-3.0` NudeNet!
- **Never send bulk subscriber campaigns through EV8NT's Hostinger mailbox** (strict `1,000–3,000/day` rolling limits; subscriber bulk sends use their own connected Google/M365/Meta accounts).
