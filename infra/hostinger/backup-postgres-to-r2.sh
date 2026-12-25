#!/usr/bin/env bash
# Daily Encrypted PostgreSQL Backup -> Cloudflare R2 Off-Box Storage (Cron: 0 3 * * *)
# Requires: rclone configured with remote `r2:ev8nt-backups`, openssl, docker compose.
set -euo pipefail

STAMP=$(date -u +"%Y-%m-%d_%H%M")
OUT="/tmp/ev8nt_${STAMP}.sql.gz.enc"
BACKUP_KEY="${EV8NT_BACKUP_PASSPHRASE:?Set EV8NT_BACKUP_PASSPHRASE}"

docker compose -f /opt/ev8nt/infra/hostinger/docker-compose.yml exec -T postgres \
  pg_dump -U "${POSTGRES_USER:-ev8nt_admin}" "${POSTGRES_DB:-ev8nt_prod}" \
  | gzip -9 \
  | openssl enc -aes-256-cbc -salt -pbkdf2 -pass env:EV8NT_BACKUP_PASSPHRASE -out "${OUT}"

rclone copy "${OUT}" "r2:${R2_BACKUP_BUCKET:-ev8nt-prod-backups}/pg16/"
rm -f "${OUT}"

# Retain 30 days of encrypted off-box backups
rclone delete --min-age 30d "r2:${R2_BACKUP_BUCKET:-ev8nt-prod-backups}/pg16/"
echo "Backup uploaded & rotated: ${STAMP}"
