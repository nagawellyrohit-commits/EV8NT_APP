# EV8NT — Final Native Application Acceptance Testing Report

> **Date:** 24 December 2026 (19:08 IST)  
> **Approved Design Baseline:** `origin/ev8nt-v2` @ **`b62f313`** (Native Marketplace Home approved on Galaxy S24+ `SM_S926B`)  
> **Latest Tested Code & APK:** `origin/ev8nt-v2` @ **`ee22ecb`** + Maestro `2.14.0` suite (`.maestro/01..10.yaml`) · [ev8nt-dev-preview-android.apk](file:///z:/Brands/Web_data/Ev8nts%20App/releases/ev8nt-dev-preview-android.apk) (`81,301,570` bytes)  
> **Paid Services / Prod Deployment:** **None initiated.** Zero Figma files created or modified.

---

## 01. Test Execution Summary (`PASSED` / `FAILED` / `UNTESTED` / `EXTERNALLY BLOCKED`)

| Category | Total | **PASSED** | **FAILED** | **UNTESTED (Pending S24+ Allow)** | **EXTERNALLY BLOCKED** |
|---|---:|---:|---:|---:|---:|
| **Automated Monorepo Vitest Suites** | **47** | **47** | 0 | 0 | 0 |
| **Live Acceptance API / Security / Load Checks** | **11** | **11** | 0 | 0 | 0 |
| **Live Canonical Reports (`P01..MP06` incl. `U06`)** | **136** | **136** | 0 | 0 | 0 |
| **Contextual Reporting Hubs** | **37** | **37** | 0 | 0 | 0 |
| **Journey Traceability Doc Verification** | **123 / 702 / 260** | **Exact Match** | 0 | 0 | 0 |
| **iOS Hermes JS Bundle Export (`expo export --platform ios`)** | **1** | **1 (`4.25 MB`)** | 0 | 0 | *Signed `.ipa` blocked on Apple Dev acct* |
| **Headless Chrome E2E (Secondary Web)** | **5** | **5** | 0 | 0 | 0 |
| **Maestro `2.14.0` Native E2E Flows on Galaxy S24+** | **10** | 0 *(Home `b62f313` verified visually)* | 0 | **10** *(awaiting S24+ USB debugging `Allow`)* | 0 |
| **433 Screen & Interaction-State Specimens** | **433** | *1 live S24+ Home + 29 tokens/states + API/logic* | 0 | *Remaining on-device visual taps awaiting S24+ Allow* | *Live PSP/Meta/OAuth/SES/Polly/OCR/LLM* |

---

## 02. Live Acceptance API, Security, Error Handling & Load Evidence (`scripts/run-acceptance-api-audit.mjs`)

- **Health & `DEC-01` navigation metadata:** `PASS` (`37 ms`)
- **Public Marketplace Home & Zero Native Ratings:** `PASS` (`71 ms`, `3 live services`, `Above ₹5,00,000 / Event`)
- **Visitor Count-Only Masking (`ENQ-05`):** `PASS` (`6 requirements checked · 0 leaks`)
- **Commercial Tariffs & Event Wallet (`BILL-01` / `DEC-03`):** `PASS` (`PS ₹4,248 · PA ₹177 · 50 free + ₹10 · tax configurable`)
- **Security — Cross-Workspace Event Header Gate:** `PASS` (`400 missing header · 404 cross-tenant blocked`)
- **Security — Forged UPI Webhook Signature:** `PASS` (`HTTP 401 rejected`)
- **Error Handling — Invalid Guest Companion Token:** `PASS` (`HTTP 404 clean`)
- **All 136 Canonical Reports & 37 Hubs:** `PASS` (`136/136 HTTP 200 · 0 NaN · 37 hubs · 616 ms`)
- **`REP-05` Multi-Format Exports (`csv`, `excel`, `pdf_html`, `json`):** `PASS` (clean & redacted)
- **`Ask EV8NT` Read-Only Grounding:** `PASS` (`cited M03 · actual`)
- **Sustained Search Performance (`5 × 10` = 50 reqs):** `PASS` (`50/50 ok · p50 = 6.3 ms · p95 = 68.5 ms`)

---

## 03. Toolchain Ready On This PC

- **Maestro CLI:** **`2.14.0`** installed at `%LOCALAPPDATA%\maestro\maestro\bin\maestro.bat` (verified with portable JDK 17).
- **10 Native Maestro E2E Flows:** `.maestro/01_marketplace_discovery.yaml` through `.maestro/10_provider_admin_and_ask_ev8nt.yaml`.
- **One-Command Runner:** [run-maestro-s24.ps1](file:///z:/Brands/Web_data/Ev8nts%20App/scripts/run-maestro-s24.ps1) deploys `ee22ecb`, forwards port `4000`, runs all 10 flows with JUnit XML reports, and dumps `logcat` errors.

---

## 04. Immediate Action Needed to Execute On-Device Maestro Flows

Your **Samsung Galaxy S24+** is physically plugged in (`OK  WPD  Galaxy S24+`), but `adb devices` currently shows no authorized transport because Samsung resets USB Debugging after disconnecting.

1. Unlock your **Galaxy S24+** → **Settings → Developer options → toggle `USB debugging` OFF then ON**.
2. Tap **Allow** on the **“Allow USB debugging?”** prompt (check *Always allow*).
3. Reply **“ready”** — I will immediately run [run-maestro-s24.ps1](file:///z:/Brands/Web_data/Ev8nts%20App/scripts/run-maestro-s24.ps1), capture live screenshots & JUnit XML evidence, fix any defect discovered, and update this report with actual on-device `PASSED` / `FAILED` results!
