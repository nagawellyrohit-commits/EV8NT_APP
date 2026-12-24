# EV8NT v2 — Unified Industry Marketplace & Business Management Platform

Owned by **Storytellers Branding and Advertising Pvt. Ltd.**

> **Discover businesses through EV8NT. Connect with businesses through EV8NT. Manage your business through EV8NT.**

## Repository Governance (`DEC-02`)
- **`main` branch & tag `legacy/bnz-one-flutter`:** Preserved untouched containing the historical BNZ ONE Flutter prototype.
- **`ev8nt-v2` branch:** Modular TypeScript monorepo implementing the approved EV8NT product specifications across Figma Files 01, 02, 03, and 04.

## Monorepo Architecture
- `apps/api` — NestJS REST API + Prisma PostgreSQL 16 + 5-Layer Server-Side Operational Permission Gate + Provider-Independent Integration Adapters.
- `apps/web-marketplace` — Next.js 15 SEO-indexable Public Marketplace, Business Microsites & Zero-Install Guest Companion Portal (`/g/[token]`).
- `apps/web-provider-admin` — Next.js 15 Dedicated Desktop Provider Administration Web Console.
- `apps/mobile` — Expo React Native (iOS & Android) Marketplace + Workspace + Offline Camera QR Scanner + 2D/3D Venue Planner + Theme Studio.
- `packages/design-tokens` — Exact 34 File 03 semantic variables (5 palettes × Light/Dark + Status), DM Sans scale, Theme Studio safety overrides, and DEC-01 navigation.
- `packages/contracts` — Authoritative commercial tariffs, 5-layer permission evaluator, PR01 pricing, GST-07 seat concealment, SCAN-05 continuity, MOB-04 6-month passport check, and LIC-01 copy gate.
- `packages/venue-engine` — Ported & regression-tested 2D venue geometry, stage clearance, cabaret/sofa/theatre auto-layout, 4-column XLSX bulk allocation validator, and Basic 3D Top View projection.
- `packages/report-specs` — Programmatic registry of all **136 canonical reports** (`UI06-V16`) and **37 report hubs**.
- `docs/` — Complete 16-file EV8NT engineering, traceability, and owner registration documentation suite.

## Local Development
```bash
docker compose up -d
pnpm install
pnpm typecheck
pnpm test
pnpm build
```
