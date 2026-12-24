# EV8NT — Consolidated Decision Register

> **Purpose:** Preserves every approved product/architectural decision reference cited across Figma Files 01, 02, and 03, and tracks open owner decisions required during execution.

---

## 01. Approved & Frozen Product Decisions (From Files 01 & 02)

| Decision Family | Governing Scope | Authoritative Summary | Status |
|---|---|---|---|
| `PA01-Q001`–`Q009` | Platform Identity, Access & Ecosystem | Binary Visitor / Paid Subscriber model; no free registered tier; annual PS ₹3,600+GST; payer reassignment; owner-OTP succession; India-first English-only launch, global-ready architecture. | **Approved & Frozen** |
| `BC01`–`BC08` | Industry Marketplace | Marketplace-first public Home (never labeled "Marketplace"); 6 independent tabs; collapsible categories; organic ranking only (no native ratings/paid rank); public microsites + independent services; requirements lifecycle (`Open/Pause/Complete/Reopen`); unpaid count-only mask; consent-based networking & contact exchange. | **Approved & Frozen** |
| `PR01` | Price Discovery | Single minimum commercial value (`Above ₹X` + category-specific basis); no price range, upper limit, or checkout. | **Approved & Frozen** |
| `BB01`–`BB05` | Workspace, PS/PA & Cross-Domain | Contextual roles (`Partner/Client/Vendor/Team`); independent establishment entitlement; PA ₹150/mo+GST (whole months, requires active PS); earlier-of-two PA disassociation continuity; optional marketplace-to-workspace conversion & redacted contextual enquiries. | **Approved & Frozen** |
| `BB06`–`BB08` | Events, Tasks, Guests & Venue | 5-field Draft vs Activation; single central Event ID; 0–10 task progress + per-media descriptions/comments + original-assigner approval; Guest Acquisition precedes Directory; first 50 distinct check-ins free then ₹10/guest wallet; restricted live scan continuity on expiry; host-controlled post-check-in seat reveal. | **Approved & Frozen** |
| `VP-Q001`–`Q007` | Venue Planner & 3D | Authoritative 2D geometry + synchronized basic 3D top view; separate area-wise creative gallery & artwork specs (no creative approval workflow); 4-column XLSX bulk seat mapping. | **Approved & Frozen** |
| `TL01`–`TL08` | Itinerary, Travel, Stay & Transfers | Actual named Activity IDs (never AM/PM buckets); secure guest KYC/passport form + 6-month passport expiry alert; bulk ticket extraction & Guest ID mapping; host-controlled room disclosure; confirmed-arrival transfer suggestions; Unified Bulk Operations Centre. | **Approved & Frozen** |
| `UI06-V12-R01`, `Q156`–`Q159` | Procurement, Inventory, Artists & F&B | Optional external quotation/work-order docs with internal informational status only (no contracting/B2B payment); stock movements/reconciliation (no valuation); artist engagement; F&B menu/order with external settlement (no POS). | **Approved & Frozen** |
| `LP/EI/FS/EC/GE-Q001`, `UI06-V13-R01` | Governance, Closure & Guest Experience | Mandatory obtained licence copy; verified emergency directory + incident tracking; anonymous/identified surveys; automatic execution conclusion + separate authorized closure; free persistent Guest Companion. | **Approved & Frozen** |
| `CM-Q001`–`Q010`, `CM-UI01`–`UI06` | Communication & Media | Inbuilt contextual chat; launch-mandatory official Meta Embedded Signup WhatsApp + independent business email onboarding; direct third-party billing (superseding historical Q154/Q155); external HTML/media upload; dynamic audience evaluation at send. | **Approved & Frozen** |
| `BB10`, `UI06-V16`, `REF070`/`079` | Reporting & Intelligence | 136 canonical reports across 8 role families; 37 report hubs; single canonical definition via Central Hub + Contextual Icon. | **Approved & Frozen** |
| `BB11`, `GOV-G01`–`G05`, `APP-MODE` | Provider Admin, Moderation & Theme Studio | Master Admin Hiren Jhaveri bootstrapped server-side; dedicated Web Console + selective mobile admin; proactive media moderation; 5 palettes × Light/Dark + 4 treatments Theme Studio; read-only `Ask EV8NT`. | **Approved & Frozen** |
| `UI00-Q002`, `LBS-R01`–`R12` | Legal, Billing & Support | Public Legal Centre; full text + synopsis + full/synopsis audio; mandatory personal acceptance before UPI QR payment; GST invoices/receipts; contextual billing dispute support. | **Approved & Frozen** |
| `DP01` (`R07.45`..`R16.08`) | Launch Boundaries | 11 explicitly deferred Phase-2 capabilities; single integrated commercial launch without mandatory external pilot. | **Approved & Frozen** |

---

## 02. Ownership Transfer Directive Decisions (`REF:277` — Active)

| ID | Decision | Status |
|---|---|---|
| `OWN-01` | Complete development ownership transferred to Antigravity (File 03 completion, File 04 creation, Frontend, Backend, DB, Integrations, Testing, Deployment). Zero dependency on ChatGPT. | **Approved (24 Dec 2026)** |
| `OWN-02` | Preferred technical stack: React Native + Expo (Mobile), Next.js (Web), Node.js + NestJS (Backend), PostgreSQL (DB), REST API, AWS Mumbai (`ap-south-1`), Modular TypeScript Monorepo. | **Direction Approved — Final Arch Validation Pending** |
| `OWN-03` | Legacy Flutter `EV8NT_APP` preserved; proven 2D venue geometry, seating, collision, XLSX, gift/entry separation, and date/time algorithms ported and regression-tested. | **Approved** |
| `OWN-04` | Fix File 03 SVG icon rendering defect by using clean stroked Lucide vector icons bound to semantic palette variables. | **Approved** |
| `OWN-05` | Reconstruct missing File 03 screens using File 03 foundations & File 02 journeys, explicitly tagged `Reconstructed — Pending Owner Visual Validation` and grouped by module. | **Approved** |

---

## 03. Open Owner Decisions Requiring Explicit Approval

| ID | Topic | Recommended Option | Alternatives | Impact |
|---|---|---|---|---|
| `DEC-01` | **Navigation Label Reconciliation** | **APPROVED (24 Dec 2026 — REF:278):** Marketplace = `Home \| Explore \| Saved \| Enquiries \| Chat \| My Workspace`; Workspace bottom-right switch = **`Marketplace`**; public landing stays `Home`. | Reconciled in File 03 Page 00 master footers, docs, and implementation. |
| `DEC-02` | **Git Repository & Branch Strategy** | **APPROVED (24 Dec 2026 — REF:278):** Dedicated `ev8nt-v2` branch inside `nagawellyrohit-commits/EV8NT_APP`; `main` & complete Flutter code preserved untouched with tag `legacy/bnz-one-flutter`. | Unblocks Stage 04 TypeScript monorepo initialization. |
| `DEC-03` | **Guest Check-In GST & SAC Code** | **CONFIGURABLE (Pending CA Confirmation):** Keep configurable in `commercial_configs` (`guest_checkin_gst_rate`, `guest_checkin_sac_code`); owner obtaining CA sign-off. | Zero hardcoded tax rate; required before live GST invoices (`LBS-R08`, `P12`). |
| `DEC-04` | **Indian UPI QR PSP Selection** | **PREFERRED DIRECTION APPROVED (Sandbox/Adapter):** **Razorpay** dynamic UPI QR behind replaceable payment adapter; no paid production activation without owner approval. | Owner onboarding Razorpay merchant KYC in parallel. |
| `DEC-05` | **Meta WhatsApp Tech Provider & SMS DLT** | **PREFERRED DIRECTION APPROVED (Sandbox/Adapter):** **Meta WhatsApp Embedded Signup** + **MSG91** India TRAI DLT OTP behind replaceable adapters. | Owner executing Meta Business Verification & MSG91/DLT registration in parallel. |
| `DEC-06` | **Launch Business Email Providers** | **PREFERRED DIRECTION APPROVED (Sandbox/Adapter):** **Google Workspace OAuth** + **Microsoft 365 OAuth** + **AWS SES / approved SMTP** behind replaceable channel adapter. | Evaluate OAuth scopes & feasibility during Stage 05 Wave 4. |
| `DEC-07` | **Legal Policy Copy & Audio Read-Aloud (`LBS-R01`–`R02`)** | **PREFERRED DIRECTION APPROVED:** Lawyer-approved Terms/AUP/Privacy/Guest Terms + **AWS Polly** version-locked audio adapter (subject to suitability). | Owner preparing lawyer-approved legal copy in parallel. |
| `DEC-08` | **Ask EV8NT LLM Provider** | **APPROVED PROVIDER-INDEPENDENT ARCHITECTURE:** Evaluate **AWS Bedrock** and **Google Gemini** behind pluggable read-only LLM adapter with PII redaction & zero mutation tools. | Zero vendor lock-in; production activation requires owner approval. |
