#!/usr/bin/env bash
# EV8NT Pre-Deployment Hostinger VPS Capacity Validator
# Run directly on your existing Hostinger server BEFORE deploying EV8NT!
set -euo pipefail

echo "=== EV8NT Hostinger Capacity Audit ==="
CPUS=$(nproc || echo 0)
RAM_MB=$(free -m | awk '/^Mem:/{print $2}' || echo 0)
DISK_GB=$(df -BG / | awk 'NR==2{gsub("G","",$4); print $4}' || echo 0)

echo "vCPUs:          ${CPUS}"
echo "Total RAM:      ${RAM_MB} MB"
echo "Free Disk (/):  ${DISK_GB} GB"

# Check virtualization (VPS vs Shared Hosting)
if command -v docker >/dev/null 2>&1; then
  echo "Docker:         INSTALLED ($(docker --version))"
else
  echo "Docker:         MISSING — WARNING: Hostinger Shared Hosting cannot run EV8NT! Confirm KVM VPS."
fi

if command -v tesseract >/dev/null 2>&1; then
  echo "Tesseract OCR:  INSTALLED ($(tesseract --version | head -n1))"
else
  echo "Tesseract OCR:  NOT INSTALLED (install: apt install -y tesseract-ocr)"
fi

if [ "${RAM_MB}" -ge 15000 ]; then
  echo "VERDICT:        READY — KVM 4+ tier (16 GB+ RAM) comfortably runs PG16 + API + Redis + ClamAV + Local AI."
elif [ "${RAM_MB}" -ge 7500 ]; then
  echo "VERDICT:        TIGHT — KVM 2 tier (8 GB RAM). Add 4 GB swap & run lightweight ClamAV signatures."
else
  echo "VERDICT:        UPGRADE REQUIRED — Minimum 8 GB RAM (16 GB recommended) for full self-hosted stack."
fi

if [ "${DISK_GB}" -lt 30 ]; then
  echo "DISK WARNING:   <30 GB free. Offload ALL media & backups to Cloudflare R2 (10 GB free, \$0 egress)."
fi
