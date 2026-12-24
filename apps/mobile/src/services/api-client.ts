/**
 * EV8NT Native Mobile Typed REST API Client (Expo React Native + TypeScript)
 * Supports dual dev connectivity WITHOUT rebuilding the APK:
 *  - Android Emulator: http://10.0.2.2:4000
 *  - Physical Android Phone (same Wi-Fi LAN): http://192.168.135.155:4000
 */
export const EMULATOR_API_URL = 'http://10.0.2.2:4000';
export const LAN_DEVICE_API_URL = 'http://192.168.135.155:4000';

let runtimeApiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? EMULATOR_API_URL;

export function getMobileApiBase(): string {
  return runtimeApiBaseUrl;
}

export function setMobileApiBase(url: string): void {
  runtimeApiBaseUrl = url.replace(/\/+$/, '');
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

export class Ev8ntMobileApiClient {
  constructor(private readonly baseUrl?: string) {}

  private get effectiveBase(): string {
    return this.baseUrl ?? getMobileApiBase();
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.effectiveBase}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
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

  searchMarketplace(params: { q?: string; category?: string; maxBudgetInr?: number }) {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.category) qs.set('category', params.category);
    if (params.maxBudgetInr) qs.set('maxBudgetInr', String(params.maxBudgetInr));
    return this.requestJson<MobileServiceItem[]>(`/v1/marketplace/search?${qs.toString()}`);
  }

  requestOtp(mobileE164: string, purpose: 'login' | 'register' = 'login') {
    return this.requestJson<{ challengeId: string; expiresAt: string; sandboxOtp?: string }>('/v1/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ mobileE164, purpose }),
    });
  }

  verifyOtp(payload: { challengeId: string; mobileE164: string; otpCode: string; fullName?: string }) {
    return this.requestJson<{
      user: { id: string; fullName: string; mobileE164: string };
      accessToken: string;
      personalOperationalQr: string;
    }>('/v1/auth/otp/verify', { method: 'POST', body: JSON.stringify(payload) });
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

  getDevPreviewContext() {
    return this.requestJson<{
      ownerUserId: string | null;
      workspaceId: string | null;
      workspaceName: string | null;
      events: Array<{
        id: string;
        name: string;
        eventType: string;
        city: string | null;
        tasks: Array<{ id: string; title: string; progressSteps: number; status: string }>;
      }>;
    }>('/v1/dev/preview-context');
  }

  createTask(payload: {
    workspaceId: string;
    eventId: string;
    phase: 'pre' | 'during' | 'post';
    category: string;
    title: string;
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

  approveTask(taskId: string, actorUserId: string) {
    return this.requestJson<{ id: string; status: string }>(`/v1/tasks/${taskId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ actorUserId, decision: 'approve' }),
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

  executeCanonicalReport(reportId: string, qs = '') {
    return this.requestJson<{
      reportId: string;
      title: string;
      truthState: string;
      metrics: Record<string, unknown>;
    }>(`/v1/reports/${encodeURIComponent(reportId)}/execute${qs ? `?${qs}` : ''}`);
  }

  createNamedActivity(
    eventId: string,
    payload: {
      actualName: string;
      category: string;
      startsAt: string;
      endsAt: string;
      ownerUserId: string;
      qrEnabled?: boolean;
    },
  ) {
    return this.requestJson(`/v1/mobility/events/${encodeURIComponent(eventId)}/activities`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createVendorRequirement(
    eventId: string,
    payload: {
      workspaceId: string;
      vendorName: string;
      category: string;
      title: string;
      informationalDocState?: 'none' | 'approve' | 'negotiate' | 'disapprove';
      dueAt: string;
    },
  ) {
    return this.requestJson(`/v1/ops/events/${encodeURIComponent(eventId)}/vendor-requirements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createInventoryItem(payload: {
    workspaceId: string;
    eventId?: string;
    name: string;
    category: string;
    unit: string;
    openingQty: number;
  }) {
    return this.requestJson('/v1/ops/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  createHospitalityOrder(
    eventId: string,
    payload: {
      mealSessionName: string;
      station: string;
      menuItem?: string;
      dietaryPreference?: string;
      orderStatus?: 'allocated' | 'received' | 'preparing' | 'served' | 'cancelled';
    },
  ) {
    return this.requestJson(`/v1/ops/events/${encodeURIComponent(eventId)}/hospitality`, {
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

  getEstablishmentBySlug(slug: string) {
    return this.requestJson<{
      id: string;
      displayName: string;
      city: string | null;
      serviceListings: Array<{ id: string; title: string; minCommercialValueInr: number; pricingBasis: string }>;
    }>(`/v1/establishments/${encodeURIComponent(slug)}`);
  }

  listDirectory(workspaceId: string) {
    return this.requestJson<Array<{ id: string; displayName: string; recordType: string; accessState: string }>>(
      `/v1/workspaces/${encodeURIComponent(workspaceId)}/directory`,
    );
  }

  addDirectoryRecord(
    workspaceId: string,
    payload: { recordType: 'team' | 'client' | 'vendor'; displayName: string; mobileE164: string },
  ) {
    return this.requestJson(`/v1/workspaces/${encodeURIComponent(workspaceId)}/directory`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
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

  getEventGovernance(eventId: string) {
    return this.requestJson<{
      licences: Array<{ id: string; licenceType: string; status: string }>;
      incidents: Array<{ id: string; summary: string; status: string }>;
      surveys: Array<{ id: string; title: string; isAnonymous: boolean }>;
      closure: { archiveVersion: number } | null;
    }>(`/v1/events/${encodeURIComponent(eventId)}/governance`);
  }

  upsertEventLicence(
    eventId: string,
    payload: { licenceType: string; status: 'pending' | 'obtained'; obtainedCopyMediaId?: string | null },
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

  listChatThreads(contextType: string, contextId: string) {
    return this.requestJson<Array<{ id: string; messages: Array<{ id: string; bodyText: string }> }>>(
      `/v1/chat/threads?contextType=${encodeURIComponent(contextType)}&contextId=${encodeURIComponent(contextId)}`,
    );
  }

  postChatMessage(payload: { contextType: 'event' | 'workspace' | 'task'; contextId: string; senderUserId: string; bodyText: string; workspaceId?: string }) {
    return this.requestJson(`/v1/chat/messages`, {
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
}
