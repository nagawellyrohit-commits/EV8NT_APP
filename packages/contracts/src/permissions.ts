/**
 * EV8NT 5-Layer Server-Side Operational Permission Gate (NAV-06 / File 01 Section 04)
 * Pure deterministic evaluator shared across NestJS Guards and verification test suites.
 */

export type AccessClass = 'visitor' | 'paid_subscriber' | 'guest_participant' | 'provider_admin';
export type ContextualRoleType = 'partner' | 'client' | 'vendor' | 'team';
export type MembershipAccessState = 'info_only' | 'pending_classification' | 'active' | 'suspended' | 'revoked';

export type OperationalPermissionKey =
  | 'workspace:view'
  | 'workspace:edit_profile'
  | 'workspace:manage_associations'
  | 'workspace:manage_billing_payer'
  | 'workspace:manage_succession'
  | 'directory:view_team'
  | 'directory:manage_team'
  | 'directory:manage_hierarchy'
  | 'directory:manage_roles_permissions'
  | 'directory:view_clients'
  | 'directory:manage_clients'
  | 'directory:view_vendors'
  | 'directory:manage_vendors'
  | 'marketplace_listing:edit_profile'
  | 'marketplace_listing:manage_services'
  | 'marketplace_listing:publish_hide'
  | 'marketplace_listing:respond_opportunities'
  | 'events:view'
  | 'events:create_draft'
  | 'events:activate_edit'
  | 'events:change_schedule'
  | 'events:cancel_archive'
  | 'events:manage_closure'
  | 'tasks:view_assigned'
  | 'tasks:view_all_scoped'
  | 'tasks:create_assign'
  | 'tasks:update_progress_evidence'
  | 'tasks:comment_media'
  | 'tasks:approve_return'
  | 'guests:acquire_import'
  | 'guests:view_directory'
  | 'guests:edit_directory'
  | 'guests:manage_reg_forms'
  | 'guests:issue_revoke_qr'
  | 'scanning:scan_entry_exit'
  | 'scanning:manual_checkin'
  | 'scanning:scan_gift'
  | 'scanning:override_duplicate_gift'
  | 'scanning:manage_event_wallet'
  | 'venue:view_layout'
  | 'venue:edit_layout_geometry'
  | 'venue:allocate_seats'
  | 'venue:publish_layout'
  | 'venue:control_guest_seat_reveal'
  | 'venue:manage_creative_gallery_artwork'
  | 'itinerary:manage_activities'
  | 'itinerary:record_activity_attendance'
  | 'travel:manage_segments_pnr'
  | 'travel:verify_docs_visa'
  | 'travel:publish_guest_tickets'
  | 'accommodation:manage_blocks_allocation'
  | 'accommodation:release_room_numbers'
  | 'transport:manage_vehicles_drivers'
  | 'transport:driver_manifest_view'
  | 'bulk_ops:execute_bulk_imports'
  | 'procurement:manage_vendor_reqs'
  | 'procurement:upload_external_docs_status'
  | 'inventory:manage_stock'
  | 'artists:manage_engagements'
  | 'hospitality:configure_menu'
  | 'hospitality:fulfil_orders'
  | 'governance:manage_licences'
  | 'governance:manage_incidents'
  | 'governance:manage_surveys'
  | 'communication:inbuilt_chat'
  | 'communication:connect_whatsapp'
  | 'communication:connect_email'
  | 'communication:create_send_campaigns'
  | 'reports:view'
  | 'reports:export';

export interface PermissionGateContext {
  now: Date;
  // Layer 1 — Identity & Consent
  authenticated: boolean;
  userId?: string;
  userStatus?: 'active' | 'suspended' | 'deactivated';
  currentLegalConsentAccepted: boolean;
  // Layer 2 — Entitlement
  psActive: boolean;
  isExternalAssociationContext: boolean;
  paActive?: boolean;
  // SCAN-05 Restricted Live Scanning Continuity Exception
  isLiveScanningAction?: boolean;
  liveEventActive?: boolean;
  liveEventScheduledEndAt?: Date;
  scannerAuthorityRevoked?: boolean;
  // Layer 3 — Membership
  membershipState?: MembershipAccessState;
  // Layer 4 — Module & Action RBAC
  requiredPermission: OperationalPermissionKey;
  effectivePermissions: ReadonlySet<OperationalPermissionKey>;
  // Layer 5 — Resource Scope
  requestedWorkspaceId: string;
  authorizedWorkspaceIds: ReadonlySet<string>;
  requestedEventId?: string;
  authorizedEventIds?: ReadonlySet<string>;
}

export interface PermissionGateDecision {
  allowed: boolean;
  httpStatus: 200 | 401 | 403 | 404 | 451;
  code:
    | 'ALLOWED'
    | 'ALLOWED_SCAN05_LIVE_CONTINUITY'
    | 'UNAUTHENTICATED'
    | 'USER_INACTIVE'
    | 'CONSENT_REQUIRED'
    | 'ENTITLEMENT_EXPIRED'
    | 'PA_REQUIRED'
    | 'MEMBERSHIP_INACTIVE'
    | 'PERMISSION_DENIED'
    | 'SCOPE_DENIED';
  failedLayer?: 1 | 2 | 3 | 4 | 5;
}

/**
 * Evaluates all 5 mandatory server-side operational permission layers in strict order.
 * Never grants access on payment-only, designation-only, or info-only records.
 */
export function evaluateOperationalPermissionGate(ctx: PermissionGateContext): PermissionGateDecision {
  // Layer 1: Identity & Mandatory Personal Consent
  if (!ctx.authenticated || !ctx.userId) {
    return { allowed: false, httpStatus: 401, code: 'UNAUTHENTICATED', failedLayer: 1 };
  }
  if (ctx.userStatus && ctx.userStatus !== 'active') {
    return { allowed: false, httpStatus: 403, code: 'USER_INACTIVE', failedLayer: 1 };
  }
  if (!ctx.currentLegalConsentAccepted) {
    return { allowed: false, httpStatus: 451, code: 'CONSENT_REQUIRED', failedLayer: 1 };
  }

  // Layer 2: Entitlement (Active PS + Applicable PA, with strict SCAN-05 live continuity exception)
  let usedScan05Exception = false;
  const entitlementValid = ctx.psActive && (!ctx.isExternalAssociationContext || Boolean(ctx.paActive));
  if (!entitlementValid) {
    const isScanPermission =
      ctx.requiredPermission === 'scanning:scan_entry_exit' ||
      ctx.requiredPermission === 'scanning:manual_checkin' ||
      ctx.requiredPermission === 'scanning:scan_gift';

    const withinScheduledWindow =
      Boolean(ctx.liveEventScheduledEndAt) && ctx.now.getTime() <= (ctx.liveEventScheduledEndAt as Date).getTime();

    if (
      ctx.isLiveScanningAction &&
      isScanPermission &&
      ctx.liveEventActive &&
      withinScheduledWindow &&
      !ctx.scannerAuthorityRevoked
    ) {
      usedScan05Exception = true;
    } else if (!ctx.psActive) {
      return { allowed: false, httpStatus: 403, code: 'ENTITLEMENT_EXPIRED', failedLayer: 2 };
    } else {
      return { allowed: false, httpStatus: 403, code: 'PA_REQUIRED', failedLayer: 2 };
    }
  }

  // Layer 3: Active Workspace Membership (info_only / pending / suspended / revoked ALWAYS denied)
  if (ctx.membershipState !== 'active') {
    return { allowed: false, httpStatus: 403, code: 'MEMBERSHIP_INACTIVE', failedLayer: 3 };
  }

  // Layer 4: Granular Action Permission
  if (!ctx.effectivePermissions.has(ctx.requiredPermission)) {
    return { allowed: false, httpStatus: 403, code: 'PERMISSION_DENIED', failedLayer: 4 };
  }

  // Layer 5: Tenant & Resource Scope (zero unscoped fallback)
  if (!ctx.authorizedWorkspaceIds.has(ctx.requestedWorkspaceId)) {
    return { allowed: false, httpStatus: 404, code: 'SCOPE_DENIED', failedLayer: 5 };
  }
  if (ctx.requestedEventId && ctx.authorizedEventIds && !ctx.authorizedEventIds.has(ctx.requestedEventId)) {
    return { allowed: false, httpStatus: 404, code: 'SCOPE_DENIED', failedLayer: 5 };
  }

  return {
    allowed: true,
    httpStatus: 200,
    code: usedScan05Exception ? 'ALLOWED_SCAN05_LIVE_CONTINUITY' : 'ALLOWED',
  };
}

/**
 * Bounded Delegation Rule (BB02-Q003 / WS-04):
 * A grantor can NEVER grant permissions exceeding their own effective authority.
 */
export function validateBoundedDelegation(
  grantorPermissions: ReadonlySet<OperationalPermissionKey>,
  requestedGrants: ReadonlyArray<OperationalPermissionKey>,
): { valid: boolean; exceeded: OperationalPermissionKey[] } {
  const exceeded = requestedGrants.filter((perm) => !grantorPermissions.has(perm));
  return { valid: exceeded.length === 0, exceeded };
}
