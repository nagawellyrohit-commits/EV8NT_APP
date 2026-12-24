# EV8NT — Report-Level Verification Register (All 136 Canonical Reports incl. U06)

> **Source of Truth:** Frozen Figma File 01 (`09A–09D / UI06-V16`).
> **Verification Evidence (24 Dec 2026):** All **136 / 136 canonical reports** verified over live NestJS HTTP (`GET /v1/reports/:id/execute`) against **real PostgreSQL 16.16** in TWO modes:
> 1. **Controlled Relational Fixture Mode** (`all-136-reports-and-ops.integration.test.ts`, port `55443`) — exact numeric & privacy boundary assertions.
> 2. **Empty-Database Zero-Crash Mode** (`report-verification-and-security.test.ts`, port `55445`) — zero crashes, zero `NaN`, truthful `actual` / `provisional` / `not_applicable` states.

| Role Family | Report IDs | Count | Executor Module | Verified Boundaries & Controls |
|---|---:|---:|---|---|
| **Provider Administration** | `P01`–`P30` | 30 | `reports-provider-marketplace.executor.ts` | Aggregate/metadata only; zero third-party channel resale as EV8NT revenue (`P11`/`P16`); `UPI_QR_ONLY` (`P13`); OTP masked (`P24`); audited Exceptional Access (`P23`); zero fabricated APM uptime (`P27`/`P29` marked `provisional`). |
| **Marketplace Administration** | `M01`–`M12` | 12 | `reports-provider-marketplace.executor.ts` | Independent establishment entitlement (`M01`/`M05`); zero native reviews (`M03`); zero paid ranking (`M07`); zero auto-ban on AI flag alone (`M11`); dynamic provider masters (`M12`). |
| **Marketplace Publisher** | `MP01`–`MP06` | 6 | `reports-provider-marketplace.executor.ts` | Scoped by `establishmentId`; objective views/saves/opportunities only; zero native rating or lead fee (`MP01`–`MP03`). |
| **Workspace / Partner / Client** | `W01`–`W12` | 12 | `reports-workspace-event.executor.ts` | Cross-workspace isolation; no employee surveillance ratings (`W05`); optional uploaded vendor doc amounts marked informational only (`W06`); direct third-party channel billing (`W10`). |
| **Event Operations** | `E01`–`E60` | 60 | `reports-workspace-event.executor.ts` | No invented composite readiness score (`E01`); original-assigner approval & cleared evidence (`E08`); provisional live check-in & separate repeat scans (`E15`–`E17`); ₹0 gift charge (`E18`); 50-free + ₹10 wallet (`E19`); named activities only (`E24`–`E26`); 6-month passport warning (`E28`); host-controlled room disclosure (`E30`–`E31`); transfer conflict (`E35`); zero inventory valuation (`E43`–`E46`); mandatory obtained licence copy (`E52`); anonymous survey non-reconstruction (`E56`–`E57`); immutable closure archive (`E60`). |
| **Vendor** | `V01`–`V04` | 4 | `reports-role-personal.executor.ts` | Scoped strictly to `vendorUserId`; zero client private operations or other vendor visibility. |
| **Individual User (incl. `U06`)** | `U01`–`U06` | 6 | `reports-role-personal.executor.ts` | Personal scope (`userId`); zero productivity ranking (`U01`–`U02`); **`U06: My Incident & Follow-Up Actions`** explicitly reconciled & fixture-verified (`myAssignedOrReportedIncidents = 1`). |
| **Personal Guest** | `G01`–`G06` | 6 | `reports-role-personal.executor.ts` | Scoped strictly to `companionToken`; zero paid subscription required (`G01`); room concealed until host disclosure (`G04`); seat concealed until check-in + host release (`G05`); anonymous survey shielded (`G06`). |
| **TOTAL RECONCILED** | **All 8 Families** | **136** | **3 Modular Live PG16 Executors** | **136 / 136 Live SQL + Empty-State + Fixture Verified** |
