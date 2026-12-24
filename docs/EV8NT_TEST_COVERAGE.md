# EV8NT — Comprehensive Test Coverage & Verification Matrix (Stage 07)

> **Coverage Mandate (§15 & §20):** Every one of the **123 user journeys**, **260 conditional branches**, **136 canonical reports**, and ported legacy venue algorithms MUST have automated verification before production launch approval.

---

## 01. Test Pyramid & Tooling

| Test Layer | Tooling | Scope & Pass Criteria |
|---|---|---|
| **Unit Tests** | `Vitest` / `Jest` | Pure business rules: PS/PA pricing & GST math, earlier-of-two PA disassociation, 50-free + ₹10 guest billing formula, 6-month passport warning, 5-layer permission evaluator, `@ev8nt/venue-engine` geometry/collision/XLSX math. Target: ≥90% branch coverage on domain logic. |
| **API Integration Tests** | `Jest + Supertest + Testcontainers (PostgreSQL 16 + Redis)` | Real SQL transactions, RLS tenant isolation, idempotency keys, consent-before-UPI gate (`451`), webhook HMAC verification, offline scan deduplication, mandatory obtained-licence-copy DB constraint, anonymous survey decoupling, all **136 report SQL queries**. |
| **End-to-End Journeys (Web & Mobile)** | `Playwright` (Next.js Marketplace, Guest Companion, Provider Console) & `Maestro / Detox` (Expo iOS/Android) | Full execution of all **123 journeys** & **260 conditional branches** (`NAV-01`–`06`, `VIS-01`–`05`, `ENQ-01`–`08`, `LST-01`–`06`, `ID`/`COM`, `WS`, `EVT`/`TSK`, `GST`/`SCAN`/`BILL`, `VEN`, `MOB`, `OPS`/`INV`/`ART`/`HOS`/`LIC`/`INC`/`FDB`/`CLO`, `MSG`, `REP`, `ADM`, `XMD`, `LBS`). |
| **Security & Privacy Penetration Suite** | Automated RBAC Fuzzing + OWASP ZAP + Cross-Tenant IDOR Suite | Verify zero private data leaks across tenants, zero unpaid respondent identity exposure, zero seat disclosure before check-in/host release, zero raw KYC/QR secret exports, zero `Ask EV8NT` prompt-injection mutations, zero Provider default access without audited Exceptional Access grant. |
| **Offline & Sync Resilience Tests** | Network Partition Harness + Multi-Device Race Suite | Multi-device offline scan bursts, duplicate scan dedupe on reconnect, `SCAN-05` expiry continuity stopping cleanly at `event.scheduled_end_at`, immediate stop on scanner revocation, provisional-vs-reconciled attendance/no-show gating. |
| **External Integration Tests** | Sandbox Contract Tests | Meta WhatsApp Embedded Signup + template gate + webhook delivery status; Email OAuth/SMTP HTML rendering; Razorpay UPI QR intent/webhook/duplicate UTR; MSG91 OTP throttling; ClamAV + Rekognition quarantine-on-unavailable gate. |
| **Venue Engine Regression Suite** | Ported Legacy Test Fixtures (`venue_seating_acceptance_test.dart` parity) | Exact geometric parity against audited Flutter 2D engine: `Ft/Mt/In/Mm` conversion, 90° rotation, stage front clearance, cabaret 4/6/8 open-stage-facing chairs, sofa 2/3, theatre rows, collision rejection, stable Seat ID preservation on partial regenerate, 4-column XLSX round-trip, Basic 3D top-view coordinate sync. |
| **Visual Regression & Accessibility** | `Playwright Snapshots + Storybook + axe-core` | Screen-by-screen diff against File 03 & approved PNG specimens across all **5 palettes × Light/Dark × 4 treatments**, `prefers-reduced-motion`, 44px touch targets, high-contrast QR/payment/emergency surfaces. |
| **Performance & Load Testing** | `k6` | Concurrent Marketplace search (p95 < 250ms), live check-in burst (500 scans/sec per event), 10,000-guest XLSX bulk import, concurrent 136-report analytical queries against read replica. |

---

## 02. Mandatory Verification Gates by Domain (Current Status: `Planned`)

| Verification Suite | Mapped Journeys / Reports | Status |
|---|---|---|
| `suite-01-identity-entitlement-legal` | `NAV-01`–`06`, `ID-01`–`02`, `COM-01`–`06`, `LBS-01`–`07` · `P03`–`P14`, `P24`–`P25` | `Planned` |
| `suite-02-marketplace-enquiries-listing` | `VIS-01`–`05`, `ENQ-01`–`08`, `LST-01`–`06`, `XMD-01` · `M01`–`M12`, `MP01`–`MP06` | `Planned` |
| `suite-03-workspace-rbac-tenant-isolation` | `WS-01`–`07`, `XMD-06` · `P01`–`P02`, `P22`, `W02`, `W08`, `W12` | `Planned` |
| `suite-04-events-tasks-approvals` | `EVT-01`–`03`, `TSK-01`–`04`, `XMD-05` · `P17`, `E01`–`E08`, `W01`, `W03`–`W05`, `U01`–`U05` | `Planned` |
| `suite-05-guests-companion-offline-scan-wallet` | `GST-01`–`08`, `SCAN-01`–`05`, `BILL-01`, `XMD-02` · `P15`, `P20`, `P28`, `E09`–`E19`, `G01`–`G06` | `Planned` |
| `suite-06-venue-2d-3d-seating-xlsx` | `VEN-01`–`07` · `E20`–`E23`, `G05` | `Planned` |
| `suite-07-mobility-itinerary-bulk-ops` | `MOB-01`–`10`, `XMD-03` · `E24`–`E35`, `G03`, `G04` | `Planned` |
| `suite-08-extended-ops-governance-closure` | `OPS`/`INV`/`ART`/`HOS`/`LIC`/`INC`/`FDB`/`CLO`, `XMD-04` · `E39`–`E60`, `W06`–`W07`, `V01`–`V04` | `Planned` |
| `suite-09-comms-whatsapp-email-moderation` | `MSG-01`–`08`, `ADM-05` · `P16`, `E10`, `E36`–`E38`, `W10` | `Planned` |
| `suite-10-reports-136-ask-ev8nt-provider-admin` | `REP-01`–`05`, `ADM-01`–`08` · All 136 Reports | `Planned` |
