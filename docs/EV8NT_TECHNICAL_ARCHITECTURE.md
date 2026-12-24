# EV8NT — Technical Architecture Specification

> **Paired Visual Blueprint:** Figma File 04 — `EV8NT 04 — Technical Architecture & Engineering Handover` ([Open File 04](https://www.figma.com/design/1Ir9m9IXZfWpbhoUGs79uc)).
> **Status:** Stage 03 Draft Prepared for Owner Architecture Validation.
> **Core Engineering Principle:** Server-authoritative business logic, entitlements, billing, and 5-layer permission enforcement. Zero client-side security trust; zero fictional mock APIs in production.

---

## 01. Approved Target Stack & Modular TypeScript Monorepo

| Layer | Technology | Rationale |
|---|---|---|
| **Monorepo Orchestration** | **pnpm Workspaces + Turborepo** | Fast incremental builds, strict package boundaries, unified TypeScript types across API/Web/Mobile. |
| **Mobile App (iOS & Android)** | **React Native + Expo (SDK 52+, TypeScript, Expo Router)** | Native camera QR scanning (`expo-camera`), offline SQLite (`expo-sqlite`), secure token storage (`expo-secure-store`), push (`expo-notifications`), Basic 3D Top View (`three` + `expo-gl`), Skia 2D Venue Canvas (`@shopify/react-native-skia`), full Theme Studio. |
| **Web Platform (3 Surfaces)** | **Next.js 15 (App Router, TypeScript, Tailwind + CSS Semantic Variables)** | (1) **SEO-indexable Public Marketplace & Business Microsites** (SSR/ISR + structured JSON-LD); (2) **Zero-Install Persistent Guest Companion Web App** (`/g/:token`); (3) **Dedicated Desktop Provider Administration Web Console** (`/admin`). |
| **Backend API** | **Node.js 22 LTS + NestJS + TypeScript (REST + WebSocket Gateway)** | Modular domain architecture matching EV8NT's 6 domains; Guards/Interceptors for the 5-layer Operational Permission Gate; Swagger/OpenAPI 3.1 contract generation; BullMQ workers for async jobs (campaigns, moderation, exports, offline sync reconciliation). |
| **Primary Database** | **PostgreSQL 16 (AWS RDS Multi-AZ, `ap-south-1` Mumbai)** | Strict ACID transactions for PS/PA ledgers, UPI reconciliation, Event Check-In Wallets, idempotent scan deduplication, PostgreSQL Row-Level Security (RLS) defense-in-depth, `pg_trgm` + Full-Text Search (English hybrid search). |
| **Cache, Queues & Realtime** | **Redis 7 (AWS ElastiCache)** | OTP rate limiting, session revocation, BullMQ job queues (WhatsApp/Email dispatch, Excel bulk ops, PDF/XLSX report exports, media moderation), Socket.IO Redis adapter for real-time Inbuilt Chat & Live Scan counters. |
| **Media & Documents** | **AWS S3 (Private Buckets + KMS SSE) + CloudFront (Signed URLs)** | Zero public-bucket PII; quarantine bucket → automated ClamAV + Rekognition/Comprehend screening → cleared bucket promotion; short-lived presigned URLs for KYC/passports/tickets/invoices. |
| **Shared Pure Packages** | `packages/contracts`, `packages/design-tokens`, `packages/venue-engine`, `packages/report-specs` | Shared DTOs/Zod schemas, exact File 03 semantic tokens (5 palettes × Light/Dark), ported 2D/3D venue geometry & XLSX algorithms (from `EV8NT_APP`), and canonical 136-report metadata. |

### Monorepo Directory Structure
```text
ev8nt/
├── apps/
│   ├── mobile/                # Expo React Native (iOS & Android)
│   ├── web-marketplace/       # Next.js (Public Marketplace, Business Microsites, Guest Companion)
│   ├── web-provider-admin/    # Next.js (Dedicated Desktop Provider Administration Console)
│   └── api/                   # NestJS REST API + WebSocket Gateway + BullMQ Workers
├── packages/
│   ├── design-tokens/         # 34 File 03 semantic variables, DM Sans ramp, Theme Studio definitions
│   ├── ui-primitives/         # Shared accessible UI primitives & Lucide icon registry
│   ├── venue-engine/          # Ported & regression-tested 2D geometry, seating, collision & XLSX engine
│   ├── contracts/             # Shared TypeScript interfaces, Zod schemas, error codes, enum constants
│   └── report-specs/          # Canonical 136-report registry, filter schemas & denominator rules
├── infra/                     # Terraform / AWS CDK IaC (ap-south-1 Mumbai)
└── docs/                      # Complete 15-file EV8NT documentation & traceability suite
```

---

## 02. Core Architectural Subsystems

### A. Authentication, Universal Identity & Personal QR
- **Mobile OTP Flow:** India `+91` DLT-compliant SMS OTP (MSG91 primary) with Redis exponential backoff, IP/device rate limiting, 5-minute TTL, hashed OTP storage (never plaintext, never logged).
- **Deduplication:** Normalized E.164 mobile number is unique across `users`. Scanning an existing user's Universal Personal Operational QR (`ev8nt://u/<signed-jws>`) or logging in always resolves the single canonical `user_id`.
- **Sessions:** Short-lived JWT Access Token (15m) + rotating HTTP-only / SecureStore Refresh Token (30d) with server-side session table supporting instant revocation.
- **Master Admin Bootstrap:** Seeded server-side migration/CLI bootstrap for **Hiren Jhaveri** (`provider_admins` table, MFA/OTP enforced, zero client-side admin flags).

### B. Subscription (PS/PA), UPI QR & Event Wallet Architecture
- **Commercial Configuration Table (`commercial_configs`):** Effective-dated tariff rows (`PS_ANNUAL_BASE=3600`, `PS_GST_RATE=0.18`, `PA_MONTHLY_BASE=150`, `PA_GST_RATE=0.18`, `GUEST_FREE_THRESHOLD=50`, `GUEST_PER_CHECKIN_BASE=10`, `GUEST_GST_RATE=configurable`). Existing active subscriptions store snapshot `locked_price_snapshot` so future rate changes are strictly prospective.
- **Consent-Before-Payment Gate:** `POST /v1/payments/upi/intent` rejects with `451 CONSENT_REQUIRED` unless `user_consents` contains verified affirmative acceptance of the current active versions of Terms, AUP, and Privacy Notice for the beneficiary user (and payer purchase terms if org-funded).
- **UPI QR Ledger & Idempotency:** Creates an immutable `upi_payment_intents` row → requests dynamic UPI QR from PSP (Razorpay) → PSP webhook verified via HMAC signature + server-to-server poll reconciliation → double-entry `payment_ledger` credit → atomic entitlement activation + statutory GST invoice PDF generation. Duplicate UTRs rejected idempotently.
- **Event Guest Check-In Wallet:** Separate `event_wallets` + `event_wallet_ledger` per `event_id`. Formula: `chargeable_count = max(0, confirmed_distinct_main_checkins - 50)`, `base_charge = chargeable_count × ₹10`. Low balance triggers warnings only — **never blocks authorized live scans**. Final settlement runs post-offline sync reconciliation.

### C. Cryptographic QR Architecture & Offline Scanning Sync
- **Four Strictly Segmented QR Scopes** (HMAC-SHA256 / Ed25519 signed compact payloads with `type` discriminator — cross-scope scans are always rejected cleanly):
  1. `U_OP`: Universal Personal Operational QR (user onboarding/association)
  2. `B_PUB`: Permanent Public Business / Service Listing QR (opens public microsite)
  3. `E_GST`: Event-Specific Nontransferable Guest QR (bound to `event_id` + `event_registration_id` + validity window + revocation nonce)
  4. `E_ACT`: Optional Named Activity QR (bound to `activity_id` + `event_registration_id`; never bills guest check-in)
- **Offline Scanning Engine (Mobile):**
  - Pre-event download fetches encrypted minimal SQLite pack (`event_id`, validity window, active registration hashes, gift entitlements, station stock snapshot, scanner's signed offline capability token valid until `event.scheduled_end_at`).
  - Scans write to local durable `offline_scan_queue` with client-generated UUIDv7 `transaction_id`, local timestamp, gate name, mode (`ENTRY`/`EXIT`/`REENTRY`/`GIFT`), and local duplicate guard.
  - On reconnect, batched `POST /v1/events/:id/scans/sync` reconciles idempotently on PostgreSQL (`UNIQUE(transaction_id)` + authoritative first-entry timestamp + cross-device conflict flags). `SCAN-05` expiry continuity strictly checks `now <= event.scheduled_end_at` and `!revoked`.

### D. 2D/3D Venue Engine & Legacy Port Strategy
- Port the audited Flutter `venue_seating_models.dart` + `venue_excel_service.dart` (~3,750 LOC) into `@ev8nt/venue-engine`:
  - Unit conversion (`Ft`/`Mt`/`In`/`Mm`), portrait/landscape & 90° rotation, perimeter-snapping doors with swing arcs, stage front-clearance enforcement, cabaret (4/6/8 open-stage-facing), sofa (2/3), and theatre row generators, collision detection, stable Seat ID preservation on partial zone regeneration, and 4-column XLSX (`Seat Set Number`, `Seat Set Name`, `Guest ID`, `Mobile Number`) import/export validation.
  - **Synchronized Basic 3D Top View:** Procedural Three.js scene driven directly from the exact authoritative 2D layout JSON + ceiling height (extruded room walls, stage riser, color-coded furniture blocks & seat markers). Read-only geometry projection — Area-Wise Creative Gallery renders remain strictly separate reference attachments.

### E. Reporting Engine (136 Canonical Reports) & Ask EV8NT
- **Single Definition Registry:** Every report ID (`P01`–`MP06`) is backed by a server-side `ReportExecutor` class implementing the exact approved filters, SQL query (against PostgreSQL read replica for heavy analytics), denominator math, `actual` vs `provisional` vs `unavailable` vs `N/A` flags, PII redaction rules, and permission guard.
- **Exports:** Streaming XLSX (`exceljs`) and PDF summary (`puppeteer`/`pdfkit`) generated asynchronously via BullMQ, stored privately in S3, served via 5-minute presigned URLs after revalidating permissions.
- **Ask EV8NT (`ADM-08`, `LBS-R12`):** Orchestrated read-only LLM service with strict function-calling tools scoped by the caller's verified JWT + 5-layer permission context. Retrieves approved help/legal KB (with version citations) and read-only authorized summaries/ledgers; strips PII/OTP/secrets before prompt assembly; returns structured text + chart/map/timeline JSON specs + deep links; zero mutation tools exposed.

---

## 03. Cloud Infrastructure, Security & Observability (AWS `ap-south-1` Mumbai)

- **Compute:** AWS ECS Fargate (Auto-scaling API & Worker services + Next.js SSR containers) behind AWS ALB + AWS WAF (OWASP Core Rules + rate limiting).
- **Database & Storage:** Amazon RDS PostgreSQL 16 Multi-AZ (Primary + Read Replica for reporting), Automated Daily Snapshots (35-day retention) + Point-in-Time Recovery (PITR), ElastiCache Redis Multi-AZ, S3 with Versioning & KMS Encryption.
- **Secrets & KMS:** AWS Secrets Manager (zero secrets in repo or mobile bundles); per-tenant encrypted OAuth refresh tokens (WhatsApp/Email) using AWS KMS envelope encryption.
- **Observability:** OpenTelemetry traces + CloudWatch structured JSON logs (PII-scrubbed) + Prometheus/Grafana latency & error dashboards (feeding real telemetry into `P27` Service Availability, `P28` Offline Sync Health, `P29` Error & Latency, `P30` Incidents — marking unavailable metrics explicitly as `unavailable`, never `0`).
- **Backup & DR Targets:** RPO ≤ 5 minutes (RDS PITR), RTO ≤ 60 minutes (IaC Terraform + automated restore drills).

---

## 04. Indicative Resource & Delivery Timeline Estimate

Assuming a focused full-stack engineering pod (or Antigravity-accelerated engineering + Product Owner review cadence):

| Phase | Scope | Indicative Duration |
|---|---|---|
| **Stage 02–03** | Master Register, 15 Docs, Figma File 04, Arch Approval | 1–2 Weeks *(In Progress)* |
| **Stage 04** | Monorepo, DB Schema, Auth/OTP, 5-Layer RBAC, PS/PA + UPI QR, Legal Consent Gate, Media Pipeline, Design System & Nav Shells | 3–4 Weeks |
| **Stage 05 — Wave 1** | Marketplace Discovery/Search/Microsites/Compare/Enquiries/Opportunities/Networking/Listing + Billing/Support | 4–5 Weeks |
| **Stage 05 — Wave 2** | Workspaces/Hierarchy/QR Onboarding, Events, Tasks+Evidence, Guests/Companion, Offline QR Scanner + ₹10 Wallet | 5–6 Weeks |
| **Stage 05 — Wave 3** | Ported 2D/3D Venue Engine + Creative Gallery, Itinerary/Travel/Visa/Stay/Transfers/Bulk Ops, Vendors/Inventory/Artists/F&B/Licences/Incidents/Surveys/Closure | 6–7 Weeks |
| **Stage 05 — Wave 4** | Chat, Meta WhatsApp Embedded Signup, Email OAuth/HTML, All 136 Reports + Exports, Ask EV8NT, Provider Web Console | 5–6 Weeks |
| **Stage 06 (Parallel)** | Complete Figma File 03 across all 16 pages + Owner Module-Batch Visual Validation | Runs parallel across Waves 1–4 |
| **Stage 07–08** | Comprehensive Testing (123 journeys / 260 branches / 136 reports / security / offline / load) + AWS Production Readiness | 3–4 Weeks |

*External Lead-Time Critical Path:* Meta Tech Provider / Embedded Signup App Review (2–4 wks), India TRAI DLT SMS registration (1–2 wks), Razorpay UPI QR live KYC (1–2 wks), Legal Counsel policy wording & CA GST/SAC sign-off (2 wks). Start external registrations immediately alongside Stage 04.
