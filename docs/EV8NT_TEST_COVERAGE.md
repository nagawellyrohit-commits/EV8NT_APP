# EV8NT — Comprehensive Test Coverage & Verification Matrix (Stage 07)

> **Coverage Mandate (§15 & §20):** Every one of the **123 user journeys**, **260 conditional branches**, **136 canonical reports**, and ported legacy venue algorithms MUST have automated verification before production launch approval.
> **Last Executed Run (24 Dec 2026):** **33 / 33 automated tests passing across 10 test suites** (0 failures, 0 skipped, 8/8 TypeScript workspace typechecks passing).

---

## 01. Verified Executed Test Suites (Milestone 03 Baseline)

| Workspace / Suite File | Test Count | Execution Environment | Verified Coverage |
|---|---:|---|---|
| `packages/design-tokens/src/design-tokens.test.ts` | 2 / 2 Passed | Vitest | 34 semantic tokens, 5 palettes × Light/Dark, DEC-01 navigation labels, opaque critical-surface override. |
| `packages/report-specs/src/report-specs.test.ts` | 2 / 2 Passed | Vitest | Exact 136 canonical reports & 37 contextual hubs registry integrity. |
| `packages/venue-engine/src/venue-engine.test.ts` | 3 / 3 Passed | Vitest | Ported 2D geometry, unit conversion, stage clearances, cabaret/sofa/theatre generation, collision rejection, seat swap, 4-col XLSX validation, Basic 3D Top View projection. |
| `packages/contracts/src/contracts.test.ts` | 12 / 12 Passed | Vitest | PS ₹4,248, PA ₹177/mo, 50-free + ₹10 guest billing, WS-05 earlier-of-two disassociation, 5-layer Permission Gate + `SCAN-05` continuity, bounded delegation, PR01 formatting, GST-07 seat concealment, SCAN-03 gift gating, MOB-04 6m passport warning, LIC-01 obtained copy, TSK-03 assigner approval. |
| `apps/mobile/src/shell.test.ts` | 2 / 2 Passed | Vitest | DEC-01 domain switcher (`My Workspace` ↔ `Marketplace`), Theme Studio opaque `qr-scanner` override, local offline entry dedupe, idempotent HTTP queue flush. |
| `apps/api/src/api-foundation.test.ts` | 5 / 5 Passed | Vitest | Public Home zero-login/zero-ratings, Visitor masking, LBS-R04 451 gate, 136-report catalogue, Master Admin bootstrap, ADM-05 quarantine moderation. |
| `apps/api/src/modules/events-scanning.test.ts` | 2 / 2 Passed | Vitest | Event 5-field draft, task 0–10/approval, offline scan sync & ₹10 wallet calculation. |
| `apps/api/src/modules/mobility/mobility.test.ts` | 2 / 2 Passed | Vitest | Named Activity itinerary, 6-month passport warning, room concealment, unified bulk ops. |
| `apps/api/src/live-postgres.integration.test.ts` | 2 / 2 Passed | **Live PostgreSQL 16.16 TCP (`127.0.0.1:55439`) + Prisma** | Real SQL OTP dedupe, HTTP 451 consent gate, idempotent UPI webhook + balanced double-entry ledger + invoice, PA-requires-PS, PS reassignment preserving exact expiry, PR01 search, live DB-checked Visitor masking, cross-workspace event isolation, concurrent multi-device 53-guest scan sync & ₹30 billing, gift gating, Guest Companion seat/room concealment, mandatory licence copy, anonymous survey decoupling, and real SQL report execution (`P01`, `P03`, `P11`, `P15`, `E15`, `E19`, `M03`, `E56`). |
| `apps/api/src/http-api.integration.test.ts` | 1 / 1 Passed | **Live NestJS HTTP (`Supertest`) + Live PostgreSQL 16.16 TCP (`127.0.0.1:55441`)** | Full end-to-end REST HTTP execution across all 6 domains: Health, Public Home, Auth OTP & Personal QR, Legal Version + HTTP 451 Consent Gate, Forged Webhook 401 + Valid UPI Settlement 201, Workspace Creation + Tampered QR 403 + Valid Personal QR Onboarding + Hierarchy Cycle Rejection 400, Event + Task 10/10 Media Evidence + Self-Approval 403 + Assigner Approval 201, Venue 2D/Basic 3D Persistence, Quarantined Media Chat Rejection 403 + Clean Chat 201, Independent WhatsApp Embedded Channel, Grounded Read-Only Ask EV8NT, Provider Audited Exceptional Access, Event Closure Immutable Archive, and Live HTTP SQL Reports (`P11`, `P23`, `E03`, `E60`). |

---

## 02. Verification Gates Status by Domain

| Verification Suite | Mapped Journeys / Reports | Current Status |
|---|---|---|
| `suite-01-identity-entitlement-legal` | `NAV-01`–`06`, `ID-01`–`02`, `COM-01`–`06`, `LBS-01`–`07` · `P03`–`P14`, `P24`–`P25` | `Live PG16 + HTTP Verified (Core Paths)` |
| `suite-02-marketplace-enquiries-listing` | `VIS-01`–`05`, `ENQ-01`–`08`, `LST-01`–`06`, `XMD-01` · `M01`–`M12`, `MP01`–`MP06` | `Live PG16 + HTTP Verified (Core Paths)` |
| `suite-03-workspace-rbac-tenant-isolation` | `WS-01`–`07`, `XMD-06` · `P01`–`P02`, `P22`, `W02`, `W08`, `W12` | `Live PG16 + HTTP Verified (Core Paths)` |
| `suite-04-events-tasks-approvals` | `EVT-01`–`03`, `TSK-01`–`04`, `XMD-05` · `P17`, `E01`–`E08`, `W01`, `W03`–`W05`, `U01`–`U05` | `Live PG16 + HTTP Verified (Core Paths)` |
| `suite-05-guests-companion-offline-scan-wallet` | `GST-01`–`08`, `SCAN-01`–`05`, `BILL-01`, `XMD-02` · `P15`, `P20`, `P28`, `E09`–`E19`, `G01`–`G06` | `Live PG16 + HTTP Verified (Core Paths)` |
| `suite-06-venue-2d-3d-seating-xlsx` | `VEN-01`–`07` · `E20`–`E23`, `G05` | `Unit + Live PG16 Verified` |
| `suite-07-mobility-itinerary-bulk-ops` | `MOB-01`–`10`, `XMD-03` · `E24`–`E35`, `G03`, `G04` | `Unit Verified; Full PG16 REST Expansion Scheduled (M04)` |
| `suite-08-extended-ops-governance-closure` | `OPS`/`INV`/`ART`/`HOS`/`LIC`/`INC`/`FDB`/`CLO`, `XMD-04` · `E39`–`E60`, `W06`–`W07`, `V01`–`V04` | `Live PG16 + HTTP Verified (Licences/Surveys/Closure); Inventory/Artists/Hospitality PG16 Expansion Scheduled (M04)` |
| `suite-09-comms-whatsapp-email-moderation` | `MSG-01`–`08`, `ADM-05` · `P16`, `E10`, `E36`–`E38`, `W10` | `Live PG16 + HTTP Verified (Chat/Quarantine/Channels); Sandbox Campaign Runner Scheduled (M04)` |
| `suite-10-reports-136-ask-ev8nt-provider-admin` | `REP-01`–`05`, `ADM-01`–`08` · All 136 Reports | `19 Live SQL Reports Verified + 117 Registered Truthful Unavailable Pending Module Telemetry Expansion (M04)` |
