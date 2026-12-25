# EV8NT — Owner External Registration, Compliance & Credential Action Guide

> **Purpose (REF:278 §05):** Actionable checklist of the four external owner-led dependencies that have real-world legal, KYC, or platform review lead times. Antigravity continues all engineering, sandbox adapters, and Figma File 03 work in parallel without blocking on these items.
> **Security Rule:** Never paste live API secrets into chat or commit them to Git. Provision live credentials directly into **AWS Secrets Manager (`ap-south-1` Mumbai)** when ready for Staging/Production activation.

---

## 01. Meta Business Verification & WhatsApp Embedded Signup (`MSG-02`, `MSG-08`)
- **Estimated Lead Time:** 2–4 weeks
- **Required Entity:** Storytellers Branding and Advertising Pvt. Ltd.
- **Steps for Product Owner:**
  1. Open **Meta Business Suite** (`business.facebook.com`) and verify the legal business portfolio for **Storytellers Branding and Advertising Pvt. Ltd.** (requires Certificate of Incorporation / GSTIN / bank or utility document + verified business domain `ev8nt.com`).
  2. Create a Meta Developer App (`developers.facebook.com`) of type **Business** linked to the verified Business Portfolio, and add the **WhatsApp** product.
  3. Enroll in **Meta Tech Provider** onboarding to enable **Official Embedded Signup** (allows EV8NT customer businesses to connect their own WhatsApp Business numbers inside EV8NT with direct Meta billing).
  4. Submit App Review for permissions: `whatsapp_business_management`, `whatsapp_business_messaging`, and `business_management` (Antigravity will provide the staging screencast walkthrough once Stage 05 Wave 4 is live on Staging).
- **Credentials to Store in AWS Secrets Manager (Later):** `META_APP_ID`, `META_APP_SECRET`, `META_EMBEDDED_SIGNUP_CONFIG_ID`, `META_WEBHOOK_VERIFY_TOKEN`.

---

## 02. MSG91 & India TRAI DLT SMS Registration (`ID-01`, `ENQ-01`, `COM-06`)
- **Estimated Lead Time:** 1–2 weeks
- **Steps for Product Owner:**
  1. Register **Storytellers Branding and Advertising Pvt. Ltd.** as a Principal Entity on an Indian **TRAI DLT Portal** (Jio TrueConnect / Airtel DLT / Vilpower / BSNL) using Corporate PAN, GSTIN, and Authorization Letter → obtain **DLT Entity ID**.
  2. Register a 6-character **Header / Sender ID** (e.g., `EV8NTT` — Service Implicit / Transactional).
  3. Submit and approve DLT SMS Templates for OTP verification:
     - `Your EV8NT verification OTP is {#var#}. Valid for 5 minutes. Do not share this code with anyone. - Storytellers`
     - `Your EV8NT authorization OTP for {#var#} is {#var#}. Valid for 5 minutes. - Storytellers`
  4. Create an account at **MSG91** (`msg91.com`), link your DLT Entity ID, Header, and approved Template IDs.
- **Credentials to Store in AWS Secrets Manager (Later):** `MSG91_AUTH_KEY`, `MSG91_DLT_ENTITY_ID`, `MSG91_SENDER_ID`, `MSG91_OTP_TEMPLATE_ID`.

---

## 03. Razorpay Merchant Onboarding & Dynamic UPI QR (`COM-01`–`03`, `LBS-02`, `BILL-01`)
- **Estimated Lead Time:** 1–2 weeks
- **Steps for Product Owner:**
  1. Register a merchant account at **Razorpay** (`dashboard.razorpay.com`) for **Storytellers Branding and Advertising Pvt. Ltd.** (Corporate KYC: CIN, PAN, GSTIN, Cancelled Cheque / Current Account, Director KYC, live website privacy/terms/refund URLs).
  2. Request activation of **Razorpay QR Codes (Dynamic UPI QR APIs)** on the account (confirm single-use dynamic UPI QR with `close_by` expiry and webhook `qr_code.credited` / `payment.captured`).
  3. Generate Test Mode keys first for Staging integration testing; keep Live keys locked until Stage 08 launch approval.
- **Credentials to Store in AWS Secrets Manager (Later):** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.

---

## 04. Legal Documents & CA-Confirmed GST / SAC Classification (`LBS-R01`–`R09`)
- **Estimated Lead Time:** 1–2 weeks
- **Legal Documents Required from Legal Counsel** *(File 01 `LBS-R01`–`R02` prohibits inventing legal text)*:
  1. **Terms of Use** (Full Text + Plain-Language Synopsis)
  2. **Acceptable Use Policy (AUP)** (Full Text + Plain-Language Synopsis)
  3. **Privacy Notice** (DPDP Act India compliant — Full Text + Plain-Language Synopsis)
  4. **Event Guest Participant Terms & Consent Notice** (separate from Paid Subscriber terms)
  5. **Organization Payer Commercial Purchase Terms** (distinct from individual funded user personal consent)
  6. *(Optional)* Human voice narration MP3s per version if preferred over AWS Polly Indian English neural audio.
- **Tax & Statutory Invoice Particulars Required from Chartered Accountant (`DEC-03`):**
  1. Confirm **GST rate** and **SAC code** for:
     - Primary Subscription (`₹3,600/yr + 18% GST = ₹4,248`)
     - Paid Association (`₹150/mo + 18% GST = ₹177/mo`)
     - **Event Guest Check-In Charges** (`first 50 free, ₹10 per additional distinct guest`)
  2. Confirm **Storytellers Branding and Advertising Pvt. Ltd.** statutory invoice header details: Registered Address, State Code, GSTIN, CIN, PAN, Invoice Series Prefix (e.g., `EV8/2026-27/`), and CGST/SGST vs IGST interstate place-of-supply rules.

---

## 05. Secondary Cloud & OAuth Registrations (Prior to Stage 05 Wave 4 / Stage 08)
- **AWS Account (`ap-south-1` Mumbai):** Root account with MFA + IAM Admin user for cost-optimized ARM64 Terraform IaC provisioning (`infra/terraform/ap-south-1/`, staged — NOT applied!) + AWS SES Production Access request + Bedrock `Nova Lite` model toggle.
- **Google Cloud Console & Microsoft Entra ID (Azure):** OAuth 2.0 App Registrations for independent business email onboarding (`MSG-03`). **Cost Optimization Rule:** Request **`gmail.send` (sensitive scope only)** for Google OAuth — avoids the annual `$540–$9,000/yr` ADA CASA audit required for restricted `gmail.readonly` scopes! Also create a Firebase project for Android FCM push (`expo-server-sdk` already installed & wired).
- **Apple Developer Program & Google Play Console:** Organization accounts under Storytellers Branding and Advertising Pvt. Ltd. (`$25` one-time Play + `$99/yr` Apple + D-U-N-S) for iOS App Store & Android Play Store releases (`apns .p8` key + Play signing).
