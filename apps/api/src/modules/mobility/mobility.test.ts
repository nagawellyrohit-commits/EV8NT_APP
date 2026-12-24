import { describe, expect, it } from 'vitest';
import { MobilityOperationsService } from './mobility.service.js';

describe('Stage 05 Wave 3 — Named Activity Itinerary, Passport 6m Alert, Room Disclosure & Selective Bulk Ops', () => {
  it('rejects generic AM/PM buckets, tracks independent activity rejoining, and never infers absence when QR disabled', () => {
    const svc = new MobilityOperationsService();
    expect(() =>
      svc.createNamedActivity({
        eventId: 'ev-1',
        actualName: 'AM',
        category: 'General',
        startsAtIso: '2027-02-18T09:00:00+05:30',
        endsAtIso: '2027-02-18T11:00:00+05:30',
        timezone: 'Asia/Kolkata',
        ownerUserId: 'u-1',
        qrEnabled: false,
      }),
    ).toThrow();

    const highTea = svc.createNamedActivity({
      eventId: 'ev-1',
      actualName: 'Welcome High Tea — Lawn East',
      category: 'Hospitality',
      startsAtIso: '2027-02-18T16:00:00+05:30',
      endsAtIso: '2027-02-18T17:30:00+05:30',
      timezone: 'Asia/Kolkata',
      ownerUserId: 'u-1',
      qrEnabled: false,
    });
    expect(svc.getActivityStatusForGuest(highTea.activityId, 'gst-1')).toBe('not_recorded');

    const gala = svc.createNamedActivity({
      eventId: 'ev-1',
      actualName: 'Awards Night — Grand Ballroom',
      category: 'Plenary',
      startsAtIso: '2027-02-18T19:30:00+05:30',
      endsAtIso: '2027-02-18T22:00:00+05:30',
      timezone: 'Asia/Kolkata',
      ownerUserId: 'u-1',
      qrEnabled: true,
    });
    const res = svc.recordActivityAttendance(gala.activityId, 'gst-1', 'rejoined');
    expect(res.extraCheckinChargeInr).toBe(0);
    expect(svc.getActivityStatusForGuest(gala.activityId, 'gst-1')).toBe('rejoined');
  });

  it('enforces host-controlled room number disclosure and selective partial-row bulk merge (MOB-05 / MOB-09)', () => {
    const svc = new MobilityOperationsService();
    const room = { hotelName: 'Grand Meridian', roomCategory: 'Deluxe Suite', roomNumber: '1204' };
    expect(svc.getGuestRoomView('gst-1', room).roomNumber).toBeNull();
    svc.releaseRoomNumber('gst-1');
    expect(svc.getGuestRoomView('gst-1', room).roomNumber).toBe('1204');

    svc.seedGuestProfile('gst-1', { passportDoc: 's3://pass-1.pdf', visaStage: 'applied', pnr: 'AI-601' });
    const bulk = svc.commitSelectiveBulkUpdates([
      { guestId: 'gst-1', fields: { visaStage: 'approved', pnr: undefined } },
      { guestId: 'gst-unmatched', fields: { visaStage: 'approved' } },
    ]);
    expect(bulk.updatedCount).toBe(1);
    expect(bulk.unmatchedGuestIds).toEqual(['gst-unmatched']);
    // Untouched passportDoc & pnr preserved
    expect(svc.getGuestProfile('gst-1')).toEqual({
      passportDoc: 's3://pass-1.pdf',
      visaStage: 'approved',
      pnr: 'AI-601',
    });
  });
});
