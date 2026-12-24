# EV8NT — Consolidated Implementation Audit (24 Dec 2026)

> **Product & Owner:** EV8NT — Unified Industry Marketplace & Business Management Platform (`Storytellers Branding and Advertising Pvt. Ltd.`, Master Admin: `Hiren Jhaveri`).
> **Audit Policy:** Strict evidence-based classification. No arbitrary completion percentages. Mock controllers removed from `apps/api` (`core.controllers.ts` now exposes only `HealthController`). A feature is marked **Completed** ONLY when backed by real database persistence, live API endpoints, server-side rules/validation, frontend UI, and automated tests.

---

## 01. Status Legend

| Status | Meaning |
|---|---|
| **Completed** | Implemented end-to-end across Prisma PostgreSQL 16 schema, live NestJS REST API, Web and/or Native Mobile UI, and verified by automated tests. |
| **Partially Implemented** | Core backend/DB and primary UI flows are working, with specific secondary screens, deep sub-workflows, or physical device QA remaining. |
| **Pending** | Not yet executed in this environment; engineering path is clear and unblocked (e.g., macOS/EAS build, extended load soak). |
| **Blocked** | Strictly awaiting external credentials, merchant/regulatory approval, statutory CA/legal sign-off, or explicit owner deployment authorisation. |

---

## 02. Domain-by-Domain Feature Audit

### Domain 01 — Universal Product Foundation

| Feature / Rule | Ref IDs | Status | Evidence & Notes |
|---|---|---|---|
| Public Marketplace-First Root & `DEC-01` Navigation | `NAV-01`–`05` | **Completed** | `Home \| Explore \| Saved \| Enquiries \| Chat \| My Workspace` (bottom-right) ↔ Workspace `Overview \| Events \| Scan \| Tasks \| Marketplace` across Web & Native Expo Mobile. |
| Mobile-Keyed Universal Identity, OTP, Session Refresh & Revocation | `ID-01` | **Completed** | `POST /v1/auth/otp/request`, `POST /v1/auth/otp/verify`, `GET /v1/auth/me`, `POST /v1/auth/refresh`, `POST /v1/auth/logout` with HMAC-signed tokens & PostgreSQL `Session` revocation. Live SMS gateway blocked on MSG91/DLT. |
| Signed Universal Personal Operational QR (`U_OP`) | `ID-02` | **Completed** | HMAC-SHA256 `ev8nt://u/...` generation & strict server-side signature validation on onboarding; tampered QR returns `HTTP 403`. |
| Legal Document Versioning & HTTP 451 Consent Gate | `LBS-01`–`04` | **Completed** | Append-only `UserConsent`, `GET /v1/legal/active`, `GET /v1/legal/check/:userId`, `POST /v1/consents/accept`, strict `HTTP 451` gate prior to UPI QR generation. Final legal text/audio blocked on legal counsel & AWS Polly IAM. |
| Primary Subscription (`₹3,600 + 18% GST = ₹4,248/yr`) & Paid Association (`₹150/mo + 18% GST = ₹177/mo`) | `COM-01`–`04` | **Completed** | `LegalBillingDbService`, PA-requires-PS gate (`403`), payer-controlled PS reassignment preserving exact original expiry, configurable tariff table. |
| Idempotent UPI QR Reconciliation & Double-Entry Ledger | `LBS-07`–`08` | **Completed** | HMAC webhook auth (`401` on forged), 5-way concurrent race tested (strictly 1 invoice + balanced debit/credit/tax ledger). Live Razorpay merchant KYC blocked on owner. |
| 5-Layer Server Permission Gate & Bounded Delegation | `NAV-06`, `WS-07` | **Completed** | `OperationalPermissionGuard` + `validateBoundedDelegation` preventing privilege escalation + `SCAN-05` live continuity exception. |
| Light / Dark / System Mode & 5-Palette Theme Studio | `THEME-01`–`02` | **Completed** | 34 semantic tokens, 5 palettes × Light/Dark × 4 surface treatments, strictly opaque high-contrast overrides on QR scanner, Guest Pass, UPI & incidents. |
| Live MSG91 SMS / OTP & AWS Polly Policy Audio | `EXT-01`, `EXT-05` | **Blocked** | Clean provider adapters implemented and sandbox-verified; production dispatch blocked on owner MSG91/TRAI DLT registration & AWS Polly IAM credentials. |
| Live Razorpay UPI QR Merchant Production Activation | `EXT-02` | **Blocked** | Sandbox HMAC adapter & webhook reconciliation verified; production keys blocked on owner merchant KYC approval. |
| CA-Confirmed Guest Check-In GST & SAC Treatment | `DEC-03` | **Blocked** | Configurable in `CommercialConfig` (`50 Free + ₹10/additional distinct guest`); production GST/SAC lock awaits CA sign-off. |

### Domain 02 — Industry Marketplace

| Feature / Rule | Ref IDs | Status | Evidence & Notes |
|---|---|---|---|
| Zero-Login Public Marketplace Home & Expandable Category Grid | `VIS-01`–`02` | **Completed** | `GET /v1/marketplace/home`, `GET /v1/marketplace/categories`, expandable/collapsible grid in `MarketplaceApp.tsx` & `MarketplaceHomeScreen.tsx`. |
| Search, Dynamic Filters, `PR01` (`Above ₹X` only) & Zero Native Ratings | `VIS-02`, `BC02` | **Completed** | `GET /v1/marketplace/search` with 3 composite PG16 indexes (`sustained 10×10: p50=4.9ms / p95=7.3ms`, `0%` errors). |
| Public SEO Business Microsites | `VIS-04` | **Completed** | Next.js SSR `/businesses/[slug]`, `GET /v1/establishments/:slug`, native `BusinessMicrositeScreen.tsx`. |
| Saved Shortlist (`SavedItem`) | `VIS-03` | **Completed** | `GET /v1/saved`, `POST /v1/saved`, `DELETE /v1/saved/:userId/:targetType/:targetId` live PG16 verified. |
| Requirements, Opportunity Matching & Visitor Count-Only Masking | `ENQ-01`–`08` | **Completed** | `GET/POST /v1/requirements`, `PATCH /v1/requirements/:id/status`, `POST /v1/requirements/:id/responses`; unpaid viewers strictly receive `responseCount` only (`responses: null`). |
| Business Networking Requests | `NET-01` | **Completed** | `GET/POST /v1/networking/requests`, `PATCH /v1/networking/requests/:id/respond` with mutual contact-card consent flags. |
| Business Registration, Auto-KYC Case & Independent Service Listings | `LST-01`–`06` | **Completed** | `POST /v1/establishments` (auto-creates `VerificationCase`), `POST /v1/establishments/:id/services` (enforces positive `minCommercialValueInr`). |
| Comparison Drawer & Multimedia Portfolio Upload UI | `VIS-05` | **Partially Implemented** | Backend supports listings & media moderation; rich drag-and-drop S3 presigned multimedia gallery upload UI awaits S3 bucket provisioning + polish. |

### Domain 03 — Business Workspace

| Feature / Rule | Ref IDs | Status | Evidence & Notes |
|---|---|---|---|
| Workspaces, Team/Client/Vendor Directory & Members | `WS-01`–`04` | **Completed** | `GET/POST /v1/workspaces`, `GET/POST /v1/workspaces/:id/directory`, `GET /v1/workspaces/:id/members`, Web `WorkspacePreview.tsx` & native `WorkspaceDirectoryHierarchyScreen.tsx`. |
| Personal QR Onboarding, Cycle-Checked Hierarchy & `WS-05` Disassociation | `WS-05`–`07` | **Completed** | `POST /v1/workspaces/:id/members/onboard-qr`, `PATCH .../manager` (DFS cycle rejection `400`), `POST .../disassociate` (`min(PA_expiry, PS_expiry)`). |
| Event Creation, Wallet, Tasks, 0–10 Evidence & Assigner Approval | `EVT-01`–`03`, `TSK-01`–`04` | **Completed** | `POST /v1/events`, `POST /v1/tasks`, `PATCH /v1/tasks/:id/progress`, `POST /v1/tasks/:id/decision` (strict assigner-only approval), Web & Mobile UIs. |
| Guest Registration, Zero-Install Guest Companion & Live RSVP | `GST-01`–`07` | **Completed** | `GET/POST /v1/events/:id/guests`, `/g/[token]` interactive RSVP (`POST /v1/companion/:token/rsvp`), host Seat & Room disclosure toggles, native `GuestCompanionScreen.tsx`. |
| High-Contrast Live Hardware QR Scanner (`expo-camera`), Offline Sync & Gift Gating | `SCAN-01`–`05`, `BILL-01` | **Completed** | Real `expo-camera` `CameraView` in APK, `4-scope` QR parser, local duplicate block, transactional `POST /v1/events/:id/scans/sync` (`50 Free + ₹10`), check-in-gated gift redemption (`₹0`), `SCAN-05` continuity. |
| 2D Venue Planner, Basic 3D Top View, Collision & 4-Col XLSX Export | `VEN-01`–`07` | **Completed** | Ported `@ev8nt/venue-engine`, `POST /v1/events/:id/venue-layouts`, `GET /v1/venue-layouts/:id/seating-export`, interactive Web 2D/3D canvas. |
| Travel, Visas, 6-Month Passport Warning, Accommodation, Transfers & Bulk Guests | `MOB-01`–`10` | **Completed** | `GET /v1/mobility/events/:id` + full `POST` APIs, `WorkspacePreview.tsx` `Travel & Stay` tab, `MobilityAndVenueScreen.tsx`. |
| Vendor Requirements, Production Inventory, Artists & Hospitality F&B | `OPS`, `INV`, `ART`, `HOS` | **Completed** | `GET /v1/ops/events/:id` + full `POST`/`PATCH` APIs, `WorkspacePreview.tsx` `Inventory & F&B` tab, `ExtendedOpsCampaignsScreen.tsx`. |
| Licences (`LIC-01`), Incidents (+ Resolve), Anonymous Surveys (`E56`) & Closure (`E60`) | `LIC`, `INC`, `FDB`, `CLO` | **Completed** | `GET /v1/events/:id/governance`, mandatory copy check (`400`), `PATCH /v1/incidents/:id/resolve`, `respondentUserId = NULL` shield, immutable closure snapshot. |
| Real Physical Device Camera / Low-Light / Offline Kill-Switch QA | `QA-MOB-01` | **Pending** | Android 15 APK built (`76.25 MB`, `BUILD SUCCESSFUL`); awaits hands-on testing on physical Android hardware. |
| Production Artwork Versioned Proofing & Creative Area Gallery Upload UI | `VEN-06` | **Partially Implemented** | Schema/versioning API present; dedicated multi-file S3 creative proofing viewer remains to be expanded once S3 buckets are authorized. |

### Domain 04 — Unified Communication & Media

| Feature / Rule | Ref IDs | Status | Evidence & Notes |
|---|---|---|---|
| Contextual Inbuilt Chat & Quarantine-Safe Media Screening | `MSG-01`–`03`, `ADM-05` | **Completed** | `GET /v1/chat/threads`, `GET /v1/chat/threads/:id/messages`, `POST /v1/chat/messages` (PS check on marketplace chat, quarantine block `403`), `POST /v1/media/moderate`. |
| Campaign Templates, Meta Template `403` Gate & Dynamic Guest QR Links | `MSG-04`–`08` | **Completed** | `GET /v1/campaigns/workspace/:id`, `POST /v1/campaigns/templates`, `POST /v1/campaigns` (`403` on unapproved WhatsApp template, dynamic `/g/:token` injection), verified live in Headless Chrome E2E! |
| Live Two-Way Meta WhatsApp Cloud API Production Dispatch | `EXT-03` | **Blocked** | Adapter & approval gate complete; live outbound/webhook activation blocked on Meta Business Verification & WhatsApp Embedded Signup approval. |
| Live Google / Microsoft OAuth & AWS SES Production Email | `EXT-04` | **Blocked** | Channel registration & HTML template storage complete; live OAuth verification & SES production exit blocked on owner credentials. |

### Domain 05 — Reports, Dashboards & Intelligence

| Feature / Rule | Ref IDs | Status | Evidence & Notes |
|---|---|---|---|
| All 136 Canonical Reports (Explicitly Including `U06`) & 37 Hubs | `REP-01`–`04` | **Completed** | All 136 bound to live PostgreSQL 16 SQL queries; verified on **both** empty DB (zero crashes/zero NaN) and populated fixtures (`p50=44.1ms / p95=56.1ms` under 100x burst). |
| Multi-Format Report Exports (`CSV`, `Excel`, `PDF-HTML`, `JSON`) + `REP-05` Redaction | `REP-05` | **Completed** | `ReportExportService` automatically strips `otp`, `password`, `secret`, `passportnumber`, `qrnonce`, `encryptedcredentials`, `refreshtoken` across all 4 formats (unit tested + benchmark verified). |
| Read-Only Tenant-Scoped Ask EV8NT Grounding | `AI-01` | **Completed** | `POST /v1/ask-ev8nt/query` cites live SQL reports, blocks cross-workspace queries (`403`), zero mutations. Live LLM phrasing adapter (Bedrock/Gemini) blocked on API key. |

### Domain 06 — Provider Administration & Governance

| Feature / Rule | Ref IDs | Status | Evidence & Notes |
|---|---|---|---|
| Dedicated Desktop Provider Governance Web Console | `ADM-01`–`08` | **Completed** | Full live console (`apps/web-provider-admin`): Overview, Versioned Commercial Tariffs & GST, KYC Verification Queue, Dynamic Category CMS, Support Tickets, Media Quarantine Decisions, Audited Exceptional Access Grant Creator, Immutable Audit Log, and All 136 Reports with multi-format exports. |
| Privacy-Preserving Exceptional Access Shield (`P23`) | `ADM-06`–`07` | **Completed** | Zero default access to private chats/ops; requires Support Ticket ID + written justification + TTL `≤ 240 min` + permanent `AuditLog` + `P23` report. |

---

## 03. Platform Distribution & Infrastructure Audit

| Deliverable | Status | Evidence / Next Action |
|---|---|---|
| **NestJS REST API (`apps/api`)** | **Completed** | Zero mock controllers; production `404` guard on `/v1/dev/preview-context`; Dockerfile ready; all 8 workspace typechecks pass. |
| **Web Marketplace, Microsites, Workspace & Guest Companion (`apps/web-marketplace`)** | **Completed** | Next.js `14.2.28` / React `18.3.1` production build green; verified live in real Headless Google Chrome E2E (`5/5` flows, `0` runtime errors). |
| **Provider Administration Console (`apps/web-provider-admin`)** | **Completed** | Next.js `14.2.28` / React `18.3.1` production build green; full CRUD console wired to `GET /v1/provider/overview`. |
| **Native Android Standalone APK (`apps/mobile`)** | **Completed (Build Verified)** | `releases/ev8nt-dev-preview-android.apk` (`76.25 MB`, Android 15 / API 35, Hermes bytecode, `expo-camera`, 12 native live-wired screens). Needs physical device install QA. |
| **Native iOS Development / TestFlight Build** | **Blocked / Pending** | `apps/mobile/eas.json` & `app.json` configured (`asia.thestorytellers.ev8nt`, `NSCameraUsageDescription`). Compiling signed `.ipa` requires macOS Xcode or Expo EAS Cloud + Apple Developer account (cannot run on Windows host). |
| **AWS Mumbai (`ap-south-1`) Infrastructure-as-Code** | **Completed (Staged Only)** | `infra/terraform/ap-south-1/{main,variables}.tf` + `.github/workflows/ci-verify.yml`. Zero chargeable resources provisioned pending explicit owner approval. |

---

## 04. Exact Owner Actions Required to Exit `Blocked` State (No Code Dependency)

1. **MSG91 & TRAI DLT:** Register entity/headers/OTP template IDs and supply API key.
2. **Razorpay Merchant Onboarding:** Complete KYC and provide live API key, secret & webhook signing secret for UPI QR.
3. **Meta Business Verification:** Complete WABA Embedded Signup & approve WhatsApp templates (`ev8nt_invite_v1`, etc.).
4. **Email OAuth / AWS SES:** Complete Google Workspace / Microsoft 365 OAuth app verification & request AWS SES production access in `ap-south-1`.
5. **Legal & CA Confirmation (`DEC-03`):** Approve final Terms/AUP/Privacy texts (for Polly audio) and confirm GST/SAC classification on the ₹10 guest check-in fee.
6. **Apple Developer Account / EAS Token:** Required to compile and distribute the signed iOS TestFlight build.
7. **Deployment Approval:** Explicit go-ahead before running `terraform apply` on AWS Mumbai (`ap-south-1`) and cutting over DNS.
