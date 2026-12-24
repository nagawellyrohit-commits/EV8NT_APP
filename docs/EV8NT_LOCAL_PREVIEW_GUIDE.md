# EV8NT — Local Development Preview & Testing Guide

> **Notice:** Internal development preview only. All accounts and records seeded by `seed-dev-preview.ts` are clearly marked **DEVELOPMENT PREVIEW DATA**. Zero paid external providers are active and zero production deployment has occurred.

---

## 01. Preview Surface URLs (Once Started)

| Application | Local URL | What You Can Test |
|---|---|---|
| **Public Industry Marketplace** | `http://localhost:3000/` | Marketplace-first public Home (no login), expandable/collapsible category icons, live PostgreSQL search, PR01 `Above ₹X` filter, Save/Compare, Enquiries Visitor Count-Only Gate, Live 5-Palette Light/Dark Theme Studio, Ask EV8NT. |
| **Public Business Microsite (SEO)** | `http://localhost:3000/businesses/grand-meridian-ballroom` | Verified business microsite hydrated from PostgreSQL, PR01 service listings, zero native ratings (`BC02`). |
| **Interactive Business Workspace** | `http://localhost:3000/workspace` | Permanent bottom-right `Marketplace` switch (`DEC-01`), Interactive 2D Venue Planner + Synchronized Basic 3D Top View (`@ev8nt/venue-engine`), High-Contrast Offline QR Scanner (`SCAN-04` dedupe + opaque safety override), Live Events/Tasks/Assigner Approval, Travel & Accommodation, Inventory & Hospitality F&B, WhatsApp Meta Template 403 Gate & Email Campaigns, Live All-136 Canonical SQL Report Runner (including `U06`) with CSV/Excel/PDF-HTML/JSON exports. |
| **Zero-Install Guest Companion** | `http://localhost:3000/g/demo-guest-pass-riya` | Zero-install personal web pass, opaque high-contrast QR surface, host-controlled seat & room concealment (`GST-07`), named activity itinerary. |
| **Provider Administration Web Console** | `http://localhost:3001/` | Master Admin (Hiren Jhaveri) Governance Console, live PostgreSQL report execution across all 136 reports (`P01–P30`, `M01–M12`, `MP01–MP06`, `W01–W12`, `E01–E60`, `V01–V04`, `U01–U06`, `G01–G06`), multi-format redacted exports, commercial tariffs, audited Exceptional Access shield. |
| **Live NestJS REST API** | `http://localhost:4000/v1/health` | Live REST API connected to PostgreSQL 16 (dev preview helper returns HTTP 404 when `NODE_ENV=production`). |
| **Native Android Standalone APK** | `releases/ev8nt-dev-preview-android.apk` | Signed standalone Android 15 (API 35) APK (`Expo SDK 52`, `React Native 0.76.6`, Hermes bytecode embedded) with all 12 native screens, real hardware `expo-camera` QR scanning, offline queue dedupe, and Theme Studio. |
| **Native iOS Development / TestFlight Build** | `apps/mobile/eas.json` (`development` / `preview` profiles) | Ready for EAS Cloud Build (`eas build --platform ios --profile preview`) or macOS Xcode build (`iOS 15.1+`, bundle ID `asia.thestorytellers.ev8nt`). Requires Apple Developer / Expo account sign-in (Windows host cannot compile signed `.ipa` locally). |

---

## 02. Safe Development Test Accounts (`seed-dev-preview.ts`)

| Role | Mobile (E.164) | Email | Notes |
|---|---|---|---|
| **Visitor (Unauthenticated)** | None required | — | Browse `http://localhost:3000/` directly; respondent identities masked on Enquiries (`ENQ-04/05`). |
| **Master Provider Admin** | `+919820000001` | `master-dev@ev8nt.local` | Hiren Jhaveri (Dev Master Admin); audited Exceptional Access required for any private workspace inspection. |
| **Active PS Subscriber / Owner** | `+919820000002` | `owner-dev@ev8nt.local` | Active ₹4,248 annual PS; owns `Storytellers Live Ops (Dev Preview)` & `Grand Meridian Ballroom`. |
| **Team Scanner** | `+919820000003` | `scanner-dev@ev8nt.local` | Operational gate scanner account for offline queue sync testing. |
| **Zero-Install Guest** | `+919820000099` | `riya-demo@ev8nt.local` | Direct pass URL: `http://localhost:3000/g/demo-guest-pass-riya` (no app install, no subscription). |

> **Sandbox OTP Mode:** When `NODE_ENV !== 'production'`, `POST /v1/auth/otp/request` returns `sandboxOtp` in the JSON response so you can complete OTP verification without activating live MSG91 SMS billing.

---

## 03. Launching Locally (Windows PowerShell)

1. **Prerequisites:** Node.js `v22+`, `pnpm@9.15.4`, and a local PostgreSQL 16 URL (or run the automated integration test suites which boot an embedded PostgreSQL 16.16 instance automatically!).
2. **Initialize Database & Seed Demo Data:**
   ```powershell
   $env:DATABASE_URL = "postgresql://postgres:ev8nt_dev@127.0.0.1:5432/ev8nt_dev?schema=public"
   pnpm --filter @ev8nt/api exec prisma db push
   pnpm --filter @ev8nt/api exec tsx prisma/seed-dev-preview.ts
   ```
3. **Start All Three Live Services (3 terminals):**
   ```powershell
   # Terminal 1 — NestJS API (http://localhost:4000)
   pnpm --filter @ev8nt/api dev

   # Terminal 2 — Public Marketplace, Workspace, Microsites & Guest Companion (http://localhost:3000)
   pnpm --filter @ev8nt/web-marketplace dev

   # Terminal 3 — Provider Administration Console (http://localhost:3001)
   pnpm --filter @ev8nt/web-provider-admin dev
   ```
4. **Run the Automated Live PostgreSQL 16 + All-136-Reports Verification Suite (zero manual Postgres setup needed):**
   ```powershell
   pnpm -r test
   ```
