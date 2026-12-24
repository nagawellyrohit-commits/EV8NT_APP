# EV8NT — Comprehensive Test Coverage & Verification Matrix (Stage 07)

> **Coverage Mandate (§15 & §20):** Every one of the **123 user journeys**, **260 conditional branches**, **136 canonical reports (including `U06`)**, and ported legacy venue algorithms MUST have automated verification before production launch approval.
> **Last Executed Run (24 Dec 2026 — Milestone 09):** **40 / 40 automated Vitest unit/PG16/HTTP tests passing across 14 test suites** (incl. zero mock controllers, `REP-05` multi-format export redaction, production `404` guard, and `complete-m09-endpoints.integration.test.ts` covering Auth `me`/`refresh`/`logout` revocation, Saved, Networking, Establishments, Directory, Guests/RSVP/Disclosure, Incidents/Surveys, Provider Overview, Support Tickets, and Moderation Decisions) + **Real Headless Google Chrome Playwright E2E (5 / 5 live interactive journeys passing with 0 uncaught runtime errors)** + **Cold-vs-Warm 400-Request Load Benchmark**, `8 / 8` TypeScript workspace typechecks passing (incl. 12 live-wired native Expo SDK 52 screens), `2 / 2` Next.js 14.2.28 / React 18.3.1 production builds passing, and **standalone Android 15 (API 35) APK built (`76.25 MB`)**.

---

## 00. Measured Cold-vs-Warm Performance & Browser E2E Verification (Milestone 07)

| Verification Run | Workload | Error Rate | p50 | p95 | p99 | Key Diagnostic Finding |
|---|---|---:|---:|---:|---:|---|
| Milestone 06 Baseline (Pre-Index) | 50x Cold-Pool Marketplace Search | 0% | 43.8 ms | 546.9 ms | — | Root cause: cold PG16 pool expansion + missing composite search indexes |
| **Milestone 07 Cold-Pool Burst (Indexed)** | 100x Simultaneous Marketplace Search | 0% | 95.4 ms | **109.9 ms** | 111.1 ms | **80% p95 reduction** after adding 3 composite PostgreSQL indexes |
| **Milestone 07 Warm-Pool Burst** | 100x Simultaneous Marketplace Search | 0% | 45.0 ms | **57.9 ms** | 59.0 ms | Warmed Prisma pool under 100x simultaneous concurrency |
| **Milestone 07 Sustained Operational** | 10 waves × 10 concurrent (100 reqs) | 0% | **4.9 ms** | **7.3 ms** | **7.9 ms** | Realistic steady-state operational API latency |
| **Milestone 07 Canonical SQL Reports** | 100x Concurrent Mixed 10 Reports (incl. `U06`) | 0% | 44.1 ms | **56.1 ms** | 61.4 ms | Live PostgreSQL 16 relational aggregations |
| **Real Headless Chrome E2E (`playwright-core`)** | 5 Interactive Flows (Marketplace, Microsite, Workspace, Guest Companion, Provider Admin) | 0% | — | — | — | **5 / 5 PASS, 0 uncaught runtime errors**; verified CSV/Excel/PDF-HTML/JSON exports |

---

## 01. Verified Executed Test Suites (Milestone 05 Baseline)

| Workspace / Suite File | Test Count | Execution Environment | Verified Coverage |
|---|---:|---|---|
| `packages/design-tokens/src/design-tokens.test.ts` | 2 / 2 Passed | Vitest | 34 semantic tokens, 5 palettes × Light/Dark, DEC-01 navigation labels, opaque critical-surface override. |
| `packages/report-specs/src/report-specs.test.ts` | 2 / 2 Passed | Vitest | Exact 136 canonical reports (incl. `U06`) & 37 contextual hubs registry integrity. |
| `packages/venue-engine/src/venue-engine.test.ts` | 3 / 3 Passed | Vitest | Ported 2D geometry, unit conversion, stage clearances, cabaret/sofa/theatre generation, collision rejection, seat swap, 4-col XLSX validation, Basic 3D Top View projection. |
| `packages/contracts/src/contracts.test.ts` | 12 / 12 Passed | Vitest | PS ₹4,248, PA ₹177/mo, 50-free + ₹10 guest billing, WS-05 earlier-of-two disassociation, 5-layer Permission Gate + `SCAN-05` continuity, bounded delegation, PR01 formatting, GST-07 seat concealment, SCAN-03 gift gating, MOB-04 6m passport warning, LIC-01 obtained copy, TSK-03 assigner approval. |
| `apps/mobile/src/shell.test.ts` | 3 / 3 Passed | Vitest | DEC-01 domain switcher, Theme Studio opaque `qr-scanner` override, local offline entry dedupe, idempotent HTTP queue flush, strict 4-scope QR parser (`U_OP`/`B_PUB`/`E_GST`/`E_ACT`), timestamped task media capture. |
| `apps/api/src/api-foundation.test.ts` | 5 / 5 Passed | Vitest | Public Home zero-login/zero-ratings, Visitor masking, LBS-R04 451 gate, 136-report catalogue, Master Admin bootstrap, ADM-05 quarantine moderation. |
| `apps/api/src/modules/events-scanning.test.ts` | 2 / 2 Passed | Vitest | Event 5-field draft, task 0–10/approval, offline scan sync & ₹10 wallet calculation. |
| `apps/api/src/modules/mobility/mobility.test.ts` | 2 / 2 Passed | Vitest | Named Activity itinerary, 6-month passport warning, room concealment, unified bulk ops. |
| `apps/api/src/live-postgres.integration.test.ts` | 2 / 2 Passed | **Live PostgreSQL 16.16 (`127.0.0.1:55439`)** | OTP dedupe, HTTP 451 consent gate, idempotent UPI webhook + balanced double-entry ledger, PA-requires-PS, PS reassignment, PR01 search, Visitor masking, cross-workspace isolation, concurrent 53-guest scan sync & ₹30 billing, gift gating, seat/room concealment, licence copy, anonymous survey decoupling. |
| `apps/api/src/http-api.integration.test.ts` | 1 / 1 Passed | **Live NestJS HTTP + PostgreSQL 16.16 (`127.0.0.1:55441`)** | Full 6-domain REST HTTP journey including forged webhook 401, tampered QR 403, hierarchy cycle 400, assigner-only approval, quarantined media 403, WhatsApp channel, Ask EV8NT, Provider Exceptional Access, Event Closure. |
| `apps/api/src/all-136-reports-and-ops.integration.test.ts` | 1 / 1 Passed | **Live NestJS HTTP + PostgreSQL 16.16 (`127.0.0.1:55443`)** | Mobility, Extended Ops, Campaigns (Meta template 403 gate), and **ALL 136 / 136 canonical reports (incl. `U06`)** verified against controlled relational fixtures. |
| `apps/api/src/report-verification-and-security.test.ts` | 2 / 2 Passed | **Live NestJS HTTP + PostgreSQL 16.16 (`127.0.0.1:55445`)** | Empty-database zero-crash/zero-NaN verification of **ALL 136 / 136 canonical reports**, 5-way concurrent UPI webhook race (strictly 1 invoice + balanced ledger), cross-workspace Event 404, Ask EV8NT cross-tenant 403, Provider Privacy Shield 403, and single-response anonymous survey shield (`E56`). |

---

## 02. Verification Gates Status by Domain

| Verification Suite | Mapped Journeys / Reports | Current Status |
|---|---|---|
| `suite-01-identity-entitlement-legal` | `NAV-01`–`06`, `ID-01`–`02`, `COM-01`–`06`, `LBS-01`–`07` · `P03`–`P14`, `P24`–`P25` | `Live PG16 + HTTP Verified` |
| `suite-02-marketplace-enquiries-listing` | `VIS-01`–`05`, `ENQ-01`–`08`, `LST-01`–`06`, `XMD-01` · `M01`–`M12`, `MP01`–`MP06` | `Live PG16 + HTTP + Next Build Verified` |
| `suite-03-workspace-rbac-tenant-isolation` | `WS-01`–`07`, `XMD-06` · `P01`–`P02`, `P22`, `W02`, `W08`, `W12` | `Live PG16 + HTTP Verified` |
| `suite-04-events-tasks-approvals` | `EVT-01`–`03`, `TSK-01`–`04`, `XMD-05` · `P17`, `E01`–`E08`, `W01`, `W03`–`W05`, `U01`–`U05` | `Live PG16 + HTTP Verified` |
| `suite-05-guests-companion-offline-scan-wallet` | `GST-01`–`08`, `SCAN-01`–`05`, `BILL-01`, `XMD-02` · `P15`, `P20`, `P28`, `E09`–`E19`, `G01`–`G06` | `Live PG16 + HTTP + Next Build Verified` |
| `suite-06-venue-2d-3d-seating-xlsx` | `VEN-01`–`07` · `E20`–`E23`, `G05` | `Unit + Live PG16 + Web 2D/3D Canvas Verified` |
| `suite-07-mobility-itinerary-bulk-ops` | `MOB-01`–`10`, `XMD-03` · `E24`–`E35`, `G03`, `G04` | `Live PG16 + HTTP Verified` |
| `suite-08-extended-ops-governance-closure` | `OPS`/`INV`/`ART`/`HOS`/`LIC`/`INC`/`FDB`/`CLO`, `XMD-04` · `E39`–`E60`, `W06`–`W07`, `V01`–`V04`, `U06` | `Live PG16 + HTTP Verified` |
| `suite-09-comms-whatsapp-email-moderation` | `MSG-01`–`08`, `ADM-05` · `P16`, `E10`, `E36`–`E38`, `W10` | `Live PG16 + HTTP Verified (Sandbox Dispatch)` |
| `suite-10-reports-136-ask-ev8nt-provider-admin` | `REP-01`–`05`, `ADM-01`–`08` · **All 136 / 136 Canonical Reports (incl. `U06`)** | `ALL 136 / 136 Live PG16 + HTTP Verified` |
