/**
 * EV8NT Native Mobile Typed REST API Client (Expo React Native + TypeScript)
 * Supports dual dev connectivity WITHOUT rebuilding the APK:
 *  - Android Emulator: http://10.0.2.2:4000
 *  - Physical Android Phone (same Wi-Fi LAN): http://192.168.135.155:4000
 */
export const EMULATOR_API_URL = process.env.EXPO_PUBLIC_EMULATOR_API_URL ?? 'http://10.0.2.2:4000';
export const USB_REVERSE_API_URL = process.env.EXPO_PUBLIC_USB_API_URL ?? 'http://127.0.0.1:4000';
export const LAN_DEVICE_API_URL = process.env.EXPO_PUBLIC_DEV_LAN_API_URL ?? process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:4000';

// Default to USB adb reverse (works instantly on physical phone via USB), with fast fallback to Wi-Fi LAN
let runtimeApiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? USB_REVERSE_API_URL;
let runtimeAccessToken: string | null = null;
let runtimeUserId: string | null = null;

export function getMobileApiBase(): string {
  return runtimeApiBaseUrl;
}

export function setMobileApiBase(url: string): void {
  runtimeApiBaseUrl = url.replace(/\/+$/, '');
}

export function setMobileAuthSession(session: { accessToken: string | null; userId: string | null }): void {
  runtimeAccessToken = session.accessToken;
  runtimeUserId = session.userId;
}

export const MOBILE_API_BASE = runtimeApiBaseUrl;

export interface MobileServiceItem {
  serviceId: string;
  establishmentId: string;
  establishmentName: string;
  slug: string;
  city: string | null;
  category: string;
  title: string;
  pr01Display: string;
  minCommercialValueInr: number;
  pricingBasis: string;
}

export interface MobileCategoryItem {
  id: string;
  slug: string;
  name: string;
  iconName: string;
  pricingBasisLabel: string;
  sortOrder: number;
}

export interface MobileLegalDoc {
  id: string;
  docType: string;
  title: string;
  versionCode: string;
  synopsisMd: string;
  fullTextMd: string;
}

export interface MobileRequirement {
  id: string;
  title: string;
  distributionMode: string;
  locationCity: string;
  indicativeBudgetInr: number | null;
  status: string;
  createdAt?: string;
}

export interface MobileGuestItem {
  id: string;
  firstName: string;
  lastName: string;
  mobileE164: string;
  guestCategory?: string | null;
  rsvpStatus?: string;
  companionToken?: string;
  checkedIn?: boolean;
  seatDisclosed?: boolean;
  roomDisclosed?: boolean;
}

export interface MobileReportResult {
  reportId: string;
  title: string;
  truthState: string;
  metrics: Record<string, unknown>;
}

export class Ev8ntMobileApiClient {
  constructor(private readonly baseUrl?: string) {}

  private get effectiveBase(): string {
    return this.baseUrl ?? getMobileApiBase();
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const authHeaders: Record<string, string> = {};
    if (runtimeAccessToken) authHeaders.Authorization = `Bearer ${runtimeAccessToken}`;
    if (runtimeUserId) authHeaders['x-ev8nt-user-id'] = runtimeUserId;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    let res: Response;
    try {
      res = await fetch(`${this.effectiveBase}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
          ...(init?.headers ?? {}),
        },
      });
    } finally {
      clearTimeout(timeoutId);
    }
    const text = await res.text();
    const parsed = text ? JSON.parse(text) : {};
    if (!res.ok) {
      const err = new Error(parsed?.error?.message ?? parsed?.message ?? `HTTP_${res.status}`) as Error & {
        status?: number;
        code?: string;
      };
      err.status = res.status;
      err.code = parsed?.error?.code;
      throw err;
    }
    return parsed as T;
  }

  getReportExportUrl(reportId: string, format: 'csv' | 'excel' | 'pdf_html' | 'json', qs = ''): string {
    const extra = qs ? `&${qs}` : '';
    return `${this.effectiveBase}/v1/reports/${encodeURIComponent(reportId)}/export?format=${format}${extra}`;
  }

  /* ---------- Health & Preview Context ---------- */
  health() {
    return this.requestJson<{ status: string }>('/v1/health');
  }

  getDevPreviewContext() {
    return this.requestJson<{
      ownerUserId: string | null;
      workspaceId: string | null;
      establishmentId: string | null;
      workspaceName: string | null;
      channels: Array<{ id: string; channelType: string; provider: string; senderIdentifier: string }>;
      events: Array<{
        id: string;
        name: string;
        eventType: string;
        city: string | null;
        tasks: Array<{ id: string; title: string; progressSteps: number; status: string }>;
      }>;
    }>('/v1/dev/preview-context');
  }

  /* ---------- Auth & Identity ---------- */
  requestOtp(mobileE164: string, purpose: 'login' | 'register' | 'enquiry' | 'succession' | 'reassignment' = 'login') {
    return this.requestJson<{ challengeId: string; expiresAt: string; sandboxOtp?: string; devTestingMode?: boolean }>('/v1/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ mobileE164, purpose }),
    });
  }

  verifyOtp(payload: { challengeId: string; mobileE164: string; otpCode: string; fullName?: string }) {
    return this.requestJson<{
      user: { id: string; fullName: string; mobileE164: string };
      accessToken: string;
      refreshToken?: string;
      sessionId?: string;
      personalOperationalQr: string;
    }>('/v1/auth/otp/verify', { method: 'POST', body: JSON.stringify(payload) });
  }

  getMe() {
    return this.requestJson<{ id: string; fullName: string; mobileE164: string; personalOperationalQr?: string }>('/v1/auth/me');
  }

  logout(sessionId: string) {
    return this.requestJson('/v1/auth/logout', { method: 'POST', body: JSON.stringify({ sessionId }) });
  }

  /* ---------- Legal Consent & Billing ---------- */
  getActiveLegalDocuments() {
    return this.requestJson<
      Array<{
        documentId: string;
        docType: string;
        title: string;
        latestVersion: { id: string; versionCode: string; synopsisMd: string; fullTextMd: string } | null;
      }>
    >('/v1/legal/active');
  }

  getDevModeStatus() {
    return this.requestJson<{
      devTestingMode: boolean;
      universalOtpHint: string | null;
      simulatedPaymentsEnabled: boolean;
    }>('/v1/dev/mode');
  }

  simulateDevPayment(intentId: string, payerLegalName?: string) {
    return this.requestJson<{
      reconciled: boolean;
      simulatedDevPayment: boolean;
      invoice: { invoiceNumber: string; taxablePaise: number; gstPaise: number; totalPaise: number };
    }>('/v1/billing/dev/simulate-payment', {
      method: 'POST',
      body: JSON.stringify({ intentId, payerLegalName }),
    });
  }

  simulateDevWalletTopup(eventId: string, depositInr: number, actorUserId?: string) {
    return this.requestJson<{ simulatedDevPayment: boolean; eventId: string; addedInr: number; newBalanceInr: number }>(
      '/v1/billing/dev/simulate-wallet-topup',
      { method: 'POST', body: JSON.stringify({ eventId, depositInr, actorUserId }) },
    );
  }

  checkUserLegalStatus(userId: string) {
    return this.requestJson<{ compliant: boolean; missingDocuments?: MobileLegalDoc[] }>(
      `/v1/legal/check/${encodeURIComponent(userId)}`,
    );
  }

  acceptLegalConsents(userId: string, documentVersionIds: string[], consentRole?: string) {
    return this.requestJson('/v1/consents/accept', {
      method: 'POST',
      body: JSON.stringify({ userId, documentVersionIds, consentRole }),
    });
  }

  getTariffs() {
    return this.requestJson<{
      primarySubscription: { baseInr: number; gstInr: number; grossInr: number; taxConfigured: boolean };
      paidAssociationOneMonth: { baseInr: number; gstInr: number; grossInr: number; taxConfigured: boolean };
      guestCheckinRule: { freeThreshold: number; perAdditionalDistinctGuestInr: number; gstRate: number | null; sacCode: string | null };
    }>('/v1/billing/tariffs');
  }

  previewEventWallet(confirmedDistinctMainCheckins: number, depositBalanceInr: number) {
    return this.requestJson<{
      totalDistinctMainCheckins: number;
      freeAllowanceUsed: number;
      chargeableDistinctCount: number;
      baseChargeInr: number;
      gstInr: number | null;
      totalChargeInr: number;
      taxConfigured: boolean;
      depositBalanceInr: number;
      shortfallInr: number;
      surplusInr: number;
      isLowBalanceWarning: boolean;
    }>('/v1/billing/event-wallet/preview', {
      method: 'POST',
      body: JSON.stringify({ confirmedDistinctMainCheckins, depositBalanceInr }),
    });
  }

  createUpiIntent(payload: {
    idempotencyKey: string;
    chargeType: 'PS' | 'PA';
    beneficiaryUserId: string;
    payerUserId: string;
    months?: number;
  }) {
    return this.requestJson<{
      intent: { id: string; amountPaise: number; status: string };
      qr?: { upiUri: string; expiresAt: string };
    }>('/v1/billing/upi/intent', { method: 'POST', body: JSON.stringify(payload) });
  }

  /* ---------- Marketplace & Networking ---------- */
  getMarketplaceHome(city = 'Mumbai') {
    return this.requestJson<{ services: MobileServiceItem[]; city: string }>(
      `/v1/marketplace/home?city=${encodeURIComponent(city)}`,
    );
  }

  listCategories() {
    return this.requestJson<MobileCategoryItem[]>('/v1/marketplace/categories');
  }

  searchMarketplace(params: { q?: string; category?: string; city?: string; maxBudgetInr?: number }) {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.category) qs.set('category', params.category);
    if (params.city) qs.set('city', params.city);
    if (params.maxBudgetInr) qs.set('maxBudgetInr', String(params.maxBudgetInr));
    return this.requestJson<MobileServiceItem[]>(`/v1/marketplace/search?${qs.toString()}`);
  }

  listRequirements() {
    return this.requestJson<Array<MobileRequirement & { responseCount?: number; identityProtected?: boolean }>>('/v1/requirements');
  }

  respondNetworking(id: string, status: 'accepted' | 'rejected' | 'blocked', shareContactCard = false) {
    return this.requestJson(`/v1/networking/requests/${encodeURIComponent(id)}/respond`, {
      method: 'PATCH',
      body: JSON.stringify({ status, shareContactCard }),
    });
  }

  createServiceListing(
    establishmentId: string,
    payload: {
      primaryCategorySlug: string;
      title: string;
      description: string;
      minCommercialValueInr: number;
      pricingBasis: string;
      coverageLocations: string[];
    },
  ) {
    return this.requestJson(`/v1/establishments/${encodeURIComponent(establishmentId)}/services`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  refreshSession(refreshToken: string) {
    return this.requestJson<{ accessToken: string; refreshToken?: string }>('/v1/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  }

  reassignPrimarySubscription(psId: string, payerUserId: string, newBeneficiaryUserId: string) {
    return this.requestJson(`/v1/subscriptions/ps/${encodeURIComponent(psId)}/reassign`, {
      method: 'POST',
      body: JSON.stringify({ payerUserId, newBeneficiaryUserId }),
    });
  }

  updateReportingManager(workspaceId: string, membershipId: string, managerMembershipId: string | null) {
    return this.requestJson(`/v1/workspaces/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(membershipId)}/manager`, {
      method: 'PATCH',
      body: JSON.stringify({ managerMembershipId }),
    });
  }

  enforceDisassociation(workspaceId: string, beneficiaryUserId: string, paidAssociationId: string, actorUserId: string) {
    return this.requestJson(`/v1/workspaces/${encodeURIComponent(workspaceId)}/disassociate`, {
      method: 'POST',
      body: JSON.stringify({ beneficiaryUserId, paidAssociationId, actorUserId }),
    });
  }

  exportSeatingRows(layoutId: string) {
    return this.requestJson<Array<{ seatSetNumber: string; seatSetName: string; guestId: string; mobileNumber: string }>>(
      `/v1/venue-layouts/${encodeURIComponent(layoutId)}/seating-export`,
    );
  }

  bulkRegisterGuests(
    eventId: string,
    workspaceId: string,
    rows: Array<{ firstName: string; lastName: string; mobileE164: string; email?: string; guestCategory?: string }>,
  ) {
    return this.requestJson<{ createdOrUpdated: number }>(`/v1/mobility/events/${encodeURIComponent(eventId)}/bulk-guests`, {
      method: 'POST',
      body: JSON.stringify({ workspaceId, rows }),
    });
  }

  recordInventoryMovement(
    itemId: string,
    payload: {
      movementType: 'reserve' | 'dispatch' | 'receive' | 'issue' | 'consume' | 'return_reusable' | 'damaged' | 'missing';
      quantity: number;
      physicalCount?: number;
      notes?: string;
    },
  ) {
    return this.requestJson(`/v1/ops/inventory/${encodeURIComponent(itemId)}/movements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  submitSurveyResponse(surveyId: string, answers: Record<string, unknown>, respondentUserId?: string | null) {
    return this.requestJson(`/v1/surveys/${encodeURIComponent(surveyId)}/responses`, {
      method: 'POST',
      body: JSON.stringify({ respondentUserId: respondentUserId ?? null, answers }),
    });
  }

  dispatchCampaign(payload: {
    workspaceId: string;
    eventId?: string;
    channelId: string;
    templateId: string;
    name: string;
    audienceType: 'static' | 'dynamic';
    staticRecipients?: string[];
  }) {
    return this.requestJson<{ recipientCount: number; sandboxDispatchMode?: boolean }>('/v1/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  upsertTaxonomyCategory(payload: {
    actorUserId: string;
    slug: string;
    name: string;
    iconName: string;
    pricingBasisLabel: string;
    sortOrder?: number;
  }) {
    return this.requestJson('/v1/provider/taxonomy', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createRequirement(payload: {
    creatorUserId?: string;
    creatorMobileE164: string;
    title: string;
    distributionMode: 'targeted' | 'open';
    locationCity: string;
    indicativeBudgetInr?: number;
    services: Array<{ categorySlug: string; notes?: string }>;
  }) {
    return this.requestJson<MobileRequirement>('/v1/requirements', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateRequirementStatus(id: string, status: 'open' | 'paused' | 'completed') {
    return this.requestJson(`/v1/requirements/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  submitOpportunityResponse(
    requirementId: string,
    payload: { responderUserId: string; responderEstablishmentId: string; responseType: 'quick' | 'structured'; message?: string },
  ) {
    return this.requestJson(`/v1/requirements/${encodeURIComponent(requirementId)}/responses`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  listSaved(userId: string) {
    return this.requestJson<Array<{ id: string; targetType: string; targetId: string }>>(
      `/v1/saved?userId=${encodeURIComponent(userId)}`,
    );
  }

  saveItem(userId: string, targetType: 'establishment' | 'service_listing', targetId: string) {
    return this.requestJson('/v1/saved', {
      method: 'POST',
      body: JSON.stringify({ userId, targetType, targetId }),
    });
  }

  removeSaved(userId: string, targetType: string, targetId: string) {
    return this.requestJson(
      `/v1/saved/${encodeURIComponent(userId)}/${encodeURIComponent(targetType)}/${encodeURIComponent(targetId)}`,
      { method: 'DELETE' },
    );
  }

  listNetworking(establishmentId?: string) {
    const qs = establishmentId ? `?establishmentId=${encodeURIComponent(establishmentId)}` : '';
    return this.requestJson<Array<{ id: string; status: string; requesterEstablishmentId: string; recipientEstablishmentId: string }>>(
      `/v1/networking/requests${qs}`,
    );
  }

  createNetworking(payload: { requesterUserId: string; requesterEstablishmentId: string; recipientEstablishmentId: string }) {
    return this.requestJson('/v1/networking/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getEstablishmentBySlug(slug: string) {
    return this.requestJson<{
      id: string;
      displayName: string;
      city: string | null;
      state?: string | null;
      classification?: string;
      serviceListings: Array<{
        id: string;
        title: string;
        description?: string;
        minCommercialValueInr: number;
        pricingBasis: string;
        coverageLocations?: string[];
      }>;
    }>(`/v1/establishments/${encodeURIComponent(slug)}`);
  }

  registerEstablishment(payload: {
    classification: 'individual' | 'performing_group' | 'organization';
    legalName: string;
    displayName: string;
    city: string;
    state?: string;
    primaryAdminUserId: string;
  }) {
    return this.requestJson('/v1/establishments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /* ---------- Workspaces, Directory & Hierarchy ---------- */
  listWorkspaces(userId?: string) {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return this.requestJson<Array<{ id: string; name: string; ownerUserId: string }>>(`/v1/workspaces${qs}`);
  }

  createWorkspace(payload: { ownerUserId: string; name: string; establishmentId?: string }) {
    return this.requestJson<{ id: string; name: string }>('/v1/workspaces', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  listDirectory(workspaceId: string, recordType?: 'team' | 'client' | 'vendor') {
    const qs = recordType ? `?recordType=${recordType}` : '';
    return this.requestJson<Array<{ id: string; displayName: string; recordType: string; mobileE164?: string; designation?: string | null; accessState: string }>>(
      `/v1/workspaces/${encodeURIComponent(workspaceId)}/directory${qs}`,
    );
  }

  addDirectoryRecord(
    workspaceId: string,
    payload: { recordType: 'team' | 'client' | 'vendor'; displayName: string; mobileE164: string; designation?: string },
  ) {
    return this.requestJson(`/v1/workspaces/${encodeURIComponent(workspaceId)}/directory`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  listMembers(workspaceId: string) {
    return this.requestJson<Array<{ id: string; userId: string; contextualRoleType: string; reportingManagerMembershipId?: string | null }>>(
      `/v1/workspaces/${encodeURIComponent(workspaceId)}/members`,
    );
  }

  onboardViaPersonalQr(
    workspaceId: string,
    payload: {
      actorUserId: string;
      personalQrUri: string;
      contextualRoleType: 'partner' | 'client' | 'vendor' | 'team';
      permissions: string[];
    },
  ) {
    return this.requestJson(`/v1/workspaces/${encodeURIComponent(workspaceId)}/members/onboard-qr`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /* ---------- Events, Tasks, Venue & Governance ---------- */
  createEvent(payload: {
    creatorWorkspaceId: string;
    name: string;
    eventType: string;
    startsAt: string;
    endsAt: string;
    city?: string;
    venueName?: string;
    approxPax?: number;
    depositBalancePaise?: number;
  }) {
    return this.requestJson<{ id: string; name: string }>('/v1/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createTask(payload: {
    workspaceId: string;
    eventId: string;
    phase: 'pre' | 'during' | 'post';
    category: string;
    title: string;
    description?: string;
    assignerUserId: string;
    primaryAssigneeUserId: string;
    dueAt: string;
  }) {
    return this.requestJson<{ id: string; title: string; status: string }>('/v1/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateTaskProgress(
    taskId: string,
    payload: {
      actorUserId: string;
      progressSteps: number;
      mediaEvidence?: { mediaAssetId: string; description?: string; realCapturedAt: string };
    },
  ) {
    return this.requestJson<{ id: string; status: string; progressSteps: number }>(`/v1/tasks/${taskId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  decideTask(taskId: string, actorUserId: string, decision: 'approve' | 'return', returnReason?: string) {
    return this.requestJson<{ id: string; status: string }>(`/v1/tasks/${taskId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ actorUserId, decision, returnReason }),
    });
  }

  approveTask(taskId: string, actorUserId: string) {
    return this.decideTask(taskId, actorUserId, 'approve');
  }

  saveVenueLayout(eventId: string, spaceName: string, layout: unknown) {
    return this.requestJson<{ id: string; version: number }>(
      `/v1/events/${encodeURIComponent(eventId)}/venue-layouts`,
      { method: 'POST', body: JSON.stringify({ spaceName, layout, setAsOperationalSelected: true }) },
    );
  }

  /* ---------- Guests, Scanning & Companion ---------- */
  listEventGuests(eventId: string) {
    return this.requestJson<MobileGuestItem[]>(`/v1/events/${encodeURIComponent(eventId)}/guests`);
  }

  registerGuest(
    eventId: string,
    payload: { workspaceId: string; firstName: string; lastName: string; mobileE164: string; email?: string; guestCategory?: string },
  ) {
    return this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/guests`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  syncOfflineScans(
    eventId: string,
    scans: Array<{
      clientTxId: string;
      eventRegistrationId: string;
      scannerUserId: string;
      gateLabel: string;
      scanMode: 'entry' | 'exit' | 'reentry' | 'activity';
      activityId?: string;
      scannedAt: string;
    }>,
  ) {
    return this.requestJson<{ inserted: number; duplicatesIgnored: number; distinctCount: number }>(
      `/v1/events/${encodeURIComponent(eventId)}/scans/sync`,
      { method: 'POST', body: JSON.stringify({ scans }) },
    );
  }

  redeemGift(
    eventId: string,
    payload: {
      clientTxId: string;
      eventRegistrationId: string;
      stationId: string;
      giftItemName: string;
      scannerUserId: string;
      stationStockAvailable: number;
      adminOverrideAuthorized?: boolean;
      overrideReason?: string;
    },
  ) {
    return this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/gifts/redeem`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getGuestCompanion(token: string) {
    return this.requestJson<{
      guestName: string;
      eventName: string;
      rsvpStatus: string;
      checkedIn: boolean;
      seat: { seatSetNumber: string; seatSetName: string } | null;
      roomNumber: string | null;
    }>(`/v1/companion/${encodeURIComponent(token)}`);
  }

  recordGuestRsvp(token: string, rsvpStatus: 'accepted' | 'declined' | 'tentative') {
    return this.requestJson(`/v1/companion/${encodeURIComponent(token)}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ rsvpStatus }),
    });
  }

  toggleSeatDisclosure(eventId: string, regId: string, reveal: boolean) {
    return this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/registrations/${encodeURIComponent(regId)}/seat-disclosure`, {
      method: 'PATCH',
      body: JSON.stringify({ reveal }),
    });
  }

  toggleRoomDisclosure(eventId: string, regId: string, reveal: boolean) {
    return this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/registrations/${encodeURIComponent(regId)}/room-disclosure`, {
      method: 'PATCH',
      body: JSON.stringify({ reveal }),
    });
  }

  /* ---------- Mobility, Stay & Transfers ---------- */
  getEventMobility(eventId: string) {
    return this.requestJson<{
      activities: Array<{ id: string; actualName: string; category: string; startsAt: string; endsAt: string; qrEnabled?: boolean }>;
      travelSegments: Array<{ id: string; name: string; mode: string; origin: string; destination: string; plannedCapacity: number }>;
      accommodationBlocks: Array<{ id: string; propertyName: string; roomCategory: string; reservedRooms: number }>;
      transfers: Array<{ id: string; legName: string; pickupLocation: string; dropLocation: string; seatCapacity: number; driverName?: string | null }>;
    }>(`/v1/mobility/events/${encodeURIComponent(eventId)}`);
  }

  createNamedActivity(
    eventId: string,
    payload: { actualName: string; category: string; startsAt: string; endsAt: string; ownerUserId: string; qrEnabled?: boolean },
  ) {
    return this.requestJson(`/v1/mobility/events/${encodeURIComponent(eventId)}/activities`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createTravelSegment(
    eventId: string,
    payload: { name: string; mode: 'flight' | 'train' | 'road' | 'charter'; origin: string; destination: string; departureAt: string; arrivalAt: string; plannedCapacity: number },
  ) {
    return this.requestJson(`/v1/mobility/events/${encodeURIComponent(eventId)}/travel-segments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createAccommodationBlock(
    eventId: string,
    payload: { propertyName: string; roomCategory: string; checkInDate: string; checkOutDate: string; reservedRooms: number },
  ) {
    return this.requestJson(`/v1/mobility/events/${encodeURIComponent(eventId)}/accommodation-blocks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createTransferLeg(
    eventId: string,
    payload: { legName: string; pickupLocation: string; dropLocation: string; scheduledAt: string; vehicleLabel?: string; driverName?: string; driverMobile?: string; seatCapacity: number; luggageCapacity: number },
  ) {
    return this.requestJson(`/v1/mobility/events/${encodeURIComponent(eventId)}/transfers`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /* ---------- Extended Operations ---------- */
  getEventExtendedOps(eventId: string) {
    return this.requestJson<{
      vendorRequirements: Array<{ id: string; vendorName: string; category: string; title: string; deliveryStatus?: string; informationalDocState?: string }>;
      inventoryItems: Array<{ id: string; name: string; category: string; unit: string; openingQty: number; station?: string | null }>;
      artists: Array<{ id: string; artistName: string; riderReady?: boolean; techReady?: boolean; hospitalityReady?: boolean; rehearsalDone?: boolean }>;
      hospitalityOrders: Array<{ id: string; mealSessionName: string; station: string; menuItem?: string | null; dietaryPreference?: string | null; orderStatus?: string }>;
    }>(`/v1/ops/events/${encodeURIComponent(eventId)}`);
  }

  createVendorRequirement(
    eventId: string,
    payload: { workspaceId: string; vendorName: string; category: string; title: string; informationalDocState?: 'none' | 'approve' | 'negotiate' | 'disapprove'; recordedAmountInr?: number; dueAt: string },
  ) {
    return this.requestJson(`/v1/ops/events/${encodeURIComponent(eventId)}/vendor-requirements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateVendorDelivery(requirementId: string, deliveryStatus: 'assigned' | 'delivered' | 'accepted' | 'issue') {
    return this.requestJson(`/v1/ops/vendor-requirements/${encodeURIComponent(requirementId)}/delivery`, {
      method: 'PATCH',
      body: JSON.stringify({ deliveryStatus }),
    });
  }

  createInventoryItem(payload: { workspaceId: string; eventId?: string; name: string; category: string; unit: string; station?: string; openingQty: number }) {
    return this.requestJson('/v1/ops/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createArtist(
    eventId: string,
    payload: { artistName: string; coordinatorUserId: string; riderReady?: boolean; techReady?: boolean; hospitalityReady?: boolean; rehearsalDone?: boolean },
  ) {
    return this.requestJson(`/v1/ops/events/${encodeURIComponent(eventId)}/artists`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createHospitalityOrder(
    eventId: string,
    payload: { mealSessionName: string; station: string; menuItem?: string; dietaryPreference?: string; orderStatus?: 'allocated' | 'received' | 'preparing' | 'served' | 'cancelled' },
  ) {
    return this.requestJson(`/v1/ops/events/${encodeURIComponent(eventId)}/hospitality`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /* ---------- Governance & Closure ---------- */
  getEventGovernance(eventId: string) {
    return this.requestJson<{
      licences: Array<{ id: string; licenceType: string; status: string }>;
      incidents: Array<{ id: string; summary: string; severity?: string; locationDetails?: string; status: string }>;
      surveys: Array<{ id: string; title: string; isAnonymous: boolean; status?: string }>;
      closure: { archiveVersion: number } | null;
    }>(`/v1/events/${encodeURIComponent(eventId)}/governance`);
  }

  upsertEventLicence(
    eventId: string,
    payload: { licenceType: string; status: 'pending' | 'applied' | 'query' | 'rejected' | 'obtained' | 'expired'; obtainedCopyMediaId?: string | null },
  ) {
    return this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/licences`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createIncident(eventId: string, payload: { severity: 'low' | 'medium' | 'high' | 'critical'; locationDetails: string; summary: string }) {
    return this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/incidents`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  resolveIncident(incidentId: string, responderUserId: string) {
    return this.requestJson(`/v1/incidents/${encodeURIComponent(incidentId)}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ responderUserId, status: 'resolved' }),
    });
  }

  createSurvey(eventId: string, payload: { workspaceId: string; title: string; isAnonymous: boolean; status?: 'draft' | 'published' | 'closed' }) {
    return this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/surveys`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  closeEvent(eventId: string, closedByUserId: string, exceptions?: string[]) {
    return this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/close`, {
      method: 'POST',
      body: JSON.stringify({ closedByUserId, exceptions }),
    });
  }

  /* ---------- Campaigns, Chat & Ask EV8NT ---------- */
  listChatThreads(contextType: string, contextId: string) {
    return this.requestJson<Array<{ id: string; contextType?: string; contextId?: string; messages: Array<{ id: string; bodyText: string; createdAt?: string }> }>>(
      `/v1/chat/threads?contextType=${encodeURIComponent(contextType)}&contextId=${encodeURIComponent(contextId)}`,
    );
  }

  postChatMessage(payload: { contextType: 'marketplace_req' | 'relationship' | 'workspace' | 'event' | 'task'; contextId: string; senderUserId: string; bodyText: string; workspaceId?: string }) {
    return this.requestJson('/v1/chat/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  listWorkspaceCampaigns(workspaceId: string) {
    return this.requestJson<{
      templates: Array<{ id: string; name: string; channelType: string; metaApprovalStatus: string }>;
      campaigns: Array<{ id: string; name: string; status: string }>;
    }>(`/v1/campaigns/workspace/${encodeURIComponent(workspaceId)}`);
  }

  createTemplate(payload: { workspaceId: string; channelType: 'whatsapp' | 'email'; name: string; subject?: string; bodyContent: string; metaApprovalStatus?: 'not_applicable' | 'pending' | 'approved' | 'rejected' }) {
    return this.requestJson('/v1/campaigns/templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  connectChannel(payload: { ownerEstablishmentId: string; actorUserId: string; channelType: 'whatsapp' | 'email'; provider: 'meta_embedded' | 'google_oauth' | 'microsoft_oauth' | 'ses_domain'; senderIdentifier: string; encryptedCredentials: string }) {
    return this.requestJson('/v1/channels/connect', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  moderateMedia(payload: {
    ownerWorkspaceId?: string;
    s3Bucket: string;
    s3Key: string;
    mimeType: string;
    visibility: 'public' | 'private';
    malwareClean: boolean;
    moderationSafe: boolean;
  }) {
    return this.requestJson<{ id: string; moderationStatus: string }>('/v1/media/moderate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  askEv8nt(payload: { callerUserId: string; workspaceId?: string; eventId?: string; question: string }) {
    return this.requestJson<{ answer?: string; summary?: string; [k: string]: unknown }>('/v1/ask-ev8nt/query', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /* ---------- Reports (All 136 Canonical Reports) ---------- */
  getReportCatalogue(roleFamily?: string) {
    const qs = roleFamily ? `?roleFamily=${encodeURIComponent(roleFamily)}` : '';
    return this.requestJson<{ totalCanonicalReports: number; totalHubs: number; filteredCount: number; reports: Array<{ id: string; title: string; roleFamily: string }> }>(
      `/v1/reports/catalogue${qs}`,
    );
  }

  executeCanonicalReport(reportId: string, qs = '') {
    return this.requestJson<MobileReportResult>(
      `/v1/reports/${encodeURIComponent(reportId)}/execute${qs ? `?${qs}` : ''}`,
    );
  }

  /* ---------- Provider Administration (Selective Mobile Console) ---------- */
  getProviderOverview() {
    return this.requestJson<{
      masterAdmin?: { id: string; userId: string; fullName: string };
      supportTickets?: Array<{ id: string; category: string; summary: string; status: string }>;
      verifications?: Array<{ id: string; establishmentId?: string; status: string }>;
      commercialConfigs?: Array<{ id?: string; configKey: string; numericValue?: number | string | null; textValue?: string | null }>;
      moderationQueue?: Array<{ id: string; s3Key?: string; moderationStatus?: string }>;
      taxonomy?: Array<{ id: string; slug: string; name: string }>;
      exceptionalGrants?: Array<{ id: string; reason?: string }>;
      auditLogs?: Array<{ id: string; action: string; domain: string }>;
    }>('/v1/provider/overview');
  }

  resolveSupportTicket(ticketId: string, actorUserId: string, status: 'assigned' | 'resolved' | 'closed') {
    return this.requestJson(`/v1/provider/support-tickets/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ actorUserId, status }),
    });
  }

  resolveVerificationCase(caseId: string, actorUserId: string, decision: 'verified' | 'correction_requested' | 'rejected', notes: string) {
    return this.requestJson(`/v1/provider/verifications/${encodeURIComponent(caseId)}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ actorUserId, decision, notes }),
    });
  }

  decideMediaModeration(assetId: string, actorUserId: string, decision: 'cleared' | 'quarantined' | 'rejected') {
    return this.requestJson(`/v1/provider/media/${encodeURIComponent(assetId)}/decision`, {
      method: 'PATCH',
      body: JSON.stringify({ actorUserId, decision }),
    });
  }

  upsertCommercialConfig(payload: { actorUserId: string; configKey: string; numericValue?: number; textValue?: string }) {
    return this.requestJson('/v1/provider/commercial-config', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  grantExceptionalAccess(payload: { actorUserId: string; supportTicketId: string; reason: string; targetWorkspaceId: string; durationMinutes: number }) {
    return this.requestJson('/v1/provider/exceptional-access', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}
