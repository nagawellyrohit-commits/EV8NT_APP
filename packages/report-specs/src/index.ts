/**
 * @ev8nt/report-specs — Programmatic Registry of All 136 Canonical Reports & 37 Hubs
 * Generated directly from frozen Figma File 01 (09A–09D / UI06-V16 Approved).
 */

export type ReportRoleFamily =
  | 'provider_admin'
  | 'marketplace_admin'
  | 'event_operations'
  | 'workspace_partner_client'
  | 'vendor'
  | 'individual_user'
  | 'personal_guest'
  | 'marketplace_publisher';

export type MetricTruthState = 'actual' | 'provisional' | 'unavailable' | 'not_applicable';

export interface CanonicalReportSpec {
  id: string;
  title: string;
  roleFamily: ReportRoleFamily;
  filters: string;
  measures: string;
  boundary: string;
  sourceNode: string;
}

export interface ReportHubSpec {
  id: string;
  name: string;
  sourceNode: string;
}

export const CANONICAL_REPORTS: readonly CanonicalReportSpec[] = [
    {
        "id":  "P01",
        "title":  "Workspace Adoption",
        "roleFamily":  "provider_admin",
        "filters":  "Date cohort; geography; workspace type",
        "measures":  "Unique created workspaces, active workspace count, new and retained workspaces; aggregate only",
        "boundary":  "Open workspace creation does not imply verification or paid user status.",
        "sourceNode":  "15:12232"
    },
    {
        "id":  "P02",
        "title":  "Workspace Acquisition",
        "roleFamily":  "provider_admin",
        "filters":  "Date cohort; acquisition source (if known); region",
        "measures":  "Created workspaces by attributable entry source; invitation vs direct; verified source only",
        "boundary":  "Unknown source stays unknown; no invented attribution.",
        "sourceNode":  "15:12233"
    },
    {
        "id":  "P03",
        "title":  "User Adoption",
        "roleFamily":  "provider_admin",
        "filters":  "Date cohort; region; user class",
        "measures":  "Distinct verified personal identities, active PS users, paid PA relations, active operational users separately",
        "boundary":  "Never count a paid association as another unique person.",
        "sourceNode":  "15:12234"
    },
    {
        "id":  "P04",
        "title":  "Registration Conversion",
        "roleFamily":  "provider_admin",
        "filters":  "Date cohort; registration classification; source",
        "measures":  "Started valid registration journeys, completed verification, paid activated registrations, step drop-offs and conversion by same cohort",
        "boundary":  "Visitor sessions and paid identities are different units; no free registered users.",
        "sourceNode":  "15:12235"
    },
    {
        "id":  "P05",
        "title":  "Geographic Coverage",
        "roleFamily":  "provider_admin",
        "filters":  "Country; state; city; category; period",
        "measures":  "Validated establishment count, published service coverage, distinct workspace geography and demand coverage",
        "boundary":  "Use recorded or authorised aggregate locations; no precise private user tracking.",
        "sourceNode":  "15:12236"
    },
    {
        "id":  "P06",
        "title":  "Primary Subscription \u0026 Paid Association Status",
        "roleFamily":  "provider_admin",
        "filters":  "Entitlement type; paid-through; payer type; establishment; status",
        "measures":  "PS active/expired/suspended; paid PA active/expired and operationally usable separately; independent establishment entitlement",
        "boundary":  "PA validity can remain active while PS access is suspended; never infer access from payment alone.",
        "sourceNode":  "15:12237"
    },
    {
        "id":  "P07",
        "title":  "Primary Renewal \u0026 Association Expiry Pipeline",
        "roleFamily":  "provider_admin",
        "filters":  "Upcoming date window; PS/PA; payer; subscription status",
        "measures":  "Annual PS due dates; PA tenure/expiry dates; affected access and authorised payer follow-up",
        "boundary":  "PA extension/purchase is not an annual PS renewal.",
        "sourceNode":  "15:12238"
    },
    {
        "id":  "P08",
        "title":  "Primary Renewal \u0026 Paid Association Purchases",
        "roleFamily":  "provider_admin",
        "filters":  "Period; PS cohort; PA tenure; payer",
        "measures":  "Eligible PS renewals, successful renewals, renewal rate; PA purchases/extensions and paid-months separately",
        "boundary":  "Renewal rate uses eligible PS due in selected cohort; no duplicate renewal counts.",
        "sourceNode":  "15:12239"
    },
    {
        "id":  "P09",
        "title":  "Subscription Payer Mix",
        "roleFamily":  "provider_admin",
        "filters":  "PS/PA; individual/business payer; period",
        "measures":  "Paid PS counts and receipts by payer class; PA counts, paid-months and receipts by payer class",
        "boundary":  "One settled payment/entitlement identifier; no duplicate counting across workspaces.",
        "sourceNode":  "15:12240"
    },
    {
        "id":  "P10",
        "title":  "Retention \u0026 Reactivation",
        "roleFamily":  "provider_admin",
        "filters":  "Paid PS renewal cohort; reactivation window; PA expiry; registration cohort",
        "measures":  "PS retained/lapsed/reactivated; PA expiry; visitor-to-paid conversion separately",
        "boundary":  "Distinguish returns, renewal and original conversion; never call active PA a retained PS.",
        "sourceNode":  "15:12241"
    },
    {
        "id":  "P11",
        "title":  "Primary Subscription \u0026 Paid Association Revenue",
        "roleFamily":  "provider_admin",
        "filters":  "Invoice period; payment date; entitlement type; jurisdiction",
        "measures":  "Settled PS and PA receipts, base, GST, gross, refund adjustments; recognised reporting basis explicitly named",
        "boundary":  "No third-party channel billing, vendor payment or commission counted as EV8NT subscription revenue. Respect historic invoiced terms.",
        "sourceNode":  "15:12242"
    },
    {
        "id":  "P12",
        "title":  "Invoice \u0026 Tax Register",
        "roleFamily":  "provider_admin",
        "filters":  "Invoice date; PS/PA/guest charge type; tax status; verified payer access",
        "measures":  "Invoice number, date, taxable base, tax as invoiced, total, payment reference, adjustment status",
        "boundary":  "Only authorised invoice access; GST on guest charges as configured, not assumed.",
        "sourceNode":  "15:12243"
    },
    {
        "id":  "P13",
        "title":  "UPI Collections \u0026 Pending Reconciliation",
        "roleFamily":  "provider_admin",
        "filters":  "Payment date; verified UPI reference; charge type; match status",
        "measures":  "Expected charge, verified settlement, unmatched or duplicate reference, pending-duration bucket",
        "boundary":  "No credit receivable or vendor ageing; UPI QR only; no manual unsupported activation.",
        "sourceNode":  "15:12244"
    },
    {
        "id":  "P14",
        "title":  "Payment \u0026 Reconciliation Exceptions",
        "roleFamily":  "provider_admin",
        "filters":  "Date; transaction type; issue; resolution status",
        "measures":  "Verified match, amount mismatch, duplicate, unconfirmed, failed/refund exceptions and resolution history",
        "boundary":  "Provider confirmation required; do not expose UPI credentials or mark paid manually.",
        "sourceNode":  "15:12245"
    },
    {
        "id":  "P15",
        "title":  "Guest Charge Reconciliation",
        "roleFamily":  "provider_admin",
        "filters":  "Event ID; creator workspace; event status; reconciliation state",
        "measures":  "Unique confirmed check-ins, first 50 free, chargeable count, base ₹10 each, deposit, shortage/surplus, applicable tax/adjustment",
        "boundary":  "Repeat entry, gift, itinerary, retry scans excluded; provisional offline data not final charge.",
        "sourceNode":  "15:12246"
    },
    {
        "id":  "P16",
        "title":  "Connected Channel Usage",
        "roleFamily":  "provider_admin",
        "filters":  "Channel; period; business scope; connected status",
        "measures":  "Authorised channel counts, accepted/sent/delivered/failed as reported, usage counts",
        "boundary":  "Third-party owners pay directly; no EV8NT resale revenue or access to private message content.",
        "sourceNode":  "15:12247"
    },
    {
        "id":  "P17",
        "title":  "Event Adoption",
        "roleFamily":  "provider_admin",
        "filters":  "Date cohort; event state; region/category when authorised",
        "measures":  "Distinct Event IDs created, active, concluded, closed; events per authorised workspace aggregate",
        "boundary":  "Same shared event counts once across related workspaces.",
        "sourceNode":  "15:12248"
    },
    {
        "id":  "P18",
        "title":  "Module Adoption",
        "roleFamily":  "provider_admin",
        "filters":  "Module; period; role class; workspace cohort",
        "measures":  "Distinct authorised active users/workspaces per module; use frequency and relevant adoption denominator",
        "boundary":  "No content inspection; no unsupported engagement event instrumentation.",
        "sourceNode":  "15:12249"
    },
    {
        "id":  "P19",
        "title":  "Operational Activity",
        "roleFamily":  "provider_admin",
        "filters":  "Module; period; aggregate event/workspace context",
        "measures":  "Counts of approved operational actions: task progress, published itinerary, validated scans, completed event operations",
        "boundary":  "Metadata and aggregate only; no private evidence or chat.",
        "sourceNode":  "15:12250"
    },
    {
        "id":  "P20",
        "title":  "Guest Transaction Integrity",
        "roleFamily":  "provider_admin",
        "filters":  "Event; period; station; sync status; exception type",
        "measures":  "Valid distinct transactions, duplicates, revoked/expired rejects, local-queued, synced and unresolved conflicts",
        "boundary":  "Provider sees permitted integrity metadata, not unrestricted guest identity.",
        "sourceNode":  "15:12251"
    },
    {
        "id":  "P21",
        "title":  "Feature Engagement Trends",
        "roleFamily":  "provider_admin",
        "filters":  "Period; feature; cohort",
        "measures":  "Authorised feature visits/actions by anonymised or aggregate cohort; use rates; trends",
        "boundary":  "Not native reviews, paid rank, identity surveillance or unapproved telemetry.",
        "sourceNode":  "15:12252"
    },
    {
        "id":  "P22",
        "title":  "Access \u0026 Role Changes",
        "roleFamily":  "provider_admin",
        "filters":  "Date; provider role; relationship type; PS/PA; change type",
        "measures":  "Roles granted/revoked, relationship activation/disassociation, reassignment, previous/new scope and audit",
        "boundary":  "Least privilege; no authority inferred from designation or paid status.",
        "sourceNode":  "15:12253"
    },
    {
        "id":  "P23",
        "title":  "Provider Administration Audit",
        "roleFamily":  "provider_admin",
        "filters":  "Period; authorised actor; action; result; target type",
        "measures":  "Provider configuration, approval, restriction, exceptional access, tariff and moderation audit metadata",
        "boundary":  "Access logs themselves are permission restricted; no sensitive values.",
        "sourceNode":  "15:12254"
    },
    {
        "id":  "P24",
        "title":  "Security \u0026 Authentication Exceptions",
        "roleFamily":  "provider_admin",
        "filters":  "Period; security exception type; status",
        "measures":  "Authentication failures, suspicious/blocked attempts, resolution, masked identifiers",
        "boundary":  "No OTP, passwords, tokens or precise private location.",
        "sourceNode":  "15:12255"
    },
    {
        "id":  "P25",
        "title":  "Privacy \u0026 Consent Requests",
        "roleFamily":  "provider_admin",
        "filters":  "Period; request type; policy version; state",
        "measures":  "Consent/version acknowledgements, revocation/data requests, case status and time",
        "boundary":  "Only authorised operational metadata; no private data disclosure.",
        "sourceNode":  "15:12256"
    },
    {
        "id":  "P26",
        "title":  "Support Queue \u0026 SLA",
        "roleFamily":  "provider_admin",
        "filters":  "Period; issue type; priority; status; support queue",
        "measures":  "Open, assigned, resolved, elapsed time, configured SLA attainment where configured",
        "boundary":  "No invented SLA target; protected case evidence needs authorised scope.",
        "sourceNode":  "15:12257"
    },
    {
        "id":  "P27",
        "title":  "Service Availability",
        "roleFamily":  "provider_admin",
        "filters":  "Period; service/integration; status",
        "measures":  "Observed service availability and incident intervals; missing measurement distinguished",
        "boundary":  "No uptime guarantee; unavailable instrumentation marked unavailable.",
        "sourceNode":  "15:12258"
    },
    {
        "id":  "P28",
        "title":  "Offline Sync Health",
        "roleFamily":  "provider_admin",
        "filters":  "Period; service; sync status; event aggregate",
        "measures":  "Queued, accepted, rejected, duplicate, unresolved; sync delay distribution where measured",
        "boundary":  "Offline cross-device dedup not guaranteed; reconciliation authoritative.",
        "sourceNode":  "15:12259"
    },
    {
        "id":  "P29",
        "title":  "Application Error \u0026 Latency",
        "roleFamily":  "provider_admin",
        "filters":  "Period; service; app version; error class",
        "measures":  "Measured failures, request latency, error rate with denominator, sample count",
        "boundary":  "Minimise diagnostic metadata; no credentials/private content; unavailable telemetry not zero.",
        "sourceNode":  "15:12260"
    },
    {
        "id":  "P30",
        "title":  "Service Incident Resolution",
        "roleFamily":  "provider_admin",
        "filters":  "Period; service; severity; incident state",
        "measures":  "Open/resolved incidents, elapsed-to-resolution, affected service, exception history",
        "boundary":  "No external emergency dispatch claims; service incident scope only.",
        "sourceNode":  "15:12261"
    },
    {
        "id":  "M01",
        "title":  "Listing Owner Acquisition Funnel",
        "roleFamily":  "marketplace_admin",
        "filters":  "Period; classification; category; geography; source",
        "measures":  "Started listing registrations, verified, paid PS entitlement, published; cohort conversion",
        "boundary":  "Separate establishment entitlement; never category-block billing.",
        "sourceNode":  "15:12264"
    },
    {
        "id":  "M02",
        "title":  "Validation Queue \u0026 Quality",
        "roleFamily":  "marketplace_admin",
        "filters":  "Period; classification; check type; status",
        "measures":  "Pending, verified, correction requested, exception review, rejected/suspended; turnaround",
        "boundary":  "Evidence masked and reviewed only by authorised validation role.",
        "sourceNode":  "15:12265"
    },
    {
        "id":  "M03",
        "title":  "Published Supply",
        "roleFamily":  "marketplace_admin",
        "filters":  "Category; tags; industry; occasion; coverage; publication state",
        "measures":  "Distinct published businesses and active service listings; pending/restricted separately",
        "boundary":  "No native review scores or paid preference.",
        "sourceNode":  "15:12266"
    },
    {
        "id":  "M04",
        "title":  "Category \u0026 Region Coverage",
        "roleFamily":  "marketplace_admin",
        "filters":  "Category; region; service coverage; period",
        "measures":  "Published active supply vs attributable public demand evidence; category/location gaps",
        "boundary":  "Multi-category listings can overlap; distinct businesses deduplicated.",
        "sourceNode":  "15:12267"
    },
    {
        "id":  "M05",
        "title":  "Marketplace \u0026 Establishment Entitlements",
        "roleFamily":  "marketplace_admin",
        "filters":  "Business/profile; independent establishment; entitlement type; status",
        "measures":  "Validated profiles; PS entitlement validity; separate establishment subscriptions; listing access states",
        "boundary":  "Multiple services under establishment do not require category blocks; PA never replaces PS.",
        "sourceNode":  "15:12268"
    },
    {
        "id":  "M06",
        "title":  "Marketplace Entitlement Renewal",
        "roleFamily":  "marketplace_admin",
        "filters":  "PS paid-through; establishment; renewal cohort; geography",
        "measures":  "Eligible independent PS/establishment renewals due, paid, lapsed; references canonical P06–P08/P12",
        "boundary":  "No duplicated marketplace/workspace subscription revenue; use same records.",
        "sourceNode":  "15:12269"
    },
    {
        "id":  "M07",
        "title":  "Organic Search \u0026 Discovery",
        "roleFamily":  "marketplace_admin",
        "filters":  "Query category; aggregate region; period",
        "measures":  "Organic discovery queries, results, profile/service impressions and clicks; result rate",
        "boundary":  "English text search; no voice/multilingual or paid ranking; sensitive raw queries not exposed.",
        "sourceNode":  "15:12270"
    },
    {
        "id":  "M08",
        "title":  "Search Gaps \u0026 Coverage Demand",
        "roleFamily":  "marketplace_admin",
        "filters":  "Category; broad region; period; coverage",
        "measures":  "Queries with no eligible results, unmet requirement category/coverage indicators",
        "boundary":  "No inferred sensitive intent; small counts/privacy thresholds as approved at engineering.",
        "sourceNode":  "15:12271"
    },
    {
        "id":  "M09",
        "title":  "Discovery Engagement",
        "roleFamily":  "marketplace_admin",
        "filters":  "Period; category; engagement type",
        "measures":  "Impressions, profile views, saves, submitted requests, accepted requests, paid engagement counts",
        "boundary":  "Unpaid visitor sees request/conversation counts only, not identity or content.",
        "sourceNode":  "15:12272"
    },
    {
        "id":  "M10",
        "title":  "Opportunity Matching",
        "roleFamily":  "marketplace_admin",
        "filters":  "Requirement category; location; status; period",
        "measures":  "Eligible matches, distributed requests, expressions of interest, accepted requests, pause/complete/reopen status",
        "boundary":  "No quote booking, transaction value, commission or forced contact disclosure.",
        "sourceNode":  "15:12273"
    },
    {
        "id":  "M11",
        "title":  "Private Reports \u0026 Governance",
        "roleFamily":  "marketplace_admin",
        "filters":  "Period; report type; status; action",
        "measures":  "Private reports, moderation pending/released/restricted, appeals and resolution; evidence access controlled",
        "boundary":  "No public ratings/reviews; no automatic bans solely on AI flag.",
        "sourceNode":  "15:12274"
    },
    {
        "id":  "M12",
        "title":  "Taxonomy \u0026 Classification Quality",
        "roleFamily":  "marketplace_admin",
        "filters":  "Category; tag/industry/occasion; version; status",
        "measures":  "Taxonomy usage, missing/invalid mappings, approved classification changes",
        "boundary":  "Provider controlled dynamic masters; no mandatory new commercial category blocks.",
        "sourceNode":  "15:12275"
    },
    {
        "id":  "E01",
        "title":  "Event Readiness",
        "roleFamily":  "event_operations",
        "filters":  "Event; location/space; module; phase; due window",
        "measures":  "Readiness indicators from relevant modules; actual outstanding task, guest, logistics, licence and production exceptions",
        "boundary":  "Not an invented composite score; inactive modules N/A, not zero readiness.",
        "sourceNode":  "15:12315"
    },
    {
        "id":  "E02",
        "title":  "Event Lifecycle \u0026 Milestones",
        "roleFamily":  "event_operations",
        "filters":  "Event; lifecycle state; period; location",
        "measures":  "Draft/active/concluded/closed dates, milestones, linked schedules and status changes",
        "boundary":  "Scheduled conclusion differs from authorised final closure.",
        "sourceNode":  "15:12316"
    },
    {
        "id":  "E03",
        "title":  "Schedule \u0026 Change Impact",
        "roleFamily":  "event_operations",
        "filters":  "Event; location; named activity; revision; affected module",
        "measures":  "Changed dates/activities, affected tasks/guest allocations, review/approval status, publication history",
        "boundary":  "No automatic cascading reschedule; independently authorised task revision.",
        "sourceNode":  "15:12317"
    },
    {
        "id":  "E04",
        "title":  "Event Operational Exceptions",
        "roleFamily":  "event_operations",
        "filters":  "Event; module; severity/category; owner; status; due",
        "measures":  "Outstanding operational exceptions, reason, owner, deadline, accepted documented exceptions",
        "boundary":  "Does not waive external legal obligations or commercial settlement.",
        "sourceNode":  "15:12318"
    },
    {
        "id":  "E05",
        "title":  "Task Completion",
        "roleFamily":  "event_operations",
        "filters":  "Event or standalone; assignee; phase; category; date",
        "measures":  "Task count by unassigned/assigned/in progress/completed/cancelled; due/overdue and 0–10 progress",
        "boundary":  "Completion based on actual task records; cancelled separate; no derived employee rating.",
        "sourceNode":  "4:5351"
    },
    {
        "id":  "E06",
        "title":  "Task Phase \u0026 Category",
        "roleFamily":  "event_operations",
        "filters":  "Event; pre/during/post phase; category; label; due",
        "measures":  "Task volumes, progress and status by phase/category and deadline",
        "boundary":  "Same canonical task record; single task may appear in filtered views without double count.",
        "sourceNode":  "15:12319"
    },
    {
        "id":  "E07",
        "title":  "Task Delays \u0026 Accountability",
        "roleFamily":  "event_operations",
        "filters":  "Event; task; assignee; reporting manager; due window",
        "measures":  "Open overdue, completed late/on time, lateness from confirmed due/completion time; responsibility and history",
        "boundary":  "No employee surveillance/capacity planning; use permitted reporting hierarchy.",
        "sourceNode":  "15:12320"
    },
    {
        "id":  "E08",
        "title":  "Task Evidence \u0026 Approvals",
        "roleFamily":  "event_operations",
        "filters":  "Event; assignee; evidence status; approval state; date",
        "measures":  "0–10 updates, dated media status/description/comments, pending approvals, revision and completion history",
        "boundary":  "Quarantined media hidden; restricted attachments; preserve original approver scope.",
        "sourceNode":  "15:12321"
    },
    {
        "id":  "E09",
        "title":  "Guest Acquisition",
        "roleFamily":  "event_operations",
        "filters":  "Event; acquisition method; guest category; period",
        "measures":  "Invited/registered unique event registrations; secure web link/WhatsApp/email/manual/bulk sources, status, duplicate review",
        "boundary":  "Guest acquisition before directory; no paid subscription required for guest.",
        "sourceNode":  "15:12322"
    },
    {
        "id":  "E10",
        "title":  "Invitation Delivery",
        "roleFamily":  "event_operations",
        "filters":  "Event; campaign; channel; audience list; date",
        "measures":  "Unique intended guests, sent/accepted/delivered/failed as channel supports, invitation retry",
        "boundary":  "Do not equate delivery with read or attendance; no external provider invoice as platform charge.",
        "sourceNode":  "15:12323"
    },
    {
        "id":  "E11",
        "title":  "RSVP Conversion",
        "roleFamily":  "event_operations",
        "filters":  "Event; guest category; RSVP status; campaign/period",
        "measures":  "Invited unique guest records; accepted, declined, pending plus registered count and conversion by defined denominator",
        "boundary":  "Same person/event dedup; separate RSVP and registration stages.",
        "sourceNode":  "15:12324"
    },
    {
        "id":  "E12",
        "title":  "Registration Completeness",
        "roleFamily":  "event_operations",
        "filters":  "Event; guest category; registration status; required field type",
        "measures":  "Submitted/complete/incomplete/verification exceptions, passport/document status if applicable",
        "boundary":  "No passport numbers/images or raw KYC in default export; secure personalised guest microsite.",
        "sourceNode":  "15:12325"
    },
    {
        "id":  "E13",
        "title":  "Guest Category \u0026 Segmentation",
        "roleFamily":  "event_operations",
        "filters":  "Event; category; group; authorised segmentation fields",
        "measures":  "Guest records by category/group, cohort size; membership dedup in overall count",
        "boundary":  "Sensitive/dietary fields only authorised; no unsolicited private data.",
        "sourceNode":  "15:12326"
    },
    {
        "id":  "E14",
        "title":  "QR Credential Lifecycle",
        "roleFamily":  "event_operations",
        "filters":  "Event; QR status; validity window; credential action",
        "measures":  "Issued, active, suspended/revoked, replaced, expired, invalid scan exceptions and timestamps",
        "boundary":  "Guest QR event-specific, nontransferable; personal QR separate; never export QR secrets by default.",
        "sourceNode":  "15:12327"
    },
    {
        "id":  "E15",
        "title":  "Live Check-In Attendance",
        "roleFamily":  "event_operations",
        "filters":  "Event; time window; gate; guest category; validation status",
        "measures":  "Distinct registered checked-in guests, pending offline count, repeat entry separate; final no-show after reconciliation",
        "boundary":  "Live counts provisional until sync; no-show only after conclusion, eligibility and dedup.",
        "sourceNode":  "4:7353"
    },
    {
        "id":  "E16",
        "title":  "Gate \u0026 Time Distribution",
        "roleFamily":  "event_operations",
        "filters":  "Event; gate; scan mode; time window",
        "measures":  "Check-in volume by gate/time; unique within chosen scope, repeat/re-entry scans separately",
        "boundary":  "Gate totals may overlap guests; do not sum as unique total; local time clearly tagged.",
        "sourceNode":  "15:12328"
    },
    {
        "id":  "E17",
        "title":  "Scan \u0026 Offline Reconciliation",
        "roleFamily":  "event_operations",
        "filters":  "Event; authorised scanner/device/station; scan result; sync state",
        "measures":  "Local pending, accepted, duplicates, invalid/revoked/wrong-event rejects, conflict history and resolved state",
        "boundary":  "Idempotent server dedup; do not assume cross-device live dedup offline.",
        "sourceNode":  "15:12329"
    },
    {
        "id":  "E18",
        "title":  "Gift Distribution \u0026 Stock",
        "roleFamily":  "event_operations",
        "filters":  "Event; gift/station; item; eligibility; redemption state",
        "measures":  "Entitlement count, unique redemptions, stock allocation, issue/return/count discrepancy",
        "boundary":  "Gift scan never creates a guest charge; scope to permitted station.",
        "sourceNode":  "15:12330"
    },
    {
        "id":  "E19",
        "title":  "Guest Charge Ledger",
        "roleFamily":  "event_operations",
        "filters":  "Event; creator payer; charge/reconciliation state; period",
        "measures":  "Unique confirmed check-ins, 50 free, chargeable count × ₹10, deposit, shortage/surplus and applicable adjustments",
        "boundary":  "Live scan continuity despite payment issues; base only until verified applicable tax/settlement.",
        "sourceNode":  "15:12331"
    },
    {
        "id":  "E20",
        "title":  "Venue Capacity \u0026 Allocation Utilisation",
        "roleFamily":  "event_operations",
        "filters":  "Event; location/space; layout version; day/session",
        "measures":  "Planned capacity, configured seats, allocated seats, unallocated seats and applicable valid attendance flags",
        "boundary":  "Not physical occupancy or safety certification; 2D/basic 3D and area gallery stay separate from data.",
        "sourceNode":  "15:12332"
    },
    {
        "id":  "E21",
        "title":  "Seat Allocation Coverage",
        "roleFamily":  "event_operations",
        "filters":  "Event; layout/version; zone; session; guest category",
        "measures":  "Allocated/eligible guests, reserved/unassigned seats, coverage %, and allowed guest/seat ID mapping",
        "boundary":  "Published allocation linked to event/guest; guest disclosure host-controlled at/after check-in.",
        "sourceNode":  "4:8565"
    },
    {
        "id":  "E22",
        "title":  "Seating Conflicts \u0026 Revision",
        "roleFamily":  "event_operations",
        "filters":  "Event; layout/version; seat/zone; change status",
        "measures":  "Duplicate/conflicting allocation, reassigned seats, affected guests, change and publication history",
        "boundary":  "External creative visuals not interpreted as authoritative allocation; no creative approval workflow.",
        "sourceNode":  "15:12333"
    },
    {
        "id":  "E23",
        "title":  "Zone Allocation \u0026 Attendance",
        "roleFamily":  "event_operations",
        "filters":  "Event; space; zone; layout/session; attendance association",
        "measures":  "Configured/allocated seats by zone, unallocated/capacity exceptions, check-in flag where applicable",
        "boundary":  "No physical seat/zone occupancy, marshal or wrong-seat tracking.",
        "sourceNode":  "15:12334"
    },
    {
        "id":  "E24",
        "title":  "Programme \u0026 Session Delivery",
        "roleFamily":  "event_operations",
        "filters":  "Event; actual named itinerary activity; day; location; assigned owner",
        "measures":  "Planned/current times, activity status, schedule revisions, responsible person, execution completion",
        "boundary":  "Use actual named activities; no AM/PM bucket substitute.",
        "sourceNode":  "15:12335"
    },
    {
        "id":  "E25",
        "title":  "Session Allocation \u0026 Attendance",
        "roleFamily":  "event_operations",
        "filters":  "Event; named activity; day/session; group; allocation/attendance",
        "measures":  "Eligible/allocated participants, optional QR check-ins, manual confirmations, not recorded/skipped and rejoined where recorded",
        "boundary":  "QR optional per activity; no inferred absence from disabled scans; separate activity IDs; no repeated event guest charge.",
        "sourceNode":  "4:9131"
    },
    {
        "id":  "E26",
        "title":  "Programme Delay \u0026 Change",
        "roleFamily":  "event_operations",
        "filters":  "Event; named activity; revision; affected records",
        "measures":  "Delay, rescheduled activity, actual time, conflicts, impacted participants and communication status",
        "boundary":  "No automatic external booking/change or inferred group attendance.",
        "sourceNode":  "15:12336"
    },
    {
        "id":  "E27",
        "title":  "Travel Reservation \u0026 Allocation Readiness",
        "roleFamily":  "event_operations",
        "filters":  "Event; segment; mode; origin/destination; group; dates; readiness",
        "measures":  "External reservation refs, planned capacity, mapped/confirmed passengers, unmatched tickets and booking status",
        "boundary":  "No live travel booking, rate retrieval or automatic fetching without future authorised API.",
        "sourceNode":  "15:12337"
    },
    {
        "id":  "E28",
        "title":  "Passenger Manifest, Visa \u0026 Document Readiness",
        "roleFamily":  "event_operations",
        "filters":  "Event; named travel segment; passenger group; document/visa stage; ticket status",
        "measures":  "Document completeness/expiry alerts, visa applied/query/rejected/reapply/approved, ticket issued/mapped/published, boarding confirmation",
        "boundary":  "Passport six-month threshold is configured warning and externally verified visa requirement, not visa guarantee; documents masked/default excluded.",
        "sourceNode":  "15:12338"
    },
    {
        "id":  "E29",
        "title":  "Travel Changes \u0026 Exceptions",
        "roleFamily":  "event_operations",
        "filters":  "Event; segment; passenger/group; issue; date",
        "measures":  "Missing/unmatched documents/tickets, external amendment/cancellation confirmation, linked impacts and review",
        "boundary":  "External provider confirmation required; no fabricated ticket/visa status.",
        "sourceNode":  "15:12339"
    },
    {
        "id":  "E30",
        "title":  "Room Inventory \u0026 Allocation Utilisation",
        "roleFamily":  "event_operations",
        "filters":  "Event; property; date/night; room category; block",
        "measures":  "Reserved/named/unallocated/released external room-night capacity, allocated inventory, utilisation %",
        "boundary":  "Not physical occupancy; no PMS/live hotel bookings; no room numbers to unauthorised guests.",
        "sourceNode":  "4:10298"
    },
    {
        "id":  "E31",
        "title":  "Guest Rooming \u0026 Stay",
        "roleFamily":  "event_operations",
        "filters":  "Event; property; dates; guest category; room status",
        "measures":  "Rooming list, guest mapping, check-in/out operational confirmation, voucher and room disclosure status",
        "boundary":  "Host decides before tour or check-in; sensitive room/PAX information scoped.",
        "sourceNode":  "15:12340"
    },
    {
        "id":  "E32",
        "title":  "Accommodation Conflicts",
        "roleFamily":  "event_operations",
        "filters":  "Event; property; date; allocation state",
        "measures":  "Unallocated/over-capacity/duplicate room assignments, change/extension, confirmed external release",
        "boundary":  "No automatic external hotel cancellation or booking.",
        "sourceNode":  "15:12341"
    },
    {
        "id":  "E33",
        "title":  "Transfer Scheduling",
        "roleFamily":  "event_operations",
        "filters":  "Event; named transfer leg; arrival/departure segment; group; date",
        "measures":  "Vehicle/driver assignment, pickup and drop/time, guests notified, operational status and optional requests",
        "boundary":  "Client-facilitated or self-funded external arrangements; no in-app ride booking or payment.",
        "sourceNode":  "4:10850"
    },
    {
        "id":  "E34",
        "title":  "Vehicle Utilisation \u0026 Manifest",
        "roleFamily":  "event_operations",
        "filters":  "Event; vehicle; leg; group; date",
        "measures":  "Seat/luggage capacity, assigned pax, optional boarding checks, manifests, remaining capacity",
        "boundary":  "Manual/optional QR verification; no live GPS, no attendance inferred from schedule.",
        "sourceNode":  "15:12342"
    },
    {
        "id":  "E35",
        "title":  "Transfer Delays \u0026 Conflicts",
        "roleFamily":  "event_operations",
        "filters":  "Event; transfer leg; delay/conflict/exception; owner",
        "measures":  "Pending confirmations, missed pickups, capacity conflict, delays, changes and latest guest/driver notification",
        "boundary":  "Operational recorded status only; externally confirmed changes.",
        "sourceNode":  "15:12343"
    },
    {
        "id":  "E36",
        "title":  "Channel Delivery",
        "roleFamily":  "event_operations",
        "filters":  "Event or standalone campaign; channel; sender; date; template",
        "measures":  "Selected/queued/accepted/sent/delivered/failed as supported; recipient-level drill only when authorised",
        "boundary":  "Independent business channels and permissions; no shared private messages.",
        "sourceNode":  "15:12344"
    },
    {
        "id":  "E37",
        "title":  "Recipient Engagement",
        "roleFamily":  "event_operations",
        "filters":  "Event/campaign; channel; template; audience group; dates",
        "measures":  "Read/click/reply/RSVP when provider reports; per-campaign denominators; selective follow-up eligible",
        "boundary":  "Unsupported metrics unavailable, not zero; no surveillance.",
        "sourceNode":  "15:12345"
    },
    {
        "id":  "E38",
        "title":  "Communication Failures \u0026 Channel Usage",
        "roleFamily":  "event_operations",
        "filters":  "Event/campaign; channel; sender; date; failure reason",
        "measures":  "Failed/pending/retry delivery, provider-supported error reasons, verified usage counts",
        "boundary":  "Controlled retry, no duplicate send; direct third-party billing and no EV8NT message resale.",
        "sourceNode":  "15:12346"
    },
    {
        "id":  "E39",
        "title":  "Vendor Requirements \u0026 Optional Quotation Documents",
        "roleFamily":  "event_operations",
        "filters":  "Event; requirement; vendor; category; status",
        "measures":  "Requirements, optional uploaded quotation documents, informational approve/negotiate/disapprove states, delivery readiness",
        "boundary":  "No transaction facilitation, binding quote negotiation, marketplace ordering or mandatory quotes.",
        "sourceNode":  "15:12347"
    },
    {
        "id":  "E40",
        "title":  "Internal Commercial Document Status",
        "roleFamily":  "event_operations",
        "filters":  "Event; vendor; requirement; document status/date",
        "measures":  "Uploaded quotation/work document reference, recorded informational status, amount if explicitly recorded/authorised",
        "boundary":  "No platform payment, purchase, commission, commercial ledger or compelled digital workflow.",
        "sourceNode":  "15:12348"
    },
    {
        "id":  "E41",
        "title":  "Vendor Delivery \u0026 Evidence",
        "roleFamily":  "event_operations",
        "filters":  "Event; vendor; requirement; due; delivery status",
        "measures":  "Assigned requirements, recorded delivery, evidence, accepted/issue, deadline",
        "boundary":  "External agreements independent; no seller payment or hidden transaction fee.",
        "sourceNode":  "15:12349"
    },
    {
        "id":  "E42",
        "title":  "Vendor Operational Reconciliation",
        "roleFamily":  "event_operations",
        "filters":  "Event; assigned vendor; delivery/exception status",
        "measures":  "Outstanding requirements, accepted delivery, issues, evidence and authorised closure reason",
        "boundary":  "No vendor invoice settlement/financial reconciliation performed by EV8NT.",
        "sourceNode":  "15:12350"
    },
    {
        "id":  "E43",
        "title":  "Inventory Stock Ledger",
        "roleFamily":  "event_operations",
        "filters":  "Workspace/event; stock item/category; unit; station; condition",
        "measures":  "Opening quantity, allocation/availability, confirmed movements, physical count, balance; units separated",
        "boundary":  "No valuation/accounting; workspace stock and event assignments distinct.",
        "sourceNode":  "15:12351"
    },
    {
        "id":  "E44",
        "title":  "Stock Movements \u0026 Issue",
        "roleFamily":  "event_operations",
        "filters":  "Event; item; station; movement type; date",
        "measures":  "Reserved/dispatched/received/issued/consumed quantity, movement IDs, evidence",
        "boundary":  "Never mix units or duplicate the same movement; permissions enforced.",
        "sourceNode":  "15:12352"
    },
    {
        "id":  "E45",
        "title":  "Inventory Return \u0026 Loss",
        "roleFamily":  "event_operations",
        "filters":  "Event; item; return condition; loss/discrepancy; date",
        "measures":  "Returned/reusable/damaged/missing/consumed quantities and exceptions",
        "boundary":  "Document actual confirmed movements, not inferred monetary loss.",
        "sourceNode":  "15:12353"
    },
    {
        "id":  "E46",
        "title":  "Inventory Reconciliation",
        "roleFamily":  "event_operations",
        "filters":  "Event; item; station; reconciliation status",
        "measures":  "Expected remaining vs actual verified count, difference, reason, owner, closure status",
        "boundary":  "Actual count evidence; revisions retained; no stock valuation.",
        "sourceNode":  "15:12354"
    },
    {
        "id":  "E47",
        "title":  "Speaker \u0026 Artist Engagement",
        "roleFamily":  "event_operations",
        "filters":  "Event; artist/speaker; session; readiness; date",
        "measures":  "Engagement assignment, coordinator, session/status, rider/technical/hospitality and linked tasks readiness",
        "boundary":  "No artist bookings/payment/royalty accounting via EV8NT.",
        "sourceNode":  "15:12355"
    },
    {
        "id":  "E48",
        "title":  "Programme \u0026 Deliverables",
        "roleFamily":  "event_operations",
        "filters":  "Event; speaker/artist; actual named session; deliverable status",
        "measures":  "Presentation/asset version, rehearsal, deliverables, technical requirements, pending actions",
        "boundary":  "No mandatory creative approval; access to authorised assets only.",
        "sourceNode":  "15:12356"
    },
    {
        "id":  "E49",
        "title":  "Meal Allocation \u0026 Service",
        "roleFamily":  "event_operations",
        "filters":  "Event; meal/session; station; guest group; entitlement",
        "measures":  "Meal allocation, eligible/served, optional meal scans, counts by station; no-show only if applicable",
        "boundary":  "No food safety guarantee or physical seat occupancy inference.",
        "sourceNode":  "4:13290"
    },
    {
        "id":  "E50",
        "title":  "F\u0026B Orders \u0026 Fulfilment",
        "roleFamily":  "event_operations",
        "filters":  "Event; menu/item; station; order status; date",
        "measures":  "Recorded orders, received/preparing/served/cancelled, fulfilment issues, quantities",
        "boundary":  "If ordering enabled; all chargeable settlement external, no POS.",
        "sourceNode":  "15:12357"
    },
    {
        "id":  "E51",
        "title":  "Dietary \u0026 Service Exceptions",
        "roleFamily":  "event_operations",
        "filters":  "Event; station; issue type; service status",
        "measures":  "Declared dietary preference counts, exceptional service requests and unresolved service issues",
        "boundary":  "Sensitive dietary/allergy data restricted; no medical or allergen safety certification.",
        "sourceNode":  "15:12358"
    },
    {
        "id":  "E52",
        "title":  "Permission \u0026 Licence Status",
        "roleFamily":  "event_operations",
        "filters":  "Event; type (standard/custom); location; owner; status",
        "measures":  "Required/not applicable, pending/applied/obtained/rejected/expired, copy availability, validity",
        "boundary":  "Obtained licence copies mandatory for recorded obtained status; not government issuance.",
        "sourceNode":  "15:12359"
    },
    {
        "id":  "E53",
        "title":  "Expiry \u0026 Compliance Exceptions",
        "roleFamily":  "event_operations",
        "filters":  "Event; licence type; validity dates; owner; exception",
        "measures":  "Upcoming expiries, renewal due, missing obtained copies, external requirement/impact and actions",
        "boundary":  "Operational warning only; does not certify compliance or permit event despite legal obligations.",
        "sourceNode":  "15:12360"
    },
    {
        "id":  "E54",
        "title":  "Incident Status \u0026 Severity",
        "roleFamily":  "event_operations",
        "filters":  "Event; location/space; incident type; severity/status; date",
        "measures":  "Reported incidents, assigned responder, open/resolved, restricted details and exception history",
        "boundary":  "Internal incident management; no live emergency dispatch/tracking.",
        "sourceNode":  "4:13999"
    },
    {
        "id":  "E55",
        "title":  "Response \u0026 Resolution Time",
        "roleFamily":  "event_operations",
        "filters":  "Event; incident class; date/time; status; responsible role",
        "measures":  "Reported-to-acknowledged/assigned/resolved times as recorded; unresolved ageing and missing timestamps",
        "boundary":  "No response time guarantee; no private victim details in default report.",
        "sourceNode":  "15:12361"
    },
    {
        "id":  "E56",
        "title":  "Survey Response \u0026 Satisfaction",
        "roleFamily":  "event_operations",
        "filters":  "Event/workspace; survey; audience; privacy mode; date",
        "measures":  "Invited/eligible, response count, response rate, per-question distribution/satisfaction when question supports it",
        "boundary":  "Anonymous reporting never exposes individual identities, including small cells as configured.",
        "sourceNode":  "5:9859"
    },
    {
        "id":  "E57",
        "title":  "Feedback Themes \u0026 Corrective Tasks",
        "roleFamily":  "event_operations",
        "filters":  "Event/workspace; survey; question/theme; corrective task; status",
        "measures":  "Aggregated themes, relevant feedback counts, corrective action status and completion",
        "boundary":  "Only permitted data; no fabricated AI themes; anonymous identifiers never exposed.",
        "sourceNode":  "15:12362"
    },
    {
        "id":  "E58",
        "title":  "Operational Closure Readiness",
        "roleFamily":  "event_operations",
        "filters":  "Event; module; owner; exception status",
        "measures":  "Required active-module checks, sync finalisation, open exceptions, documentation and responsible role",
        "boundary":  "Concluded is not closed; documented exceptions only where authorised; legal requirements remain.",
        "sourceNode":  "15:12363"
    },
    {
        "id":  "E59",
        "title":  "EV8NT Charge \u0026 Operational Reconciliation",
        "roleFamily":  "event_operations",
        "filters":  "Event; charge/reconciliation type; creator payer; status",
        "measures":  "Final unique guest charge, deposit/shortfall/refund verification, operational stock/vendor exceptions and invoice reference",
        "boundary":  "No B2B settlement, external channel payment, full event P\u0026L or accounting.",
        "sourceNode":  "15:12364"
    },
    {
        "id":  "E60",
        "title":  "Final Event Outcome \u0026 Exceptions",
        "roleFamily":  "event_operations",
        "filters":  "Event; final closure version; module; report date",
        "measures":  "Final attendance, task, itinerary, service, exception and settlement statuses; closure decision history",
        "boundary":  "Read-only versioned archive; guest QR expired; authorised redacted exports.",
        "sourceNode":  "15:12365"
    },
    {
        "id":  "W01",
        "title":  "Event Portfolio",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; Own/client; period; event state",
        "measures":  "Distinct shared event portfolio, scheduled dates, event readiness, task/guest summary",
        "boundary":  "Only authorised workspaces and event roles; count shared Event ID once.",
        "sourceNode":  "15:12281"
    },
    {
        "id":  "W02",
        "title":  "Client Portfolio",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; client; relationship; event period",
        "measures":  "Direct authorised client relationships, event associations, operational status and open items",
        "boundary":  "Independent client privacy; no unrestricted indirect network.",
        "sourceNode":  "15:12282"
    },
    {
        "id":  "W03",
        "title":  "Comparative Event Performance",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Authorised events; time window; comparable metric",
        "measures":  "Compare event readiness, task completion, eligible registration/check-in, exceptions",
        "boundary":  "Same metric basis/time window; no unsupported revenue or arbitrary performance ranking.",
        "sourceNode":  "15:12283"
    },
    {
        "id":  "W04",
        "title":  "Current Team Task Distribution",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; client/Own; event; team; assignee; phase; due date",
        "measures":  "Assigned/unassigned, completed, open, overdue, due dates and progress",
        "boundary":  "No employee capacity forecasting, workload scores or deferred resource optimisation.",
        "sourceNode":  "15:12284"
    },
    {
        "id":  "W05",
        "title":  "Team Performance",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; reporting hierarchy; event; team; task period",
        "measures":  "Assigned/completed tasks, on-time/overdue status, evidence/approval pending; accountable role",
        "boundary":  "Objective task facts only; not surveillance or employee rating.",
        "sourceNode":  "15:12285"
    },
    {
        "id":  "W06",
        "title":  "Event Operational Commitments \u0026 Reconciliation",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; event; document status; vendor; date",
        "measures":  "Optional uploaded document amounts as recorded, operational deliveries, outstanding reconciliations",
        "boundary":  "Not P\u0026L, booking, invoicing between parties, in-app payment or commission; recorded amounts informational.",
        "sourceNode":  "15:12286"
    },
    {
        "id":  "W07",
        "title":  "Supplier Performance",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; authorised vendor; event; period",
        "measures":  "Assigned requirements, due/delivered/accepted, open exceptions, evidence status",
        "boundary":  "No vendor rating leaderboard, no other party\u0027s private workspace.",
        "sourceNode":  "15:12287"
    },
    {
        "id":  "W08",
        "title":  "Access \u0026 Membership",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; membership; hierarchy; context role; status",
        "measures":  "Information-only records, active authorised members, delegated scope, rights changes, ending relationship tenure",
        "boundary":  "Permission and payment are independent; PA assignment and validity not free access.",
        "sourceNode":  "15:12288"
    },
    {
        "id":  "W09",
        "title":  "Primary \u0026 Association Entitlement Ledger",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; authorised payer; PS/PA type; effective/expiry date; association",
        "measures":  "Payer, beneficiary, separately paid PS/PA, validity, remaining term, paid-through, verified invoice and reassignment history",
        "boundary":  "No duplicated PS across associations; PA cannot substitute PS. Payer role restricts invoice visibility.",
        "sourceNode":  "15:12289"
    },
    {
        "id":  "W10",
        "title":  "Workspace Platform Charges \u0026 Channel Usage",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; period; PS/PA; guest charge; payer; channel",
        "measures":  "Platform invoices and verified payments; event guest charge/deposit reconciliation; authorised usage counters separately",
        "boundary":  "WhatsApp/email direct provider billing; external invoices not EV8NT revenue.",
        "sourceNode":  "15:12290"
    },
    {
        "id":  "W11",
        "title":  "Pending Approvals \u0026 Exceptions",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; Own/client; event; module; status; owner; due",
        "measures":  "Pending approval, revision, rejected/blocked, operational exception and responsible person",
        "boundary":  "Only authorised reviewer may act via linked source module.",
        "sourceNode":  "15:12291"
    },
    {
        "id":  "W12",
        "title":  "Workspace Audit \u0026 Compliance",
        "roleFamily":  "workspace_partner_client",
        "filters":  "Workspace; period; event; permission scope; audit type",
        "measures":  "Role/access changes, material revision history, moderation/support/compliance exceptions available to authorised role",
        "boundary":  "Audit not a licence certificate; no cross-workspace private records.",
        "sourceNode":  "15:12292"
    },
    {
        "id":  "V01",
        "title":  "Assigned Requirements \u0026 Deliveries",
        "roleFamily":  "vendor",
        "filters":  "Vendor\u0027s authorised assigned requirements; event; delivery status; due dates",
        "measures":  "Assigned/due/complete requirements and delivery status",
        "boundary":  "No visibility into client private operations or other vendors.",
        "sourceNode":  "15:12368"
    },
    {
        "id":  "V02",
        "title":  "Delivery Evidence \u0026 Acceptance",
        "roleFamily":  "vendor",
        "filters":  "Vendor own assignment; event; evidence/acceptance; period",
        "measures":  "Uploaded permitted evidence, accepted/rejected/issue status, revisions and assignee",
        "boundary":  "Operational evidence only; pending flagged media not disclosed.",
        "sourceNode":  "15:12369"
    },
    {
        "id":  "V03",
        "title":  "Vendor Assigned Inventory",
        "roleFamily":  "vendor",
        "filters":  "Vendor assigned event/item; movement; date; reconciliation",
        "measures":  "Assigned stock, received/use/returned/discrepancy under vendor scope",
        "boundary":  "No client-wide inventory access or stock valuation.",
        "sourceNode":  "15:12370"
    },
    {
        "id":  "V04",
        "title":  "Vendor Operational Completion \u0026 Reconciliation",
        "roleFamily":  "vendor",
        "filters":  "Vendor own assignment; event; completion/exception date",
        "measures":  "Delivered/accepted requirements, outstanding evidence, operational exceptions and optional uploaded doc status",
        "boundary":  "No payment, commission, vendor settlement or commercial ledger.",
        "sourceNode":  "15:12371"
    },
    {
        "id":  "U01",
        "title":  "My Task Completion",
        "roleFamily":  "individual_user",
        "filters":  "My authorised workspace/event; date; phase; category",
        "measures":  "Assigned tasks, complete/open/overdue, progress and actual dates",
        "boundary":  "Personal scope only; manager access separately authorised.",
        "sourceNode":  "15:12374"
    },
    {
        "id":  "U02",
        "title":  "My Tasks \u0026 Due Dates",
        "roleFamily":  "individual_user",
        "filters":  "My scope; date; event; category; priority",
        "measures":  "Due today/overdue/upcoming, task count/status; calendar/list drill",
        "boundary":  "Not capacity planning or productivity ranking.",
        "sourceNode":  "15:12375"
    },
    {
        "id":  "U03",
        "title":  "My Evidence \u0026 Updates",
        "roleFamily":  "individual_user",
        "filters":  "My assignments; event; update date; media/review state",
        "measures":  "Submitted text/progress, individual media descriptions/comments and moderation status, approval history",
        "boundary":  "Only authorised evidence, no quarantined media access beyond own permitted status.",
        "sourceNode":  "15:12376"
    },
    {
        "id":  "U04",
        "title":  "My Approval Queue",
        "roleFamily":  "individual_user",
        "filters":  "My authorised approval queue; workflow; event; status",
        "measures":  "Pending/approved/declined/revision, request date, responsibility; deep link",
        "boundary":  "Report does not approve; validate rights at actual action.",
        "sourceNode":  "15:12377"
    },
    {
        "id":  "U05",
        "title":  "My Event Assignments",
        "roleFamily":  "individual_user",
        "filters":  "My workspace association; event; date; assigned role",
        "measures":  "Authorised event assignments, actual activity/task links, relevant dates and changes",
        "boundary":  "Not unrestricted access to all events of connected businesses.",
        "sourceNode":  "15:12378"
    },
    {
        "id":  "U06",
        "title":  "My Incident \u0026 Follow-Up Actions",
        "roleFamily":  "individual_user",
        "filters":  "My incident/corrective task; date; event; status",
        "measures":  "Assigned response/follow-up, due, status and recorded progress",
        "boundary":  "Sensitive incident data limited by delegated scope; no dispatch guarantee.",
        "sourceNode":  "15:12379"
    },
    {
        "id":  "G01",
        "title":  "My Registration \u0026 Invitations",
        "roleFamily":  "personal_guest",
        "filters":  "My event credential; event; own registration/RSVP state",
        "measures":  "Own invitation/registration/RSVP status, updates and history",
        "boundary":  "Independent guest access; no paid subscription requirement; no other guests.",
        "sourceNode":  "15:12382"
    },
    {
        "id":  "G02",
        "title":  "My QR \u0026 Attendance",
        "roleFamily":  "personal_guest",
        "filters":  "My event credential; own event; attendance status",
        "measures":  "Own QR validity/status and confirmed entry/activity attendance when recorded",
        "boundary":  "No transferable QR; expiration persists; event-specific QR only.",
        "sourceNode":  "15:12383"
    },
    {
        "id":  "G03",
        "title":  "My Travel Summary",
        "roleFamily":  "personal_guest",
        "filters":  "My published event; my travel segment; date",
        "measures":  "Own document/visa progress, published ticket, travel segment and meeting details",
        "boundary":  "Host-published personal information; no other passenger documents or automated booking.",
        "sourceNode":  "15:12384"
    },
    {
        "id":  "G04",
        "title":  "My Accommodation \u0026 Transfers",
        "roleFamily":  "personal_guest",
        "filters":  "My event; own published stay/transfer; dates",
        "measures":  "Own voucher/stay dates, room info when authorised, pickup/drop/vehicle status and request status",
        "boundary":  "Room details host-controlled; no payment required through EV8NT for externally funded transfer.",
        "sourceNode":  "15:12385"
    },
    {
        "id":  "G05",
        "title":  "My Seating \u0026 Programme",
        "roleFamily":  "personal_guest",
        "filters":  "My event; published named activity; personal allocation eligibility",
        "measures":  "Own published itinerary; seat and location only after check-in and when host chooses disclosure",
        "boundary":  "No seat disclosure at registration, no attendance inference from assigned programme.",
        "sourceNode":  "15:12386"
    },
    {
        "id":  "G06",
        "title":  "My Entitlements \u0026 Feedback",
        "roleFamily":  "personal_guest",
        "filters":  "My event; entitlement/survey eligibility; status",
        "measures":  "Own gift/meal entitlement, redemption, eligible survey links/status and permitted historical summary",
        "boundary":  "Anonymous responses not identified in reporting; guest archive limited to authorised publication.",
        "sourceNode":  "15:12387"
    },
    {
        "id":  "MP01",
        "title":  "Profile Discovery Performance",
        "roleFamily":  "marketplace_publisher",
        "filters":  "My authorised business/profile/service; category; date",
        "measures":  "Impressions, views and objective aggregate engagement, source coverage when measured",
        "boundary":  "No native reviews, ratings or purchased ranking; no other business private metrics.",
        "sourceNode":  "5:14600"
    },
    {
        "id":  "MP02",
        "title":  "Interest \u0026 Shortlist Engagement",
        "roleFamily":  "marketplace_publisher",
        "filters":  "My business; category/service; date; interaction state",
        "measures":  "Aggregate saves, interests, request and accepted enquiry counts",
        "boundary":  "No free visitor responder identity or conversation disclosure; respect consent.",
        "sourceNode":  "15:12390"
    },
    {
        "id":  "MP03",
        "title":  "Opportunity \u0026 Requirement Matches",
        "roleFamily":  "marketplace_publisher",
        "filters":  "My business verified coverage/category; opportunity status; dates",
        "measures":  "Matched eligible requirements, expressed interest, acceptance/closed/pause/reopen and actionable authorised opportunity link",
        "boundary":  "No lead fees, quote negotiation or commission; counterpart details protected.",
        "sourceNode":  "15:12391"
    },
    {
        "id":  "MP04",
        "title":  "Catalogue \u0026 Portfolio Engagement",
        "roleFamily":  "marketplace_publisher",
        "filters":  "My profile; service; portfolio asset; period",
        "measures":  "Service page views, permitted portfolio impressions/engagement where measured",
        "boundary":  "No fabricated engagement metrics or inappropriate media publication.",
        "sourceNode":  "15:12392"
    },
    {
        "id":  "MP05",
        "title":  "Coverage \u0026 Availability",
        "roleFamily":  "marketplace_publisher",
        "filters":  "My service/category; service area; availability basis",
        "measures":  "Published coverage, availability status, category/tag demand and aggregate gap insights",
        "boundary":  "Category-specific minimum value and availability; no fixed price range or fabricated demand.",
        "sourceNode":  "15:12393"
    },
    {
        "id":  "MP06",
        "title":  "Publication \u0026 Subscription Entitlement",
        "roleFamily":  "marketplace_publisher",
        "filters":  "My independent establishment/profile; PS validity; validation/publication status",
        "measures":  "Eligible/active/review/restricted listings, paid-through and renewal dates",
        "boundary":  "Unified annual PS; independent establishment subscription, multiple services, no category blocks or duplicate fees.",
        "sourceNode":  "15:12394"
    }
];

export const REPORT_HUBS: readonly ReportHubSpec[] = [
    {
        "id":  "RH_PROVIDER",
        "name":  "Provider Reports",
        "sourceNode":  "15:12225"
    },
    {
        "id":  "RH_MARKET_ADMIN",
        "name":  "Marketplace Administration Reports",
        "sourceNode":  "15:12263"
    },
    {
        "id":  "RH_WORKSPACE",
        "name":  "Workspace Reports",
        "sourceNode":  "15:12277"
    },
    {
        "id":  "RH_CLIENT",
        "name":  "Client Reports",
        "sourceNode":  "15:12278"
    },
    {
        "id":  "RH_CLIENT_EVENT",
        "name":  "My Event Reports",
        "sourceNode":  "15:12294"
    },
    {
        "id":  "RH_EVENT",
        "name":  "Event Reports",
        "sourceNode":  "15:12295"
    },
    {
        "id":  "RH_GUEST_OPS",
        "name":  "Guest Operations Reports",
        "sourceNode":  "15:12314"
    },
    {
        "id":  "RH_VENDOR",
        "name":  "Assigned Work Reports",
        "sourceNode":  "15:12367"
    },
    {
        "id":  "RH_USER",
        "name":  "My Reports",
        "sourceNode":  "15:12373"
    },
    {
        "id":  "RH_GUEST",
        "name":  "My Event Summary",
        "sourceNode":  "15:12381"
    },
    {
        "id":  "RH_MARKET_PROVIDER",
        "name":  "My Marketplace Reports",
        "sourceNode":  "15:12389"
    },
    {
        "id":  "RG_01",
        "name":  "Platform Adoption Reports",
        "sourceNode":  "15:12226"
    },
    {
        "id":  "RG_02",
        "name":  "Platform Subscriptions Reports",
        "sourceNode":  "15:12227"
    },
    {
        "id":  "RG_03",
        "name":  "Platform Commercial Reports",
        "sourceNode":  "15:12228"
    },
    {
        "id":  "RG_04",
        "name":  "Platform Product Intelligence Reports",
        "sourceNode":  "15:12229"
    },
    {
        "id":  "RG_05",
        "name":  "Platform Governance Reports",
        "sourceNode":  "15:12230"
    },
    {
        "id":  "RG_06",
        "name":  "Platform Reliability Reports",
        "sourceNode":  "15:12231"
    },
    {
        "id":  "RG_08",
        "name":  "Workspace \u0026 Client Portfolio Reports",
        "sourceNode":  "15:12279"
    },
    {
        "id":  "RG_09",
        "name":  "Workspace Governance Reports",
        "sourceNode":  "15:12280"
    },
    {
        "id":  "RG_10",
        "name":  "Event Management Reports",
        "sourceNode":  "15:12296"
    },
    {
        "id":  "RG_11",
        "name":  "Task Management Reports",
        "sourceNode":  "15:12297"
    },
    {
        "id":  "RG_12",
        "name":  "Guest Acquisition \u0026 RSVP Reports",
        "sourceNode":  "15:12298"
    },
    {
        "id":  "RG_13",
        "name":  "Guest Check-In, Gifting \u0026 Charges Reports",
        "sourceNode":  "15:12299"
    },
    {
        "id":  "RG_14",
        "name":  "Venue \u0026 Seating Reports",
        "sourceNode":  "15:12300"
    },
    {
        "id":  "RG_15",
        "name":  "Named Activity \u0026 Itinerary Reports",
        "sourceNode":  "15:12301"
    },
    {
        "id":  "RG_16",
        "name":  "Travel, Visa \u0026 Document Reports",
        "sourceNode":  "15:12302"
    },
    {
        "id":  "RG_17",
        "name":  "Accommodation Reports",
        "sourceNode":  "15:12303"
    },
    {
        "id":  "RG_18",
        "name":  "Transportation Reports",
        "sourceNode":  "15:12304"
    },
    {
        "id":  "RG_19",
        "name":  "Communication Reports",
        "sourceNode":  "15:12305"
    },
    {
        "id":  "RG_20",
        "name":  "Vendor \u0026 Operational Documents Reports",
        "sourceNode":  "15:12306"
    },
    {
        "id":  "RG_21",
        "name":  "Production \u0026 Inventory Reports",
        "sourceNode":  "15:12307"
    },
    {
        "id":  "RG_22",
        "name":  "Speakers \u0026 Artists Reports",
        "sourceNode":  "15:12308"
    },
    {
        "id":  "RG_23",
        "name":  "Hospitality \u0026 F\u0026B Reports",
        "sourceNode":  "15:12309"
    },
    {
        "id":  "RG_24",
        "name":  "Licences \u0026 Permissions Reports",
        "sourceNode":  "15:12310"
    },
    {
        "id":  "RG_25",
        "name":  "Emergency \u0026 Incidents Reports",
        "sourceNode":  "15:12311"
    },
    {
        "id":  "RG_26",
        "name":  "Feedback \u0026 Surveys Reports",
        "sourceNode":  "15:12312"
    },
    {
        "id":  "RG_27",
        "name":  "Event Closure Reports",
        "sourceNode":  "15:12313"
    }
];

export const CANONICAL_REPORT_BY_ID: ReadonlyMap<string, CanonicalReportSpec> = new Map(
  CANONICAL_REPORTS.map((r) => [r.id, r]),
);

export function getReportsForRoleFamily(roleFamily: ReportRoleFamily): CanonicalReportSpec[] {
  return CANONICAL_REPORTS.filter((r) => r.roleFamily === roleFamily);
}