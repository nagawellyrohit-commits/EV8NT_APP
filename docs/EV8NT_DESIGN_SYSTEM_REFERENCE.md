# EV8NT — Design System & Visual Language Reference

> **Authoritative Source:** Figma File 03 (`BUyd4dpLHhdbsXDVDX1suv`, Page `00 — Design System & Foundations` & Page `01 — Home & Marketplace Discovery`).
> **Visual Mandate:** Premium, modern, minimal editorial aesthetic. White default canvas (`Control Light`), DM Sans typography, crisp stroked Lucide icons, 20px mobile horizontal margins, 44px minimum touch targets, zero BNZ ONE legacy styling.

---

## 01. Semantic Colour Tokens (`EV8NT — Semantic Palettes`, 34 Variables)

All UI surfaces MUST bind to semantic tokens rather than hardcoded hex values.

### Five Brand Palettes × Light & Dark Modes

| Palette | Token | Light Mode (`2:0`) | Dark Mode (`2:1`) |
|---|---|---:|---:|
| **Control** *(Default)* | `Accent` | `#833E60` | `#E7A8C1` |
| | `Header` | `#302129` | `#302129` |
| | `Canvas` | `#FFFFFF` | `#201B20` |
| | `Text` | `#30272D` | `#F8F1F5` |
| | `Muted` | `#685E64` | `#CABBC5` |
| | `Divider` | `#E8E2E5` | `#493D47` |
| **Serenity** | `Accent` | `#3B7469` | `#90D4C0` |
| | `Header` | `#243F3A` | `#243F3A` |
| | `Canvas` | `#FFFFFF` | `#172722` |
| | `Text` | `#23342F` | `#EEF7F2` |
| | `Muted` | `#536B63` | `#BBD0C7` |
| | `Divider` | `#DCE8E2` | `#3B534B` |
| **Royal** | `Accent` | `#6548A4` | `#C6B4FA` |
| | `Header` | `#302448` | `#302448` |
| | `Canvas` | `#FFFFFF` | `#211A30` |
| | `Text` | `#302741` | `#F7F2FF` |
| | `Muted` | `#645A73` | `#C8BCD9` |
| | `Divider` | `#E6DFEF` | `#4C4164` |
| **Sunset** | `Accent` | `#9C4C32` | `#F0B298` |
| | `Header` | `#482B26` | `#482B26` |
| | `Canvas` | `#FFFFFF` | `#2B1E1B` |
| | `Text` | `#3D2925` | `#FFF4EE` |
| | `Muted` | `#735F58` | `#D8BDB1` |
| | `Divider` | `#EEE1DB` | `#553C34` |
| **Monochrome** | `Accent` | `#464950` | `#D0D4DA` |
| | `Header` | `#292C30` | `#292C30` |
| | `Canvas` | `#FFFFFF` | `#1B1D20` |
| | `Text` | `#27292D` | `#F5F6F8` |
| | `Muted` | `#60646A` | `#C0C3C9` |
| | `Divider` | `#E1E3E6` | `#43464B` |

### Status Tokens (Consistent Across Modes)
| Token | Hex | Usage |
|---|---:|---|
| `Status/Success` | `#237A57` | Verified, active, checked-in, obtained, approved |
| `Status/Warning` | `#996100` | Pending verification, low wallet balance, passport <6m alert, provisional offline |
| `Status/Information` | `#305FA6` | Informational badges, neutral status pills, external links |
| `Status/Soft Accent` | `#F0E3E8` | Active pill tints, subtle highlight chips, icon well fills |
| `Status/Error` *(Derived)* | `#B44C4C` | Present in File 03 icon palette (`2:543`) — failed payments, validation errors, rejected states |

---

## 02. Typography (`DM Sans` — 36 Approved Figma Text Styles)

- **Font Family:** `DM Sans` exclusively (Regular `400` & Bold `700`; optical size `14`). Medium `500` / SemiBold `600` may be used only where matching exact UI hierarchy.
- **Scale in File 03:** Regular & Bold pairs at `10, 11, 11.5, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40` px.
- **Semantic Role Mapping:**
  - `32px Bold` — Screen Title / Headline
  - `24px Bold` — Section Title / Hero Banner Heading
  - `18px Bold` — Subheading / Card Title
  - `16px Regular/Bold` — Main Content / Primary CTA Labels
  - `14px Regular/Bold` — Body Copy / Input Text / Form Labels
  - `12px Regular/Bold` — Metadata / Pricing Basis / Helper Text
  - `11.5px Regular/Bold` — Bottom Navigation Labels
- **Casing:** Title Case for interface labels, navigation items, section titles, and primary CTAs.

---

## 03. Spacing, Layout & Touch Targets

- **Spacing Scale:** `4, 8, 12, 16, 20, 24, 32, 40, 48` px.
- **Mobile Viewport Baseline:** `390 × 844` px (responsive fluid layout in production across iOS/Android & desktop web).
- **Horizontal Margins:** `20px` standard mobile page gutter.
- **Minimum Touch Target:** `44 × 44` px across all interactive icons, buttons, tabs, and checkboxes.
- **Radii:** Search bar & compact cards `12px`, Primary CTAs & Hero banners `14px`–`16px`, Chips & Ask EV8NT pill `19px`–`999px`.
- **Headers & Footers:**
  - **Mobile Top Header:** `78px` total (status bar + `Header` dark surface `#302129`, original EV8NT white wordmark left, circular profile/account entry right).
  - **Marketplace Bottom Bar (`77px`):** `Home | Explore | Saved | Enquiries | Chat` + subtle vertical divider + permanent bottom-right `My Workspace`. Active indicator: `26×3px` top accent bar.
  - **Workspace Bottom Bar (`77px`):** `Overview | Events | Scan | Tasks` + divider + permanent bottom-right domain switch (`Marketplace` proposed / `Home` in File 03 — pending owner confirmation).
  - **Guest Companion Bottom Bar (`77px`):** `Event | Itinerary | My Pass | Documents`.
  - **Contextual Controls:** `Ask EV8NT` sits as a compact inline pill below header (never a header takeover); Contextual Report icon sits as a small module header icon (never a permanent extra footer tab).

---

## 04. Theme Studio Specifications (`ADM-07`)

- **Modes:** `Light`, `Dark`, `System`.
- **Palettes:** `Control` (default), `Serenity`, `Royal`, `Sunset`, `Monochrome`.
- **Surface Treatments:** `Control Deck` (default crisp editorial elevation), `Glassmorphism` (subtle frosted surfaces), `Neumorphism` (soft tactile depth), `Minimalism` (ultra-flat hairline borders).
- **Invariants:** Theme changes persist per user only and NEVER alter layout geometry, component dimensions, EV8NT logo, navigation structure, or permissions.
- **Safety Override:** Immersive QR scanner, Guest/Personal QR credentials, UPI QR payment sheet, and Emergency/Incident screens ALWAYS remain high-contrast and fully opaque regardless of surface treatment.
- **Accessibility:** Full `prefers-reduced-motion` compliance; WCAG AA contrast minimum across all 10 palette×mode combinations.

---

## 05. Iconography Standard (Remediation of File 03 Defect)

- **Library:** **Lucide Icons** (`lucide-react` / `lucide-react-native`), `24×24` viewBox, `1.75px`–`2px` uniform stroke, round caps & joins, `fill="none"`.
- **Stage 01 Audit Finding:** Page `00` master icon components in File 03 (`2:409`–`2:1756`) currently contain solid-fill SVG import artifacts (e.g., chevrons and nav icons rendered as filled blobs). All reconstructed Figma screens and production code use clean stroked Lucide vectors bound to semantic color tokens.
