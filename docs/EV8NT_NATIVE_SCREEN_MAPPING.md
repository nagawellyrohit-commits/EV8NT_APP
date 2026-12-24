# EV8NT — Native Mobile Screen-by-Screen Mapping & Provenance Register

> **Primary Product:** Native React Native + Expo SDK 52 (`apps/mobile`, Android & iOS). Web (`apps/web-marketplace`) is retained as a secondary platform.
> **Provenance Governance:** Strictly separates **Original Approved Figma File 03 Specimens** (Page `01`) from **Reconstructed / Pending Visual Validation** screens. No Figma files are being created or modified further.

---

## 01. Original Owner-Approved Specimens (Figma File 03 · Page `01` — 7 Screens)

| # | Original Approved Specimen (Figma File 03 Node) | Native React Native Implementation | Fidelity Status | Verified Reference |
|---|---|---|---|---|
| 1 | **Home · Visitor** (`3:1123`) | [MarketplaceHomeScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/MarketplaceHomeScreen.tsx) + [App.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/App.tsx) | **Implemented — Matched to Original** (authentic `ev8nt_logo_white.png`, `Mumbai` picker + `Ask EV8NT` pill, soft search bar, luxury Indian wedding hero banner + white `Explore Venues ↗` CTA, 4→8 soft-tinted Lucide squircle category icons, full-width `#833E60` `Post a Requirement →`, photo-backed `Discover Businesses` cards, 6-tab bottom bar with top plum indicator) | Pending physical device / accelerated emulator screenshot |
| 2 | **Service Results / Wedding Venues** (`3:1797`) | [ApprovedResultsScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ApprovedResultsScreen.tsx) | **Implemented — Matched to Original** (`← Explore` + `Ask EV8NT`, `Wedding Venues`, `Filters (3)` / `Relevance` / List+Grid toggle, overlay heart photo cards, `Above ₹X` + `Per Event`, disclaimer, `Compare Saved Venues` CTA) | Wired to `Explore` tab |
| 3 | **Dynamic Venue Comparison** (`3:1421`) | [ApprovedCompareScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ApprovedCompareScreen.tsx) | **Implemented — Matched to Original** (`← Saved` + `Ask EV8NT`, `Compare Venues` + `Add Venue`, side-by-side photos, 6 exact attribute rows `Minimum Fee`, `Pricing Basis`, `Capacity`, `Location`, `Setting`, `Availability`, disclaimer, `Create Enquiry` plum CTA) | Wired from Results & Saved |
| 4 | **Saved Business Shortlist** (`3:1299`) | `MarketplaceHomeScreen.tsx` (`activeTab === 'saved'`) | **Partially Implemented** — Renders saved photo cards; needs dedicated `Compare` selection checkbox bar polish after Home visual approval | Queued post-Home sign-off |
| 5 | **Dynamic Venue Filters** (`3:1539`) | Filter state inside `MarketplaceHomeScreen.tsx` / `ApprovedResultsScreen.tsx` | **Partially Implemented** — Needs full slide-up filter modal (Capacity, Setting Indoor/Outdoor, Budget, City, Availability) post-Home approval | Queued post-Home sign-off |
| 6 | **Visual Grid View** | `ApprovedResultsScreen.tsx` (`gridView = true`) | **Implemented** — 2-column photo grid toggle directly inside Results | Wired to Grid icon |
| 7 | **Natural Language Search** | Search bar inside `MarketplaceHomeScreen.tsx` | **Implemented (Basic)** — Filters live PostgreSQL `/v1/marketplace/search` | Queued NLP chip polish |

---

## 02. Remaining Native Screens (Reconstructed — Pending Owner Visual Validation)

> Original historical PNG specimens for Pages `02–15` are **not present** on this machine or inside Figma File 03 (`BUyd4dpLHhdbsXDVDX1suv`). All screens below are explicitly marked **`Reconstructed — Pending Visual Validation`** (never claimed as exact reproductions of unavailable PNGs) and preserve all live backend wiring:

| Native Screen File | Domain / Module | Backend Wiring | Visual Status |
|---|---|---|---|
| `AuthBillingScreen.tsx` | OTP Auth, Legal Consent Gate (`HTTP 451`), UPI QR Checkout (`₹4,248` / `₹177`) | Live `/v1/auth/*`, `/v1/billing/upi/intent` | Reconstructed — Pending Visual Validation |
| `BusinessMicrositeScreen.tsx` | Public Business Microsite (`B_PUB`, `PR01`, zero native ratings) | Live `/v1/establishments/:slug` | Reconstructed — Pending Visual Validation |
| `WorkspaceOpsScreen.tsx` | Workspace Overview, Events & Tasks (0–10 evidence, Assigner approval) | Live `/v1/events`, `/v1/tasks` | Reconstructed — Pending Visual Validation |
| `WorkspaceDirectoryHierarchyScreen.tsx` | Directory (Team/Client/Vendor), `U_OP` QR Onboarding, `WS-05` | Live `/v1/workspaces/:id/directory`, `onboard-qr` | Reconstructed — Pending Visual Validation |
| `LiveQrScannerScreen.tsx` | High-Contrast Opaque `expo-camera` Live QR Scanner (Entry/Gift/Activity) | Live `/v1/events/:id/scans/sync` + local dedupe | Reconstructed — Pending Visual Validation |
| `MobilityAndVenueScreen.tsx` | Travel, Visa, 6m Passport Check, Stay, Transfers & Venue Layout | Live `/v1/mobility/*` | Reconstructed — Pending Visual Validation |
| `ExtendedOpsCampaignsScreen.tsx` | Vendors, Inventory, Artists & Hospitality F&B | Live `/v1/ops/*` | Reconstructed — Pending Visual Validation |
| `GuestCompanionScreen.tsx` | Zero-Install / Native Guest Pass (Opaque QR + Live RSVP + Concealment) | Live `/v1/companion/:token` & `/rsvp` | Reconstructed — Pending Visual Validation |
| `GovernanceAndClosureScreen.tsx` | `LIC-01` Copy Gate, Incidents (`U06`), Surveys (`E56`), Closure (`E60`) | Live `/v1/events/:id/governance`, `/licences`, `/incidents` | Reconstructed — Pending Visual Validation |
| `CampaignsAndChatScreen.tsx` | Contextual Chat + WhatsApp Meta Template `403` Gate & Email Campaigns | Live `/v1/chat/*`, `/v1/campaigns/*` | Reconstructed — Pending Visual Validation |
| `ReportsAndThemeScreen.tsx` | All 136 Reports (incl. `U06`) & 5-Palette × Light/Dark × 4-Treatment Theme Studio | Live `/v1/reports/:id/execute` | Reconstructed — Pending Visual Validation |

---

## 03. Backend Connectivity (Emulator & Physical Devices — Zero Rebuild Needed)

- **API Host Binding:** `apps/api/src/main.ts` now binds to **`0.0.0.0:4000`** (reachable from localhost, emulator `10.0.2.2`, and Wi-Fi LAN devices).
- **Android Cleartext Dev Flag:** Enabled `android:usesCleartextTraffic="true"` inside `AndroidManifest.xml` for local HTTP development servers.
- **In-App 1-Tap API Switcher:** Tap the circular **Profile Icon** (top-right) → choose **`Emulator (10.0.2.2)`** (`http://10.0.2.2:4000`) or **`Phone (Wi-Fi LAN)`** (`http://192.168.135.155:4000`). No rebuild needed.
- **USB Reverse Forwarding:** When plugged in via USB, `adb reverse tcp:4000 tcp:4000` also works seamlessly.

## 04. Development Test Accounts

| Role | Mobile (E.164) | Login Method |
|---|---|---|
| Active Subscriber / Owner | `+919820000002` | Mobile OTP (returns `sandboxOtp` in non-production JSON response) |
| Team Gate Scanner | `+919820000003` | Mobile OTP (`sandboxOtp`) |
| Master Provider Admin (Hiren Jhaveri) | `+919820000001` | Mobile OTP (`sandboxOtp`) |
| Zero-Install Guest Demo | `+919820000099` | Direct token `demo-guest-pass-riya` |
