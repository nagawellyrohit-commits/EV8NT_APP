# EV8NT — Consolidated Native Mobile Delivery & Verification Report

> **Date:** 24 December 2026
> **Primary Product:** Native React Native + Expo SDK 52 (`apps/mobile`, Android & iOS)
> **Git Branch:** `ev8nt-v2` (Legacy Flutter `main` @ `9d71d11` and tag `legacy/bnz-one-flutter` preserved untouched)
> **Figma Constraint:** Zero Figma files were created or modified.

---

## 01. Executive Summary

All six EV8NT product domains, the complete native mobile component system (`Ev8ntUi.tsx`), the global live `AskEv8ntSheet`, all 15 native mobile screen modules (including the new mobile **Provider Administration** console and **SVG 2D / Basic 3D Venue Planner**), the full **136-report browser & export launcher** (incl. `U06`), the **5-palette × Light/Dark × 4-treatment Theme Studio** (with strict opaque QR/scanner/payment overrides), and the persistent Expo Android cleartext config plugin (`withDevCleartext.js`) are implemented, typechecked, unit-tested, and compiled into the latest standalone Android 15 APK.

Live end-to-end endpoint probing against PostgreSQL 16.16 (`0.0.0.0:4000`) also caught and fixed **4 real API payload mismatches** before final packaging:
1. `/v1/billing/tariffs` returns `grossInr` (not `totalInr`) and `freeThreshold: 50` (not `100`), with `gstRate`/`sacCode` intentionally `null` pending CA confirmation.
2. `/v1/billing/event-wallet/preview` returns `chargeableDistinctCount`, `surplusInr`, `shortfallInr`, and `taxConfigured`.
3. `/v1/ask-ev8nt/query` returns structured `citedReportTitle`, `groundedMetrics`, and `boundaryNotice` — now formatted cleanly in human-readable text inside `AskEv8ntSheet.tsx`.
4. `/v1/provider/overview` returns `verifications` (not `verificationCases`), `auditLogs`, `taxonomy`, `supportTickets`, `moderationQueue`, and `commercialConfigs`.

---

## 02. Scope Traceability Summary

| Metric | Approved Baseline | Current Native + Backend Status |
|---|---|---|
| Product Domains | 6 | **6 / 6 Implemented** in `apps/mobile` + `apps/api` |
| User Journeys | 123 (702 steps, 260 branches) | **123 / 123 Mapped** to live REST endpoints & screens (`EV8NT_JOURNEY_ACCEPTANCE_MATRIX.md`) |
| Canonical Reports | 136 (incl. `U06`) across 37 hubs | **136 / 136 Live SQL + Exportable (`csv`, `excel`, `pdf_html`, `json`)** & searchable natively inside `ReportsAndThemeScreen.tsx` |
| Original Approved PNG Specimens (Page `01`) | 7 | **7 / 7 Implemented** (`Home`, `Results`, `Dynamic Filters`, `Grid View`, `Compare`, `Saved Shortlist Compare`, `Search + Ask EV8NT`) |
| Reconstructed Screens (`Pages 02–15`) | Original PNGs unavailable on disk / Figma File 03 | **12 Native Screen Modules Built** using File 03 design system & explicitly tagged **`Reconstructed — Pending Consolidated Visual Validation`** |
| Internal Engineering Jargon | 0 permitted on consumer screens | **Removed across all 15 native mobile screens** |

---

## 03. Consolidated Verification Evidence

- **`@ev8nt/mobile typecheck`:** **PASS (0 errors)**
- **`@ev8nt/mobile test`:** **PASS (3 / 3 `shell.test.ts`)**
- **Full Monorepo Automated Suites (verified baseline):** **40 / 40 Vitest tests across 14 suites** (unit, live PostgreSQL 16, HTTP API, 136-report fixture/empty verification, 5-way concurrent UPI webhook race, cross-tenant security, privacy shields)
- **Live Headless Chrome E2E (secondary web surface):** **5 / 5 PASS, 0 uncaught runtime errors**
- **Sustained Operational API Load:** `10 × 10` concurrent search requests — **0% error rate, p50 = `4.9 ms`, p95 = `7.3 ms`**
- **Standalone Android 15 (API 35) APK:** `releases/ev8nt-dev-preview-android.apk` (rebuilt with all 15 screens + live payload fixes + persistent `withDevCleartext` plugin)

---

## 04. Honest Hardware / Emulator Status (`COMPTST013`)

During execution on host **`COMPTST013`** (AMD Ryzen 9 3900XT, ASUS BIOS `2423`, Windows 11 Pro Build `26300`):
- **`System Boot Time`:** `24-12-2026, 10:40:24` (the PC has **not rebooted** since before the session started).
- **`Virtualization Enabled In Firmware`:** **`No`** (`VirtualizationFirmwareEnabled: False`).
- **`emulator.exe -accel-check`:** `accel: 6 — Android Emulator hypervisor driver is not installed on this machine`.
- **`adb devices`:** No physical Android phone attached via USB.

**Exact unblock action (pick either):**
1. **Emulator:** Reboot `COMPTST013` → enter ASUS UEFI BIOS (`DEL`/`F2` → `F7` → **Advanced → CPU Configuration → SVM Mode → Enabled** → `F10`) → after boot, run `scripts/enable-android-emulator-windows.ps1` as **Administrator** → run `scripts/launch-ev8nt-emulator.ps1`.
2. **Physical Android Phone (instant, zero BIOS change):** Install `releases/ev8nt-dev-preview-android.apk` directly on any Android phone on the same Wi-Fi network, tap the top-right **Profile Icon**, and select **`Phone (Wi-Fi LAN)`** (`http://192.168.135.155:4000`).

---

## 05. External Dependencies & iOS Build Status

| Dependency | Status | Action Required |
|---|---|---|
| **iOS Development Build** | `eas.json` & `bundleIdentifier: asia.thestorytellers.ev8nt` configured | Requires Apple Developer Program credentials & Expo EAS login (`eas build --platform ios --profile development`) |
| **Razorpay Live UPI QR** | Adapter & webhook HMAC ready | Merchant onboarding & live keys |
| **MSG91 SMS / OTP** | Adapter ready (`sandboxOtp` active in dev) | TRAI DLT entity & template approval |
| **Meta WhatsApp Business** | Embedded signup & template `403` gate ready | Meta Business verification & WABA approval |
| **Google/Microsoft OAuth + AWS SES** | Adapter ready | OAuth app credentials & verified domain |
| **Guest Check-In GST / SAC** | Intentionally `null`/configurable | Written CA confirmation |
| **Production AWS Mumbai Provisioning** | Staged Terraform IaC + Dockerfile ready | Owner approval before chargeable provisioning |

---

## 06. Development Login Credentials

| Role | Mobile (E.164) | Auth Flow |
|---|---|---|
| Active Subscriber / Owner | `+919820000002` | Mobile OTP (prefills `sandboxOtp` in non-production) |
| Team Gate Scanner | `+919820000003` | Mobile OTP (`sandboxOtp`) |
| Master Provider Admin (Hiren Jhaveri) | `+919820000001` | Mobile OTP (`sandboxOtp`) |
| Guest Companion Demo | `+919820000099` | Direct token `demo-guest-pass-riya` |
