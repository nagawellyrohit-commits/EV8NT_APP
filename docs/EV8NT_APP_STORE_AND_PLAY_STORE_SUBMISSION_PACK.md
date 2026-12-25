# EV8NT — Google Play & Apple App Store Submission Pack

> **Status:** Technical configurations ready; **NO store submission executed** pending Owner Enrollment (`$25` Play + `$99/yr` Apple + D-U-N-S) and final commercial Go-Live sign-off.

## 1. Common Identity & Store Listing Copy
- **App Name:** `EV8NT`
- **Subtitle / Short Description:** Discover, connect & manage your events business.
- **Bundle ID / Android Package:** `asia.thestorytellers.ev8nt`
- **Owner / Publisher:** Storytellers Branding and Advertising Pvt. Ltd.
- **Category:** Business / Events
- **Support / Privacy / Terms URLs:** `https://ev8nt.com/support`, `https://ev8nt.com/privacy`, `https://ev8nt.com/terms` *(publish final counsel-approved `DEC-07` text before review!)*
- **Product Philosophy:** *Discover businesses through EV8NT. Connect with businesses through EV8NT. Manage your business through EV8NT.*

## 2. Google Play Store Technical Readiness
- **Target API / Build:** Android 15 (Expo SDK 52 / React Native 0.76.6, Hermes enabled)
- **Permissions Declared:** `CAMERA` (QR scanning), `INTERNET`, `POST_NOTIFICATIONS`
- **Release Cleartext Guard:** `withDevCleartext.js` strips `usesCleartextTraffic` strictly when `EV8NT_PROD_BUILD=true`
- **Data Safety Form Answers (Draft):** Mobile number, name, optional email, photos/media (user-initiated uploads), approximate location (city discovery), encrypted in transit (HTTPS/TLS), no third-party ad tracking.
- **Remaining Owner Prerequisites:** Google Play Console Org account (`$25` one-time), Firebase FCM Service Account JSON, upload key `.jks` / Play App Signing, 2–8 screenshots + 512×512 icon + 1024×500 feature graphic.

## 3. Apple App Store / iOS Technical Readiness
- **Bundle Status (`apps/mobile/app.json`):** `supportsTablet: true`, `buildNumber: "2"`, `ITSAppUsesNonExemptEncryption: false`, `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription` — **all configured**.
- **Hermes iOS Bundle Verified:** `4.25 MB`, `2,263` modules, `6` assets.
- **Remaining Apple-Specific Prerequisites:**
  1. D-U-N-S Number for Storytellers Branding and Advertising Pvt. Ltd.
  2. Apple Developer Program Org enrollment (`$99/yr`).
  3. Generate **APNs Auth Key (`.p8`)**, Key ID, and Team ID (upload to Expo/EAS).
  4. Mac / Expo EAS cloud build (`eas build --platform ios --profile production`) to generate signed `.ipa` & submit to TestFlight / App Store Connect.
  5. Demo reviewer credentials (dedicated review phone/OTP note for Apple App Review since EV8NT uses OTP login — **never enable universal `1234` in production**; provide a dedicated allowlisted reviewer test OTP only through Apple Review Notes if approved by security!).
