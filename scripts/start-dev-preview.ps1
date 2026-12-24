<#
  EV8NT Local Development Preview Launcher (Internal Preview Only)
  Starts:
    - Live NestJS REST API:         http://localhost:4000/v1/health
    - Marketplace, Workspace, SEO Microsite & Guest Companion: http://localhost:3000
    - Provider Governance Console:  http://localhost:3001
  Requires DATABASE_URL pointing to a local PostgreSQL 16 database (or set before running).
#>
param(
  [string]$DatabaseUrl = "postgresql://postgres:ev8nt_dev@127.0.0.1:5432/ev8nt_dev?schema=public"
)

$ErrorActionPreference = "Stop"
$env:DATABASE_URL = $DatabaseUrl

Write-Host "1/4 Pushing EV8NT PostgreSQL 16 Prisma schema..." -ForegroundColor Cyan
pnpm --filter @ev8nt/api exec prisma db push

Write-Host "2/4 Seeding safe DEVELOPMENT PREVIEW DATA..." -ForegroundColor Cyan
pnpm --filter @ev8nt/api seed:dev

Write-Host "3/4 Starting EV8NT API (4000), Marketplace/Workspace/Companion (3000), and Provider Console (3001)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:DATABASE_URL='$DatabaseUrl'; pnpm --filter @ev8nt/api dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "pnpm --filter @ev8nt/web-marketplace dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "pnpm --filter @ev8nt/web-provider-admin dev"

Write-Host "4/4 EV8NT Local Development Previews Launched:" -ForegroundColor Green
Write-Host "  - Marketplace Home:        http://localhost:3000/"
Write-Host "  - Business Microsite:      http://localhost:3000/businesses/grand-meridian-ballroom"
Write-Host "  - Interactive Workspace:   http://localhost:3000/workspace"
Write-Host "  - Guest Companion Pass:    http://localhost:3000/g/demo-guest-pass-riya"
Write-Host "  - Provider Admin Console:  http://localhost:3001/"
Write-Host "  - Live REST API Health:    http://localhost:4000/v1/health"
