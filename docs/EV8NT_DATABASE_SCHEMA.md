# EV8NT — PostgreSQL Database Schema & Entity-Relationship Specification

> **Database Engine:** PostgreSQL 16 (`ap-south-1` Mumbai, Multi-AZ).
> **Core Invariants:** Stable UUIDv7 primary keys for every core entity (`user_id`, `establishment_id`, `workspace_id`, `event_id`, `guest_id`, `event_registration_id`, `activity_id`, `layout_id`, `seat_id`, `task_id`, `transaction_id`). Strict tenant scoping (`workspace_id` / `establishment_id`) on every operational table with PostgreSQL Row-Level Security (RLS) defense-in-depth. Immutable append-only financial, consent, scan, and audit ledgers.

---

## 01. Domain 01 — Identity, Consent, Subscriptions & Billing

- **`users`**: `id (PK)`, `mobile_e164 (UNIQUE)`, `email`, `full_name`, `avatar_media_id`, `personal_qr_nonce`, `status` (`active|suspended|deactivated`), `created_at`, `updated_at`
- **`otp_challenges`**: `id`, `mobile_e164`, `otp_hash`, `purpose` (`login|register|enquiry|succession|reassignment`), `attempts`, `expires_at`, `verified_at`
- **`sessions`**: `id`, `user_id (FK)`, `refresh_token_hash`, `device_meta`, `revoked_at`, `expires_at`
- **`legal_documents`**: `id`, `doc_type` (`terms|aup|privacy|guest_terms|commercial`), `title`
- **`legal_document_versions`**: `id`, `document_id (FK)`, `version_code`, `full_text_md`, `synopsis_md`, `full_audio_s3_key`, `synopsis_audio_s3_key`, `requires_reacceptance`, `effective_at`, `published_by`
- **`user_consents`** *(append-only)*: `id`, `user_id (FK)`, `document_version_id (FK)`, `consent_role` (`subscriber_personal|org_payer_auth|guest`), `accepted_at`, `ip_hash`, `user_agent`
- **`commercial_configs`** *(effective-dated, no retrospective edits)*: `id`, `config_key` (`PS_ANNUAL_BASE|PS_GST_RATE|PA_MONTHLY_BASE|PA_GST_RATE|GUEST_FREE_COUNT|GUEST_UNIT_BASE|GUEST_GST_RATE|GUEST_SAC_CODE`), `numeric_value`, `text_value`, `effective_from`, `effective_to`, `created_by`
- **`subscriptions_ps`**: `id`, `beneficiary_user_id (FK)`, `establishment_id (FK, nullable)`, `payer_type` (`individual|organization`), `payer_user_id (FK)`, `payer_establishment_id (FK, nullable)`, `status` (`pending|active|expired|reassigned|suspended`), `base_amount_inr`, `gst_amount_inr`, `gross_amount_inr`, `starts_at`, `expires_at`, `reassigned_from_id`
- **`paid_associations`**: `id`, `beneficiary_user_id (FK)`, `host_establishment_id (FK)`, `payer_establishment_id (FK)`, `months_purchased`, `status` (`pending|active|expired|reassigned|disassociated`), `starts_at`, `expires_at`, `retained_task_id (FK, nullable)`
- **`upi_payment_intents`**: `id`, `idempotency_key (UNIQUE)`, `charge_type` (`PS|PA|EVENT_WALLET_DEPOSIT|EVENT_WALLET_SETTLEMENT`), `reference_entity_id`, `payer_user_id`, `consent_evidence_id (FK)`, `amount_paise`, `psp_qr_id`, `psp_utr (UNIQUE, nullable)`, `status` (`created|pending|verified|failed|duplicate|refunded`), `verified_at`
- **`payment_ledger`** *(immutable double-entry)*: `id`, `intent_id (FK)`, `entry_type` (`debit|credit|tax|refund|adjustment`), `account_code`, `amount_paise`, `created_at`
- **`invoices`** *(only for confirmed payments)*: `id`, `invoice_number (UNIQUE)`, `intent_id (FK)`, `charge_type`, `payer_legal_name`, `payer_gstin`, `taxable_paise`, `gst_paise`, `total_paise`, `pdf_s3_key`, `issued_at`

---

## 02. Domain 02 — Establishments, Marketplace & Enquiries

- **`establishments`**: `id (PK)`, `classification` (`individual|performing_group|organization`), `legal_name`, `display_name`, `slug (UNIQUE)`, `public_qr_code (UNIQUE)`, `primary_admin_user_id (FK)`, `validation_status` (`draft|pending|verified|correction_requested|rejected|suspended`), `country_code`, `state`, `city`, `address`, `google_business_url`, `is_published`, `created_at`
- **`verification_cases`**: `id`, `establishment_id (FK)`, `check_type`, `evidence_media_ids`, `automated_result`, `reviewer_admin_id`, `status`, `notes`, `resolved_at`
- **`taxonomy_categories`**: `id`, `parent_id`, `name`, `icon_name`, `pricing_basis_label`, `dynamic_attributes_schema (JSONB)`, `is_active`, `sort_order`
- **`taxonomy_tags`**: `id`, `tag_type` (`specialisation|event_type|audience|suggested`), `name`, `category_id`
- **`service_listings`**: `id (PK)`, `establishment_id (FK)`, `primary_category_id (FK)`, `title`, `description`, `min_commercial_value_inr` *(PR01 — single Above ₹X minimum only)*, `pricing_basis`, `coverage_locations (JSONB)`, `availability_notes`, `dynamic_attributes (JSONB)`, `is_published`, `created_at`
- **`portfolio_mappings`**: `id`, `establishment_id (FK)`, `service_listing_id (FK, nullable)`, `media_asset_id (FK)`, `sort_order`
- **`saved_items`**: `id`, `user_id (FK)`, `target_type` (`establishment|service_listing`), `target_id`, `created_at`, `UNIQUE(user_id, target_type, target_id)`
- **`requirements`**: `id (PK)`, `creator_user_id (FK)`, `creator_mobile_e164`, `source_workspace_id (nullable)`, `source_event_id (nullable)`, `title`, `distribution_mode` (`targeted|open`), `status` (`open|paused|completed`), `location_city`, `event_date_from`, `event_date_to`, `indicative_budget_inr`, `created_at`
- **`requirement_services`**: `id`, `requirement_id (FK)`, `category_id (FK)`, `dynamic_fields (JSONB)`
- **`requirement_targets`**: `id`, `requirement_id (FK)`, `establishment_id (FK)`, `match_type` (`targeted|matched`)
- **`opportunity_responses`**: `id`, `requirement_id (FK)`, `responder_establishment_id (FK)`, `responder_user_id (FK)`, `response_type` (`quick|structured`), `message`, `buyer_shortlist_state` (`none|shortlisted|archived`), `created_at`
- **`networking_requests`**: `id`, `requester_user_id (FK)`, `requester_establishment_id`, `recipient_establishment_id`, `status` (`pending|accepted|rejected|blocked`), `contact_card_shared_by_a`, `contact_card_shared_by_b`, `updated_at`

---

## 03. Domain 03 — Workspaces, Relationships, Events, Tasks, Guests, Venue & Mobility

- **`workspaces`**: `id (PK)`, `establishment_id (FK, nullable)`, `name`, `owner_user_id (FK)`, `created_at`
- **`directory_records`**: `id (PK)`, `workspace_id (FK)`, `record_type` (`team|client|vendor`), `linked_user_id (nullable)`, `linked_establishment_id (nullable)`, `access_state` (`info_only|pending_classification|active|inactive`), `display_name`, `mobile_e164`, `designation`, `kyc_meta (JSONB)`
- **`workspace_memberships`**: `id (PK)`, `workspace_id (FK)`, `user_id (FK)`, `contextual_role_type` (`partner|client|vendor|team`), `role_id (FK)`, `reporting_manager_membership_id (FK, nullable)`, `status` (`active|suspended|revoked`), `activated_at`
- **`business_associations`**: `id (PK)`, `host_workspace_id (FK)`, `partner_establishment_id (FK)`, `relationship_type` (`partner|client|vendor`), `status` (`pending|active|disassociated`), `paid_association_id (FK, nullable)`, `mutual_consent_at`
- **`roles` & `role_permissions` & `permission_overrides`**: `role_id`, `workspace_id`, `permission_key`, `resource_scope (JSONB)`, `granted_by_user_id`
- **`events`**: `id (PK)` *(single central Event ID)*, `creator_workspace_id (FK)`, `client_directory_id (nullable)`, `is_own_event`, `name`, `event_type`, `event_subtype`, `confirmation_status` (`tentative|confirmed|on_hold|postponed|cancelled`), `lifecycle_status` (`draft|active|concluded|closed`), `starts_at`, `ends_at`, `timezone`, `indoor_outdoor`, `domestic_international`, `country`, `city`, `venue_name`, `address`, `approx_pax`, `banner_media_id`, `seat_disclosure_mode` (`manual|on_checkin_trigger`), `activated_modules (JSONB)`
- **`event_spaces`**: `id`, `event_id (FK)`, `name`, `space_type`, `timezone`, `possession_at`, `rehearsal_at`, `dismantle_at`
- **`tasks`**: `id (PK)`, `workspace_id (FK)`, `event_id (FK, nullable)`, `client_directory_id (nullable)`, `phase` (`pre|during|post`), `category`, `title`, `description`, `starts_at`, `due_at`, `assigner_user_id (FK)`, `primary_assignee_user_id (FK, nullable)`, `progress_steps (0..10)`, `status` (`unassigned|assigned|in_progress|submitted|approved|returned|cancelled`), `approved_at`
- **`task_collaborators`**, **`task_progress_logs`**, **`task_media_items`** (`real_captured_at`, `description`, `moderation_status`), **`task_media_comments`** (per-media threaded comments)
- **`guests`**: `id (PK)` *(permanent client directory Guest ID)*, `owner_workspace_id (FK)`, `first_name`, `last_name`, `mobile_e164`, `email`, `nationality`, `city`, `dob`, `country_of_residence`, `guest_category`, `record_stage` (`info_only|preliminary|registered`), `custom_fields (JSONB)`
- **`guest_registration_forms`**: `id`, `event_id (FK)`, `token (UNIQUE)`, `config_schema (JSONB)`, `requires_approval`, `capacity_limit`, `closes_at`
- **`event_registrations`**: `id (PK)` *(separate from Guest ID)*, `event_id (FK)`, `guest_id (FK)`, `companion_token (UNIQUE)`, `rsvp_status` (`invited|accepted|declined|pending`), `registration_status` (`pending|approved|registered|cancelled`), `is_companion_of_reg_id (nullable)`, `seat_revealed_at`, `published_modules (JSONB)`, `UNIQUE(event_id, guest_id)`
- **`guest_qr_credentials`**: `id`, `event_registration_id (FK)`, `qr_token_hash (UNIQUE)`, `valid_from`, `valid_until`, `status` (`active|revoked|replaced|expired`), `revoked_at`
- **`scan_transactions`** *(immutable, idempotent)*: `id`, `client_tx_id (UNIQUE)`, `event_id (FK)`, `event_registration_id (FK)`, `scanner_user_id (FK)`, `gate_label`, `scan_mode` (`entry|exit|reentry|activity`), `activity_id (nullable)`, `scanned_at`, `synced_at`, `is_first_distinct_entry`, `conflict_status`
- **`gift_redemptions`**: `id`, `client_tx_id (UNIQUE)`, `event_id (FK)`, `event_registration_id (FK)`, `station_id`, `gift_item_id`, `gift_qr_code`, `scanner_user_id`, `is_admin_override`, `override_reason`, `redeemed_at`
- **`event_wallets` & `event_wallet_ledger`**: `event_id (PK/FK)`, `payer_workspace_id`, `expected_pax`, `deposit_balance_paise`, `confirmed_distinct_checkins`, `free_allowance (50)`, `chargeable_count`, `base_charge_paise`, `tax_paise`, `reconciliation_status` (`provisional|reconciled|settled`)
- **`venues`**, **`venue_layouts`** (`dimensions_json`, `unit`, `rotation_deg`, `is_operational_selected`, `version`), **`venue_seats`** (`stable_seat_id`, `seat_set_number`, `seat_set_name`, `zone_id`, `coords_json`), **`seat_allocations`** (`layout_id`, `seat_id`, `event_registration_id`, `status`), **`seating_snapshots`**, **`creative_areas`**, **`creative_references`**, **`production_artworks`**
- **`itinerary_activities`** (`id` = Activity ID, `event_id`, `actual_name`, `category`, `starts_at`, `ends_at`, `timezone`, `owner_user_id`, `qr_enabled`), **`activity_participants`**, **`activity_attendance`** (`expected|present|not_recorded|skipped|rejoined`)
- **`travel_segments`**, **`guest_documents`** (`doc_type`, `passport_expiry_date`, `six_month_warning_flagged`, `verification_stage`, `s3_key_encrypted`), **`visa_records`** (`stage`), **`tickets`** (`pnr`, `mapped_guest_id`, `published_at`)
- **`hotel_blocks`**, **`room_allocations`** (`room_number`, `room_disclosed_at`, `voucher_media_id`), **`vehicles_drivers`**, **`transfer_legs`**, **`transfer_requests`**, **`bulk_import_jobs`**
- **`vendor_requirements`**, **`external_commercial_docs`** (`doc_type`, `info_status: approve|negotiate|disapprove`), **`delivery_acceptances`**, **`inventory_items`**, **`inventory_movements`**, **`artists_speakers`**, **`artist_engagements`**, **`hospitality_menus`**, **`fb_orders`**
- **`event_licences`** (`status`, `obtained_copy_media_id` — CHECK constraint enforces NOT NULL when `status='obtained'`), **`emergency_contacts`**, **`incidents`**, **`surveys`**, **`survey_responses`** *(decoupled `respondent_hash` when anonymous)*, **`event_closures`**, **`event_archives`**

---

## 04. Domains 04, 05 & 06 — Comms, Media, Reports & Provider Governance

- **`chat_threads`** (`context_type: marketplace_req|relationship|workspace|event|task`, `context_id`), **`chat_participants`**, **`chat_messages`**
- **`connected_channels`** (`owner_establishment_id`, `channel_type: whatsapp|email`, `provider`, `sender_identifier`, `encrypted_oauth_tokens`, `health_status`), **`channel_delegations`**, **`creative_library`**, **`broadcast_lists`**, **`campaigns`**, **`campaign_deliveries`**
- **`media_assets`** (`s3_bucket`, `s3_key`, `mime_type`, `sha256`, `malware_status`, `moderation_status: pending|cleared|quarantined|rejected`, `visibility: public|private`), **`moderation_cases`**
- **`report_definitions`** (seeded 136 canonical records), **`report_schedules`**, **`report_export_jobs`**, **`ask_ev8nt_sessions`**
- **`provider_admins`**, **`provider_roles`**, **`exceptional_access_grants`** (`admin_id`, `reason`, `ticket_id`, `target_scope`, `expires_at`), **`cms_content`**, **`support_tickets`**, **`audit_logs`** *(partitioned append-only)*
