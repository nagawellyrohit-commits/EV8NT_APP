# EV8NT — Business Logic Reference

> **Authoritative Source:** Figma File 01 (`A6xmXplGljssI7NmYw2cAL`, Consolidated Master `10:3`, Pages `00`–`12`) — Status: **Approved & Frozen**.
> **Governance Rule:** Latest explicitly approved decisions (`PA01`, `BC01`–`BC08`, `PR01`, `BB01`–`BB12`, `VP-Q001`–`Q007`, `CM-Q001`–`Q010`, `CM-UI01`–`UI06`, `TL01`–`TL08`, `LP/EI/FS/EC/GE-Q001`, `UI06-V01`–`V16`, `LBS-R01`–`R12`) supersede conflicting historical decisions.

---

## 01. Foundation, Identity & Commercial Governance (`PA01`, `BB03`, `BB04`, `LBS-R01`–`R09`)

1. **Product Philosophy:** *Discover businesses through EV8NT. Connect with businesses through EV8NT. Manage your business through EV8NT.*
2. **Access Classifications:** Binary platform access — **Visitors** and **Paid Subscribers**. Zero separate free registered user communication tier.
3. **One Mobile-Keyed Universal Identity:** Mobile OTP + deduplication = one natural person (`User ID`), one permanent **Universal Personal Operational QR** (strictly separate from Public Business Listing QR and Event-Specific Guest QR).
4. **Identity vs Establishment vs Workspace:** An Individual Professional, Performing Group/Collective, or Commercial Organization forms an independent establishment. One independent establishment per commercial entitlement; separate properties/branches (e.g., separate hotel properties under one brand) must subscribe independently. No umbrella entitlement or cross-establishment single-admin exception.
5. **Primary Subscription (PS):**
   - Configurable base: **₹300/user/month billed annually = ₹3,600 + 18% GST (₹648) = ₹4,248/year**.
   - Unified marketplace engagement + primary workspace entitlement. No separate paid category listing blocks.
   - Entitlement owner and payer tracked separately (individual or organization funded).
   - **Payer-controlled reassignment:** Transfers residual paid period to validated replacement; preserves original expiry, identity, and audit history.
   - **Expiry:** Suspends all operational access (even if PA remains paid). Marketplace reverts to public view + response/conversation *counts only* (no respondent identity or message details). Only narrowly approved **restricted live scanning/settlement continuity** is excepted.
6. **Paid Association (PA):**
   - Configurable base: **₹150 + 18% GST (₹27) = ₹177/month**, minimum 1 month, whole-month multiples.
   - Required when a different independent business collaborates with an already PS-active user.
   - Active PS required throughout. If PS expires, PA clock continues unchanged (no pause/refund/extension); scoped association restores upon PS renewal within PA term.
   - **Disassociation:** Independent PS and unrelated memberships remain intact. Explicitly retained PA assignments may continue only under the **earlier-of-two rule** (task completion OR PA expiry, whichever comes first, with active PS). Unused residual PA tenure remains payer-reusable/reassignable.
7. **Payment & Mandatory Consent Gate (`LBS-R01`–`R09`):**
   - **UPI QR only** with verified server-side payment ledger, payer verification, and invoice/receipt generation. Zero simulated payments, zero UPI auto-debit, zero subscription wallet.
   - Personal unchecked-by-default explicit acceptance of current Terms of Use, AUP, and Privacy Notice required before generating any payable UPI QR (organization payer purchase authorization is distinct from each funded user's personal consent).
   - Every policy supports: full text, plain-language synopsis, full read-aloud audio, and synopsis read-aloud audio (same approved version).
   - Price/tax revisions apply prospectively only; existing paid terms are always protected.
8. **Administrative Succession:** Owner OTP-verified delegated admin or replacement within remaining paid term; preserves business identity & history; no routine EV8NT provider intervention.

---

## 02. Industry Marketplace (`BC01`–`BC08`, `PR01`, `BB05`)

1. **Marketplace-First Home:** Opens directly without login. Six independent tabs: `Home`, `Explore`, `Saved` *(reconciled from Saved/Favourites)*, `Enquiries`, `Chat`, `My Workspace` (fixed bottom-right). Public Home must never be labeled `"Marketplace"`.
2. **Discovery & Search:** Expandable/collapsible category icons, multi-dimensional taxonomy (categories, specialisations, event types, audiences, CMS-managed tags), English-only hybrid natural-language + structured search, dynamic category attributes, location/radius/service coverage, adaptive list/grid/map views.
3. **Fair Organic Ranking:** Objective credentials and organic relevance only. **Zero paid ranking, zero sponsored placement, zero native ratings or reviews.** Optional external Google Business Profile link only.
4. **Price Discovery (`PR01`):** Exactly **one minimum commercial value**: `Above ₹X` with category-specific pricing basis (e.g., Per Event, Photography Fee). **No price ranges, no upper limits, no fixed-price checkout.**
5. **Public Microsites & Independent Services:** Parent establishment microsite + selectively independent service listings, shareable permanent URL and Business QR, centrally uploaded & proactively moderated media portfolio, optional availability.
6. **Requirements & Opportunity Matching:** Single structured surface for standalone service or consolidated multi-service event requirements. Targeted (1+ selected providers) or open intelligent matching. Repeatable lifecycle: `Open ↔ Pause ↔ Complete ↔ Reopen`.
7. **Protected Identity & Consent Networking:** Unpaid visitors see response/conversation counts only. Active PS unlocks authorized responses/chat. First-contact networking requires recipient acceptance (accept/reject/block). Digital business card & contact details exchanged strictly by explicit consent. Availability shown without exposing PS/PA payment status.
8. **Zero Commercial Intermediation:** EV8NT never collects quotes, bookings, commissions, or B2B settlements between marketplace parties.
9. **Cross-Domain Conversion (`BB05`):** Optionally add marketplace provider to workspace as record-only or mutually authorized relationship, convert accepted opportunity to draft/linked Event ID, or raise contextual workspace-to-marketplace enquiry with explicit field redaction.

---

## 03. Business Workspace & Relationships (`BB01`–`BB06`)

1. **Contextual Roles:** `Partner`, `Client`, `Vendor`, `Team` are relationship-specific roles; one establishment may hold multiple roles across relationships without merging private data.
2. **5-Layer Operational Permission Gate:** Every workspace API call enforces:
   1. Verified identity (`Active User`)
   2. Active entitlement (`Active PS` + applicable `PA` or primary relationship)
   3. Active membership in target workspace/association
   4. Module & action-level permission (predefined/custom role + bounded delegation/overrides)
   5. Resource scope (`Workspace → Client/Own → Event → Record`)
3. **Information-Only Records:** Directory records (contacts/team/clients/vendors) can exist free without operational login until classified, entitled, and granted rights.
4. **Organisational Hierarchy:** Flexible Reporting Manager (may be unassigned; cycle prevention enforced). Designation suggests role, never grants authority.
5. **Single Central Event ID:** Shared collaborations link to one authoritative Event ID with independent organization-scoped operations; no duplicate event creation and no event-transfer feature.

---

## 04. Event, Task & Guest Operations (`BB06`, `BB07`)

1. **Event Lifecycle:**
   - **Draft (5 required fields):** Event Name, Client/Own, Type, Start Date, End Date.
   - **Activation:** Adds Start/End Time, Indoor/Outdoor/Both, Domestic/International, Country, City, Venue, Space Type/Name, Address, Approx Pax (may be TBC), Banner; optional multi-destination/multi-space & destination timezones.
   - **Three Independent Status Axes:** Confirmation (`Tentative`/`Confirmed`/`On Hold`/`Postponed`/`Cancelled`), Lifecycle (`Draft`/`Active`/`Concluded`/`Closed`), Schedule Phase (`Pre`/`During`/`Post`).
   - Automatic execution conclusion at scheduled end (expires Event QR); authorized post-event reconciliation & final closure remain separate. No automatic cascading reschedule engine (`R07.45`, `R08.30`).
2. **Task Lifecycle:**
   - Context: Event (phase/category), Client-only, or Standalone.
   - State machine: `Unassigned → Assigned / In Progress (0–10) → Submitted → Approved (by original assigner)`. Return with reason for revision/resubmission. Editing a completed task triggers reapproval. No mandatory acceptance gate; assignee may raise concerns.
   - Evidence: Multiple photos/videos with real timestamps, optional per-item description, and per-media comment/reply threads. Primary controls completion; collaborators contribute evidence under rights.
3. **Guest Acquisition, Directory, Companion & Scanning (`BB07`):**
   - **Guest Acquisition precedes Directory:** Acquire (manual, validated Excel, existing directory, configurable zero-install web link/QR, walk-in, companion) → Validate & Dedupe → Client Permanent Guest Directory (`Guest ID`) + separate `Event Registration ID`.
   - **Free Guest Companion:** Persistent personalized web microsite + optional app access independent of paid subscription. Host controls which modules are published per guest.
   - **Camera-First Scanning & Offline Continuity:** Free-text Gate (e.g., `Gate 1-A`), distinct `Entry` (track entry/exit/re-entry) and `Gift` modes, top-right manual search, immediate camera return. Gift redemption strictly requires prior valid check-in. Offline durable queue reconciles idempotently on server.
   - **Guest Check-In Wallet & Charging:** Event creator workspace receives **first 50 confirmed unique main-event check-ins free**, then **₹10 per additional distinct guest** (`estimate = max(0, expectedPax - 50) × ₹10`). Excludes repeat scans, re-entry, gifts, named activity scans, and retries. Low/exhausted balance warns but **never interrupts authorized live scanning**. Applicable tax shown separately; offline sync finalizes no-show and ledger settlement.
   - **Restricted Live Scanning Exception:** PS/PA expiry during an active live event permits *only* authorized live scanning through scheduled event conclusion (unless revoked).
   - **Seat Disclosure Rule:** Never shown upon registration. Revealed only at/after valid check-in when the hosting client explicitly chooses manual or trigger release.

---

## 05. Venue Planning, 3D Top View & Mobility (`BB08`, `VP-Q001`–`Q007`, `TL01`–`TL08`)

1. **Authoritative 2D Layout & Basic 3D Top View:** Marketplace venue master + private venue library; scaled dimensions (L/W/H), floorplan reference, zones, stage/doors/consoles/counters/clearances; round tables (4/6/8), sofas (2/3), theatre rows, mixed zones; stable Seat IDs; 4-column XLSX bulk mapping (`Seat Set Number`, `Seat Set Name`, `Guest ID`, `Mobile Number`). Synchronized **basic 3D top view** derived strictly from operational geometry.
2. **Area-Wise Creative Gallery & Production Artwork:** Dynamic area tags with external 3D renders/photos/videos (any angle) + structured artwork specs/versions & optional flat superimposition. Reference only — never alters authoritative seating geometry; no creative approval workflow.
3. **Named Activity Itinerary (`TL06`, `TL08`):** Every itinerary item has a unique `Activity ID` and actual name (never AM/PM or grouped bus buckets). Optional separate Activity QR; disabled QR = `not recorded` (never inferred absent); guests can rejoin subsequent activities; zero event check-in charge.
4. **Travel, Visa, Accommodation & Transfers (`TL01`–`TL08`):**
   - Secure persistent personalized guest form for KYC/passport/allied docs; **6-month passport validity warning** notifies host & guest. Visa stages: `In Process`, `Applied`, `Query`, `Rejected`, `Reapply`, `Approved`, `Not Required`.
   - Bulk PDF/image/Excel ticket upload → extraction → Guest ID mapping → ambiguity review → private individual publication.
   - External room blocks + intelligent bulk rooming; room number withheld until host publishes (pre-tour or check-in).
   - Confirmed arrivals → intelligent group/individual transfer suggestions → coordinator confirms external vehicle/driver → scoped driver manifest & guest pickup notice; manual or optional QR boarding (no live GPS/flight telemetry).
   - **Unified Bulk Operations Centre (`TL07`):** Independent imports for visa, ticket, hotel, rooming, transfer, and itinerary with preview, partial-row/field selective updates, untouched value preservation, and reviewed sync.

---

## 06. Extended Operations, Comms, Reporting & Provider Governance

1. **Vendor Procurement (`UI06-V12-R01`):** Operational requirements & delivery evidence; optional upload of externally exchanged quotation/work-order docs with internal informational status (`Approve`/`Negotiate`/`Disapprove`) only — zero platform contracting, binding negotiation, or B2B payment.
2. **Inventory, Artists, Hospitality, Licences, Incidents, Surveys, Closure:**
   - Inventory: reusable + event stock, station allocations (gifts/F&B), movement/return/loss reconciliation (no valuation/accounting).
   - Artists/Speakers: directory, riders, sessions, rehearsals, linked tasks/travel/licences (no royalties/booking).
   - Hospitality: `None` / `Menu-View` / `Order-Enabled`; complimentary or externally settled; station routing (no POS).
   - Licences: standard/custom; **mandatory obtained licence copy before marking `Obtained`**; validity & renewal alerts (not compliance certification).
   - Incidents: verified location emergency directory (selective guest publication) + incident reporting/assignment/escalation (no live dispatch).
   - Feedback Surveys: event & standalone; anonymous vs identified disclosed upfront; anonymous identities strictly non-reconstructable; post-event survey can outlive expired Event QR.
   - Closure: automatic conclusion at scheduled end → offline reconciliation → review activated modules only (inactive = N/A) → mandatory platform charge settlement → immutable read-only versioned archive.
3. **Communication & Media (`CM-Q001`–`Q010`, `CM-UI01`–`UI06`):**
   - Inbuilt contextual individual/group chat (no voice/video calls).
   - **Mandatory Launch WhatsApp Business:** Official Meta Embedded Signup inside EV8NT, separate business ownership, delegated sender authorization, approved templates, two-way replies, direct Meta billing (zero EV8NT resale/markup).
   - **Mandatory Launch Email:** Supported business email provider onboarding, sender/domain verification, HTML emailer upload + conventional compose, direct provider billing (no full mailbox or design editor).
   - Proactive malware + explicit/sensitive content moderation (image/video/text/OCR); pending public media never silently published.
4. **Reporting (136 Reports) & Ask EV8NT (`UI06-V16`, `LBS-R12`):** Single canonical definition across Central Hub + Contextual Icon; actual vs provisional/unavailable/N/A (no fabricated data, no zero for unknown). Read-only contextual `Ask EV8NT` assistant (text + charts/maps/timelines + authorized deep links; zero autonomous writes/approvals; refuses PII/OTP/unrelated queries).
5. **Provider Administration (`BB11`):** Dedicated desktop web console + selective mobile admin; backend-bootstrapped Master Admin (`Hiren Jhaveri`); CMS & dynamic masters; commercial config (prospective only); verification/moderation/support queues; explicit purpose-limited, time-bound, auditable exceptional access (never blanket access to private business/guest data).

---

## 07. Explicit Launch Exclusions (11 Deferred Phase-2 Capabilities — `DP01`)

| Ref ID | Excluded Capability |
|---|---|
| `R07.45` | Automatic cascading dependency resolution |
| `R08.29` | Mandatory prerequisite task restrictions |
| `R08.30` | Cascading dependency rescheduling |
| `R08.31` | Employee workload and capacity planning |
| `R09.64` | Local event server infrastructure |
| `R11.31` | Complex waitlist prioritisation rules |
| `R11.34` | Complex conflict-resolution workflows |
| `R12.19` | Direct live flight/travel booking & live rates (future limited internal API only; never public travel marketplace) |
| `R13.11` | Direct hotel booking, live rates & PMS integrations |
| `R14.13` | Live GPS, live traffic, advanced route optimisation & direct ride booking |
| `R16.08` | Advanced sourcing, bidding & automated procurement |
