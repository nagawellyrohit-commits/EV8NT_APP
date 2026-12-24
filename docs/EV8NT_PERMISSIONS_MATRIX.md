# EV8NT — Permissions, Entitlement & Privacy Matrix

> **Authoritative Source:** Figma File 01 (`01`, `04`, `09`, `10`, `12`) & Figma File 02 (`NAV-06`, `ID-01`–`02`, `COM-01`–`06`, `WS-01`–`07`, `ADM-01`–`06`).
> **Enforcement Rule:** Client-side UI gating is purely cosmetic. Every protected REST API route MUST execute the **5-Layer Server-Side Operational Permission Gate** before reading or mutating any data.

---

## 01. Universal 5-Layer Server-Side Operational Permission Gate (`NAV-06`)

```
Request → [1. Identity] → [2. Entitlement] → [3. Membership] → [4. Action Permission] → [5. Resource Scope] → Allow
             ↓ fail           ↓ fail             ↓ fail             ↓ fail                   ↓ fail
          401 Auth         402/403 Gate      403 Denied          403 Denied               404/403 Denied
```

| Layer | Server Validation | Fail Behaviour | Approved Exceptions |
|---|---|---|---|
| **1. Identity** | Valid signed JWT / session bound to deduplicated `user_id` + current required legal consent version (`LBS-R03`–`R05`). | `401 Unauthorized` (or `451 Consent Required` if material policy reacceptance pending). | Public Marketplace read endpoints & Guest Companion tokenized web endpoints. |
| **2. Entitlement** | Active **Primary Subscription (`PS`)** AND (if operating inside a collaborating independent establishment) an active **Paid Association (`PA`)** paid by that business. | `403 ENTITLEMENT_EXPIRED` — Public Marketplace + count-only enquiry/chat metadata only. | (a) **Free Guest Companion** (`GST-03`, `NAV-04`); (b) **Restricted Live Scanning Continuity** (`SCAN-05`: active live event scanner continues until scheduled conclusion unless revoked); (c) Legal/Billing/Support settlement routes (`LBS-04`–`07`). |
| **3. Membership** | Active `workspace_membership` or mutually authorized `business_association` (never `info_only` record, never `pending`, never `revoked`). | `403 MEMBERSHIP_INACTIVE` — Safe fallback to valid context or public Home. | Disassociated PA retained task strictly under **earlier-of-two rule** (completion OR PA expiry + active PS). |
| **4. Action Permission** | Effective permission set = Assigned Predefined/Custom Role + Explicit Person Overrides + Bounded Delegation (grantor cannot grant more than grantor holds). Designation never implies permission. | `403 PERMISSION_DENIED` — Audit log written for sensitive denials. | None. |
| **5. Resource Scope** | Strict tenant + scope predicate (`workspace_id`, `client_id` / `own`, `event_id`, `station_id`, `task_id`, `guest_id`, `channel_id`). Zero unscoped fallbacks. | `404 Not Found` / `403 Scope Denied` (never leak existence of private cross-tenant IDs). | Purpose-limited, time-bound, audited Provider **Exceptional Access** (`ADM-06`). |

---

## 02. Access Classification & Contextual Role Matrix

| Actor / Role | Scope Boundary | Public Marketplace | Enquiries & Chat | Workspace Operations | Reports Scope |
|---|---|---|---|---|---|
| **Public Visitor** | Unauthenticated or OTP-verified enquiry creator | Full discovery, search, compare, save | Raise targeted/open requirements; view **aggregate response/chat counts only** (no names/content) | None | None |
| **Paid Subscriber (Active PS)** | Own `user_id` + own establishment(s) | Full + publish validated listing(s) | View responses, consent networking, inbuilt chat, voluntary contact card share | Full within authorized own workspace(s) | `U01`–`U06`, `MP01`–`MP06` (if publisher) |
| **Expired PS User** | Retained identity & history | Public discovery only | Count-only preserved; respondent identity & chat masked | Suspended (except `SCAN-05` live scan / billing settlement) | Billing/Invoice ledger (`LBS-04`/`05`) only |
| **Partner / Client / Vendor Admin** *(Contextual)* | Own `establishment_id` & `workspace_id` | Independent | Independent | Manage own team, clients, vendors, roles, hierarchy, associations, events | `W01`–`W12`, `E01`–`E60` (authorized scope) |
| **Workspace Team Member** *(Contextual)* | Assigned `client_id`/`own`, `event_id`, `task_id` | Independent | Contextual event/task chat & redacted enquiries | Action-scoped CRUD per assigned role & overrides | `U01`–`U06` + permitted `E*`/`W*` |
| **Collaborating External User (Active PS + PA)** | Scoped association & assigned events/tasks | Independent | Scoped relationship & event threads | Strictly limited to authorized association scope | Scoped `V01`–`V04` / `U01`–`U06` / permitted `E*` |
| **Information-Only Directory Record** | None | N/A | None | **Zero login / zero access** until classified, entitled & activated | None |
| **Event Guest Participant** *(Free)* | Single `event_registration_id` + own `guest_id` | Independent public browsing | Receive host-authorized WhatsApp/email/in-app notices | Own **Guest Companion** only: published itinerary, ticket, voucher, transfer, own QR, host-released seat, enabled menu/survey | `G01`–`G06` (own event only) |
| **Provider Master Admin (`Hiren Jhaveri`) & Delegates** | Platform governance (`Provider Web Console`) | Manage CMS, masters, moderation | **No default access** to private chats | **No default access** to private business/event/guest data; requires explicit audited **Exceptional Access** (`ADM-06`) | `P01`–`P30`, `M01`–`M12` (aggregate/metadata by default) |

---

## 03. Granular Operational Action Permission Domains (Server-Enforced)

Every workspace role (Predefined or Custom) composes granular permissions across all 18 operational domains:

1. `workspace`: `view`, `edit_profile`, `manage_associations`, `manage_billing_payer`, `manage_succession` (Owner OTP)
2. `directory`: `view_team`, `manage_team`, `manage_hierarchy`, `manage_roles_permissions`, `view_clients`, `manage_clients`, `view_vendors`, `manage_vendors`
3. `marketplace_listing`: `edit_profile`, `manage_services`, `upload_media`, `publish_hide`, `respond_opportunities`, `view_publisher_analytics`
4. `events`: `view`, `create_draft`, `activate_edit`, `change_schedule`, `cancel_archive`, `manage_closure`
5. `tasks`: `view_assigned`, `view_all_scoped`, `create_assign`, `update_progress_evidence`, `comment_media`, `approve_return` (original assigner enforced), `transfer_ownership_exceptional`
6. `guests`: `acquire_import`, `view_directory`, `edit_directory`, `manage_reg_forms`, `approve_registrations`, `issue_revoke_qr`, `export_masked`, `export_sensitive_kyc`
7. `scanning`: `scan_entry_exit`, `manual_checkin`, `scan_gift`, `override_duplicate_gift`, `manage_event_wallet`
8. `venue`: `view_layout`, `edit_layout_geometry`, `allocate_seats`, `bulk_import_seats`, `publish_layout`, `control_guest_seat_reveal`, `manage_creative_gallery_artwork`
9. `itinerary`: `view`, `manage_activities`, `allocate_participants`, `publish_guest_itinerary`, `record_activity_attendance`
10. `travel`: `view_manifests`, `manage_segments_pnr`, `verify_docs_visa`, `upload_map_tickets`, `publish_guest_tickets`, `view_sensitive_passport`
11. `accommodation`: `view_rooming`, `manage_blocks_allocation`, `publish_vouchers`, `release_room_numbers`
12. `transport`: `view_manifests`, `manage_vehicles_drivers`, `assign_transfers`, `driver_manifest_view`, `update_boarding_status`
13. `bulk_ops`: `execute_bulk_imports` (module-scoped)
14. `procurement_inventory`: `manage_vendor_reqs`, `upload_external_docs_status`, `verify_delivery`, `manage_inventory_stock`, `reconcile_station_stock`
15. `artists_hospitality`: `manage_artists`, `configure_hospitality_menu`, `fulfil_station_orders`
16. `governance`: `manage_licences`, `manage_emergency_dir`, `report_incident`, `respond_escalate_incident`, `manage_surveys`, `view_survey_results` (anonymous identity always stripped)
17. `communication`: `inbuilt_chat`, `connect_whatsapp_channel`, `delegate_whatsapp_sender`, `connect_email_channel`, `delegate_email_sender`, `upload_creatives`, `create_send_campaigns`
18. `reports`: `view_report_id` (per canonical ID), `drilldown_source`, `export_excel_pdf`, `manage_scheduled_exports`

---

## 04. Non-Negotiable Privacy & Redaction Rules

- **Anonymous Survey Shield (`FS-Q001`, `E56`/`E57`):** Anonymous responses are stored decoupled from `user_id`/`guest_id` in reporting projections; small-cell suppression prevents re-identification.
- **Sensitive Document Masking (`E12`, `E28`, `REP-03`):** Passport numbers, raw KYC scans, QR cryptographic secrets, OTPs, and UPI credentials are NEVER included in default reports, exports, or `Ask EV8NT` context.
- **Guest Seat Concealment (`GST-07`, `G05`):** Seat allocation API returns `null` for guests unless `guest.checked_in === true` AND `event.seat_disclosure_released_for_guest === true`.
- **Cross-Tenant Redaction (`WS-07`):** Contextual workspace-to-marketplace enquiries strip guest names, team identities, and private commercial attachments unless explicitly selected and authorized.
- **Provider Exceptional Access (`ADM-06`, `P23`):** Requires written reason, ticket/case ID, target scope, explicit expiry TTL, and immutable audit trail visible in `P23` & `W12`.
