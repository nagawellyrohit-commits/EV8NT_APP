# EV8NT — Complete Native Mobile Implementation & Provenance Register

> **Primary Product:** Native React Native + Expo SDK 52 (`apps/mobile`, Android & iOS). Web (`apps/web-marketplace`, `apps/web-provider-admin`) is retained as a secondary platform.
> **Provenance Governance:** Strictly separates **Original Approved Figma File 03 Specimens** (Page `01`) from **Reconstructed — Pending Consolidated Visual Validation** screens (`Pages 02–15`). No Figma files were created or modified.

---

## 01. Shared Native Design System & Reusable Components

| Component File | Purpose | Design Tokens / Safety Rules |
|---|---|---|
| [Ev8ntUi.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/components/Ev8ntUi.tsx) | Reusable EV8NT mobile UI kit (`ScreenHeader`, `SurfaceCard`, `SectionHeader`, `StatusBadge`, `ActionButton`, `SegmentedTabs`, `MetricTile`, `FormField`, `EmptyState`, `FeedbackBanner`, `SheetModal`, `QrMatrixGraphic`, `formatInr`) | Uses `@ev8nt/design-tokens` (5 palettes × Light/Dark × 4 treatments), `lucide-react-native` stroked icons, 44px+ touch targets, pure `#FFFFFF` opaque SVG QR frames |
| [AskEv8ntSheet.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/components/AskEv8ntSheet.tsx) | Global read-only AI assistant bottom sheet | Live `POST /v1/ask-ev8nt/query` with quick prompt chips |
| [withDevCleartext.js](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/plugins/withDevCleartext.js) | Local Expo config plugin registered in `app.json` | Persists `android:usesCleartextTraffic="true"` across future `expo prebuild` runs |
| [api-client.ts](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/services/api-client.ts) | Full typed REST client covering all 6 domains | Bearer + `x-ev8nt-user-id` auth headers; runtime 1-tap `10.0.2.2:4000` / `192.168.135.155:4000` switcher |

---

## 02. Original Owner-Approved Specimens (Figma File 03 · Page `01` — 7 Screens)

| # | Approved Specimen | Native React Native Screen | Status |
|---|---|---|---|
| 1 | **Home · Visitor** (`3:1123`) | [MarketplaceHomeScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/MarketplaceHomeScreen.tsx) | **Implemented — Matched to Original** (authentic `ev8nt_logo_white.png`, Mumbai picker, live `Ask EV8NT`, search bar, hero banner + `Explore Venues ↗`, 4→8 soft-tinted squircle icons, plum `Post a Requirement →` wired to live `POST /v1/requirements`, photo cards, 6-tab bottom bar) |
| 2 | **Wedding Venues / Service Results** (`3:1797`) | [ApprovedResultsScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ApprovedResultsScreen.tsx) | **Implemented — Matched to Original** (live `/v1/marketplace/search`, sort cycle, List/Grid toggle, overlay heart, `Above ₹X` + `Per Event`, `Compare Saved Venues` CTA) |
| 3 | **Dynamic Venue Filters** (`3:1539`) | Slide-up `SheetModal` in [ApprovedResultsScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ApprovedResultsScreen.tsx) | **Implemented — Interactive Sheet** (City, Setting Indoor/Outdoor/Hybrid, Min Capacity, Max Indicative Budget, Clear/Apply) |
| 4 | **Visual Grid View** | `gridView = true` in [ApprovedResultsScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ApprovedResultsScreen.tsx) | **Implemented — 2-Column Photo Grid** |
| 5 | **Compare Venues** (`3:1421`) | [ApprovedCompareScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ApprovedCompareScreen.tsx) | **Implemented — Matched to Original** (6 exact rows, `Add Venue` 2–3 picker modal, `Create Enquiry` CTA) |
| 6 | **Saved Business Shortlist** (`3:1299`) | `activeTab === 'saved'` in [MarketplaceHomeScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/MarketplaceHomeScreen.tsx) | **Implemented — Multi-Select Compare Bar** (2–3 selection checkboxes + heart sync to `/v1/saved`) |
| 7 | **Natural Language Search** | Search bar + `AskEv8ntSheet.tsx` | **Implemented — Live Search & AI Sheet** |

---

## 03. Complete 6-Domain Native Screens (Reconstructed — Pending Consolidated Visual Validation)

> Original historical PNG specimens for Pages `02–15` are **not present** on this machine or inside Figma File 03 (`BUyd4dpLHhdbsXDVDX1suv`). All screens below are rebuilt using the approved File 03 design system (`Ev8ntUi.tsx`, Lucide icons, zero engineering jargon) and explicitly tagged **`Reconstructed — Pending Consolidated Visual Validation`**:

| Domain | Native Screen File | Key Implemented Capabilities & Live API Wiring | Visual Status |
|---|---|---|---|
| **D1 · Foundation & Auth** | [AuthBillingScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/AuthBillingScreen.tsx) | OTP sign-in/demo role prefill, Legal Consent acceptance modal (handles `HTTP 451`), PS (`₹3,600/yr + GST`) & PA (`₹150/mo + GST`) UPI QR checkout with opaque SVG QR matrix, Personal Identity QR, Event Guest Check-In Wallet Estimator | Reconstructed — Pending Consolidated Visual Validation |
| **D2 · Marketplace** | [BusinessMicrositeScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/BusinessMicrositeScreen.tsx) | Hero photo, verified objective badge (zero star ratings), portfolio gallery, service listings, coverage chips, Shareable Microsite QR modal, Networking Connect & Raise Enquiry | Reconstructed — Pending Consolidated Visual Validation |
| **D3 · Workspace Core** | [WorkspaceOpsScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/WorkspaceOpsScreen.tsx) | Workspace KPI overview, 12-module launcher grid, Create Workspace / Event / Task modals, Phase filter, 0–10 progress stepper, `expo-image-picker` timestamped photo evidence, Approve/Return decisions | Reconstructed — Pending Consolidated Visual Validation |
| **D3 · Directory & QR** | [WorkspaceDirectoryHierarchyScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/WorkspaceDirectoryHierarchyScreen.tsx) | Team / Client / Vendor tabs, search, Add Contact modal, Personal QR onboarding role selector, live Workspace Members list | Reconstructed — Pending Consolidated Visual Validation |
| **D3 · Live Gate Scanner** | [LiveQrScannerScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/LiveQrScannerScreen.tsx) | Strictly opaque high-contrast UI, real `expo-camera` viewfinder, Entry / Gift Desk / Activity modes, Gift redemption flow, durable offline queue + duplicate guard + batch sync + Recent Scans history | Reconstructed — Pending Consolidated Visual Validation |
| **D3 · Venue 2D/3D & Mobility** | [MobilityAndVenueScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/MobilityAndVenueScreen.tsx) | Real **SVG 2D floor plan** + synchronized **Basic 3D isometric top view** from `@ev8nt/venue-engine`, Save Layout Version, Named Itinerary activities, Travel segments + 6-month Passport Validity Checker, Hotel Room Blocks & Transfers | Reconstructed — Pending Consolidated Visual Validation |
| **D3 · Production & Hospitality** | [ExtendedOpsCampaignsScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ExtendedOpsCampaignsScreen.tsx) | 4 live tabs: Vendors, Inventory (unit-separated stock), Artists (rider/tech/rehearsal readiness), Hospitality F&B orders + creation modals | Reconstructed — Pending Consolidated Visual Validation |
| **D3 · Guest Companion** | [GuestCompanionScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/GuestCompanionScreen.tsx) | Opaque SVG QR Guest Pass, live RSVP selector, Seat & Room privacy concealment cards, Host Controls panel to register single guests | Reconstructed — Pending Consolidated Visual Validation |
| **D3 · Governance & Closure** | [GovernanceAndClosureScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/GovernanceAndClosureScreen.tsx) | Licences (mandatory obtained copy gate), Safety Incidents (log + severity + resolve), Surveys (anonymous/named publish), Event Closure archive | Reconstructed — Pending Consolidated Visual Validation |
| **D4 · Comms & Campaigns** | [CampaignsAndChatScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/CampaignsAndChatScreen.tsx) | Event Chat bubbles + live send, WhatsApp/Email reusable templates, Meta approval dispatch gate, Connected Channels status (WhatsApp Business & Google/Microsoft/SES) | Reconstructed — Pending Consolidated Visual Validation |
| **D5 · Reports & Theme Studio** | [ReportsAndThemeScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ReportsAndThemeScreen.tsx) | Searchable browser across **all 136 canonical reports** (incl. `U06`) & 8 role families, structured live SQL KPI sheet, **CSV / Excel / PDF-HTML export** launchers, visual **5-Palette × Light/Dark × 4-Treatment Theme Studio** | Reconstructed — Pending Consolidated Visual Validation |
| **D6 · Provider Admin (Mobile)** | [ProviderAdminScreen.tsx](file:///z:/Brands/Web_data/Ev8nts%20App/apps/mobile/src/screens/ProviderAdminScreen.tsx) | Support tickets list/resolve, Verification counts, Commercial Pricing config viewer, Auditable Exceptional Access request form with ticket ID & written justification | Reconstructed — Pending Consolidated Visual Validation |

---

## 04. Backend Connectivity & Development Accounts

- **Dual Dev API Target (No Rebuild Needed):** Profile Icon (top-right) → **`Emulator (10.0.2.2)`** (`http://10.0.2.2:4000`) or **`Phone (Wi-Fi LAN)`** (`http://192.168.135.155:4000`).
- **API Binding:** `0.0.0.0:4000` live against PostgreSQL 16.16 (`127.0.0.1:54320/ev8nt_dev_preview`).
- **USB Forwarding:** `adb reverse tcp:4000 tcp:4000`.

| Role | Mobile (E.164) | Login Method |
|---|---|---|
| Active Subscriber / Owner | `+919820000002` | Mobile OTP (prefilled `sandboxOtp` in non-production) |
| Team Gate Scanner | `+919820000003` | Mobile OTP (`sandboxOtp`) |
| Master Provider Admin (Hiren Jhaveri) | `+919820000001` | Mobile OTP (`sandboxOtp`) |
| Guest Companion Demo | `+919820000099` | Direct token `demo-guest-pass-riya` |

---

## 05. External Dependencies Requiring Owner Action

| Dependency | Status | Owner Action Needed |
|---|---|---|
| **Windows Emulator Hardware Virtualization (`COMPTST013`)** | `Virtualization Enabled In Firmware: No` (Last boot: `24-12-2026 10:40:24`) | Enable **SVM Mode** in ASUS UEFI BIOS → reboot → run `scripts/enable-android-emulator-windows.ps1` as Admin, OR install APK directly on a physical Android phone |
| **iOS Development Build (`eas build --platform ios`)** | `eas.json` & `bundleIdentifier` configured | Provide Apple Developer Program account / Expo EAS token |
| **Razorpay Live UPI QR** | Adapter & webhook HMAC ready | Merchant onboarding & live keys |
| **MSG91 SMS / OTP** | Adapter ready (sandbox OTP active) | TRAI DLT entity/template registration |
| **Meta WhatsApp Business Platform** | Embedded signup adapter & approval gate ready | Meta Business Verification & WABA approval |
| **Google/Microsoft OAuth + AWS SES** | Adapter ready | OAuth app client credentials & verified sending domain |
| **Guest Check-In GST / SAC** | Configurable tariff (`guestGstRate`, `guestSacCode`) | Written CA confirmation |
