/**
 * EV8NT Typed REST API Client for Web Marketplace, Microsites & Zero-Install Guest Companion
 */
export const EV8NT_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface MarketplaceServiceResult {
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
  googleBusinessUrl: string | null;
  nativeRating: null;
}

export interface GuestCompanionPayload {
  guestName: string;
  eventName: string;
  rsvpStatus: string;
  checkedIn: boolean;
  seat: { seatSetNumber: string; seatSetName: string } | null;
  roomNumber: string | null;
  activities: Array<{
    activityId: string;
    actualName: string;
    startsAt: string;
    endsAt: string;
  }>;
}

export async function fetchMarketplaceSearch(params: {
  q?: string;
  category?: string;
  city?: string;
  maxBudgetInr?: number;
}): Promise<MarketplaceServiceResult[]> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.category) qs.set('category', params.category);
  if (params.city) qs.set('city', params.city);
  if (params.maxBudgetInr) qs.set('maxBudgetInr', String(params.maxBudgetInr));

  const res = await fetch(`${EV8NT_API_BASE}/v1/marketplace/search?${qs.toString()}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`API_HTTP_${res.status}`);
  return (await res.json()) as MarketplaceServiceResult[];
}

export async function fetchGuestCompanion(token: string): Promise<GuestCompanionPayload> {
  const res = await fetch(`${EV8NT_API_BASE}/v1/companion/${encodeURIComponent(token)}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`COMPANION_HTTP_${res.status}`);
  return (await res.json()) as GuestCompanionPayload;
}
