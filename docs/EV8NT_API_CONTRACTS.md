# EV8NT — REST API Contracts Specification

> **Protocol:** REST over HTTPS (TLS 1.3), JSON UTF-8, OpenAPI 3.1 auto-generated from NestJS DTOs.
> **Base URL:** `https://api.ev8nt.com/v1` (Staging: `https://api-staging.ev8nt.com/v1`).
> **Headers:** `Authorization: Bearer <jwt>`, `X-Workspace-Id: <uuid>` (workspace routes), `Idempotency-Key: <uuid>` (all payment, scan sync, registration, and campaign send mutations).
> **Standard Error Envelope:** `{ "error": { "code": "ENTITLEMENT_EXPIRED", "message": "...", "details": {}, "traceId": "..." } }`.

---

## 01. Auth, Identity, Legal & Billing (`/v1/auth`, `/v1/legal`, `/v1/subscriptions`, `/v1/payments`, `/v1/billing`)

| Method & Endpoint | Journey Refs | Auth / Gate | Description |
|---|---|---|---|
| `POST /v1/auth/otp/request` | `ID-01`, `ENQ-01` | Public (Rate-limited) | Request mobile OTP (`+91` DLT SMS) for login, registration, enquiry, or owner succession. |
| `POST /v1/auth/otp/verify` | `ID-01`, `ID-02` | Public | Verify OTP, deduplicate mobile-keyed identity, return JWT + refresh token + pending consent status. |
| `POST /v1/auth/refresh` / `DELETE /v1/auth/session` | `NAV-06` | Refresh Token | Rotate refresh token or revoke active session. |
| `GET /v1/me` / `GET /v1/me/personal-qr` | `ID-02` | Layer 1 | Return universal identity, active PS/PA summary, workspaces, and signed `U_OP` personal QR. |
| `GET /v1/legal/documents` | `LBS-01`, `LBS-03` | Public | List active Terms, AUP, Privacy Notice, Guest Terms with full text, synopsis, and full/synopsis audio URLs. |
| `POST /v1/consents/accept` | `LBS-01`, `LBS-03` | Layer 1 | Record explicit personal affirmative acceptance of exact document version IDs. |
| `GET /v1/subscriptions/overview` | `COM-03`, `LBS-04` | Layer 1 | Return own/funded PS and PA ledgers separately (payer, beneficiary, remaining validity). |
| `POST /v1/payments/upi/intent` | `COM-01`, `COM-02`, `LBS-02`, `BILL-01` | Layer 1 + **Consent Gate** | Generate payable UPI QR for PS (₹4,248), PA (₹177×N), or Event Wallet deposit. Returns `451` if consent absent. |
| `POST /v1/payments/upi/webhook` | `COM-01`–`03` | PSP HMAC Signature | Verify UPI settlement, credit ledger, activate entitlement, generate GST invoice PDF. |
| `POST /v1/subscriptions/ps/:id/reassign` | `COM-04` | Payer + OTP | Reassign residual PS term to validated replacement; preserves original expiry. |
| `POST /v1/subscriptions/pa/:id/reassign` | `COM-05` | PA Payer | Reassign residual PA term to PS-active eligible user. |
| `GET /v1/billing/invoices` / `GET /v1/billing/invoices/:id/pdf` | `LBS-05` | Authorized Payer | List verified paid invoices and download signed statutory PDF. |

---

## 02. Industry Marketplace (`/v1/marketplace`, `/v1/requirements`, `/v1/opportunities`, `/v1/establishments`)

| Method & Endpoint | Journey Refs | Auth / Gate | Description |
|---|---|---|---|
| `GET /v1/marketplace/home` | `VIS-01`, `NAV-01` | Public | CMS sections, collapsible categories, featured merit-based businesses (zero paid rank). |
| `GET /v1/marketplace/search` | `VIS-02`, `VIS-03` | Public | English hybrid natural-language + structured search, dynamic attributes, coverage, PR01 minimum budget filter, list/grid/map payloads. |
| `GET /v1/marketplace/businesses/:slug` | `VIS-04` | Public | Public microsite, credentials, optional Google Business URL, independent service listings, cleared portfolio. |
| `POST /v1/marketplace/compare` | `VIS-05` | Public | Compare compatible businesses/services across common + category attributes (no artificial score). |
| `GET/POST/DELETE /v1/marketplace/saved` | `VIS-05` | Optional / User | Private saved businesses/services shortlist. |
| `POST /v1/requirements` | `ENQ-01`, `ENQ-02` | Public + OTP | Create standalone or multi-service targeted/open requirement. |
| `GET /v1/requirements` / `PATCH /v1/requirements/:id/status` | `ENQ-04`, `ENQ-08` | Visitor / Active PS | Visitor gets **count-only** responses; Active PS gets full respondent details. Repeatable `open/paused/completed` transitions. |
| `GET /v1/opportunities` / `POST /v1/opportunities/:id/respond` | `ENQ-03` | Active PS + Validated Listing | Discover matched requirements and submit quick or structured response. |
| `POST /v1/networking/requests` / `PATCH /v1/networking/requests/:id` | `ENQ-06`, `ENQ-07` | Active PS | First-contact request, accept/reject/block, explicit voluntary contact-card sharing. |
| `POST /v1/establishments` / `PATCH /v1/listings/:id` / `POST /v1/listings/:id/publish` | `LST-01`–`06` | Active PS + `marketplace_listing` | Register Individual/Group/Org, submit validation, manage independent services, PR01 price, coverage, publish/hide. |

---

## 03. Workspace, Events, Tasks, Guests, Scanning, Venue & Mobility (`/v1/workspaces`, `/v1/events`)

| Method & Endpoint | Journey Refs | Auth / Gate | Description |
|---|---|---|---|
| `POST /v1/workspaces` / `GET /v1/workspaces/overview` | `WS-01`, `NAV-03` | 5-Layer Gate | Create workspace, personal overview of authorized tasks/events/alerts. |
| `POST /v1/directory/records` / `POST /v1/qr-onboarding/scan` | `WS-02`, `ID-02` | 5-Layer Gate | Direct add (`info_only` or operational) or scan inviter Personal QR → classify → grant rights + PS/PA check. |
| `POST /v1/associations` / `POST /v1/associations/:id/disassociate` | `WS-03`, `WS-05` | 5-Layer Gate | Mutual business association; disassociation with earlier-of-two retained task evaluation. |
| `PUT /v1/rbac/memberships/:id` / `POST /v1/establishments/:id/succession` | `WS-04`, `COM-06` | 5-Layer Gate / Owner OTP | Assign roles, overrides, cycle-checked reporting manager, or OTP-verified admin succession. |
| `POST /v1/events` (5-field Draft) / `POST /v1/events/:id/activate` / `PATCH /v1/events/:id/schedule` | `EVT-01`–`03` | 5-Layer Gate (`events`) | Draft creation, full activation, multi-space/timezone config, impact-reviewed schedule revisions. |
| `POST /v1/tasks` / `PATCH /v1/tasks/:id/progress` / `POST /v1/tasks/:id/media/:mId/comments` / `POST /v1/tasks/:id/approve` | `TSK-01`–`04` | 5-Layer Gate (`tasks`) | Create/assign tasks, 0–10 progress, timestamped media + descriptions, per-media comment threads, original-assigner approval/return/reapproval. |
| `POST /v1/guests/acquire` / `POST /v1/guests/import-xlsx` / `POST /v1/events/:id/reg-forms` | `GST-01`–`06` | 5-Layer Gate (`guests`) | Guest Acquisition → Validation/Dedupe → Directory + Registration; configurable zero-install web forms; QR issue/revoke. |
| `GET /v1/companion/:token` / `POST /v1/companion/:token/rsvp` / `POST /v1/companion/:token/documents` | `NAV-04`, `GST-03`, `MOB-04` | Free Guest Token | Persistent personalized Guest Companion: RSVP, KYC/passport upload, published itinerary/ticket/voucher/transfer, host-released seat only after check-in. |
| `GET /v1/events/:id/scans/offline-pack` / `POST /v1/events/:id/scans/sync` / `POST /v1/events/:id/gifts/redeem` | `SCAN-01`–`05`, `BILL-01` | `scanning` (incl. `SCAN-05`) | Offline credential pack download, idempotent entry/exit/re-entry scan sync, check-in-gated gift redemption, event wallet reconciliation. |
| `PUT /v1/events/:id/layouts/:lId` / `POST /v1/events/:id/seating/import-xlsx` / `POST /v1/events/:id/seating/reveal` | `VEN-01`–`07`, `GST-07` | 5-Layer Gate (`venue`) | Save 2D geometry (drives basic 3D top view), 4-column XLSX bulk seat mapping, creative gallery/artwork, host-controlled seat disclosure. |
| `/v1/events/:id/{itinerary,travel,stay,transfers,bulk-ops}/*` | `MOB-01`–`10` | 5-Layer Gate | Named activities + optional QR attendance, travel segments/PNR/docs/6m-passport alert/visa/tickets, room blocks/vouchers, transfer manifests/requests, Unified Bulk Ops Centre. |
| `/v1/events/:id/{procurement,inventory,artists,hospitality,licences,incidents,surveys,closure}/*` | `OPS`, `INV`, `ART`, `HOS`, `LIC`, `INC`, `FDB`, `CLO` | 5-Layer Gate | External docs (info status), stock movements, artists, F&B menus/orders, mandatory-copy licences, emergency/incidents, anonymous/identified surveys, controlled closure & read-only archive. |

---

## 04. Communication, Reports, Ask EV8NT & Provider Admin

| Method & Endpoint | Journey Refs | Auth / Gate | Description |
|---|---|---|---|
| `GET/POST /v1/chat/threads` & WS `/chat` | `MSG-01` | Active PS + Scope | Contextual individual/group chat threads (no voice/video). |
| `POST /v1/channels/whatsapp/embedded-signup/complete` / `POST /v1/channels/whatsapp/webhook` | `MSG-02`, `MSG-08` | Channel Admin / Meta Sig | Complete Meta Embedded Signup, map WABA/phone number, receive delivery/read/reply webhooks. |
| `POST /v1/channels/email/connect` / `POST /v1/creatives/upload` / `POST /v1/campaigns` | `MSG-03`–`07` | `communication` | Connect independent business email, upload HTML/media creatives, evaluate dynamic lists at send, schedule/trigger/retry. |
| `GET /v1/reports` / `POST /v1/reports/:reportId/query` / `POST /v1/reports/:reportId/export` | `REP-01`–`05` | 5-Layer Gate + Per-Report ID | Execute any of the 136 canonical reports (Central Hub & Contextual Icon), streaming Excel/PDF exports & scheduled delivery. |
| `POST /v1/ask-ev8nt/query` | `ADM-08`, `LBS-R12` | Scoped / Public | Read-only contextual assistant returning grounded text, chart/map/timeline specs, citations, and permitted deep links. |
| `/v1/provider-admin/{roles,verifications,commercial,cms,moderation,support,exceptional-access}/*` | `ADM-01`–`06` | Provider Hierarchy | Dedicated Provider Web Console APIs with strict immutable audit logging. |
