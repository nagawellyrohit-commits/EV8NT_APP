import { describe, expect, it } from 'vitest';
import {
  PROVISIONAL_VENUE_CONFIG,
  VenueUnitConverter,
  allocateSeat,
  generateZoneSeating,
  projectLayoutToBasic3DTopView,
  swapSeats,
  validateFourColumnSeatImport,
  type VenueLayoutDocument,
} from './index.js';

describe('@ev8nt/venue-engine — Ported Legacy Parity & Basic 3D Regression Suite', () => {
  it('preserves exact unit conversions from legacy VenueUnitConverter', () => {
    expect(VenueUnitConverter.toFeet(12, 'inches')).toBeCloseTo(1, 5);
    expect(VenueUnitConverter.fromFeet(10, 'metres')).toBeCloseTo(3.048, 5);
    expect(VenueUnitConverter.convert(304.8, 'millimetres', 'feet')).toBeCloseTo(1, 5);
  });

  it('generates cabaret round tables respecting stage front clearance (15 ft) and preserves Seat IDs on regenerate', () => {
    const layout: VenueLayoutDocument = {
      layoutId: 'lay-1',
      eventId: 'ev-1',
      spaceName: 'Grand Ballroom',
      version: 1,
      unit: 'feet',
      widthFt: 80,
      lengthFt: 100,
      ceilingHeightFt: 24,
      orientation: 'portrait',
      rotationDeg: 0,
      infrastructure: [
        {
          id: 'stg-1',
          type: 'stage',
          label: 'Main Stage',
          xFt: 26,
          yFt: 0,
          widthFt: PROVISIONAL_VENUE_CONFIG.stageWidthFt,
          depthFt: PROVISIONAL_VENUE_CONFIG.stageDepthFt,
          heightFt: PROVISIONAL_VENUE_CONFIG.stageHeightFt,
          rotationDeg: 0,
        },
      ],
      clusters: [],
      published: false,
    };

    const gen1 = generateZoneSeating({
      layout,
      zoneId: 'vip',
      seatingType: 'round_table_6',
      zoneBounds: { left: 4, top: 0, width: 72, height: 60 },
    });
    expect(gen1.clusters.length).toBeGreaterThan(0);
    expect(gen1.skippedObstacles).toBeGreaterThan(0); // Stage + 15ft clearance zone blocked tables

    const allSeats1 = gen1.clusters.flatMap((c) => c.seats);
    const firstSeatId = allSeats1[0]!.stableSeatId;
    expect(allocateSeat(allSeats1, firstSeatId, 'gst-1', 'reg-1').ok).toBe(true);
    // Duplicate guest allocation rejected
    expect(allocateSeat(allSeats1, allSeats1[1]!.stableSeatId, 'gst-1', 'reg-1').ok).toBe(false);

    // Swap works cleanly
    expect(swapSeats(allSeats1, firstSeatId, allSeats1[1]!.stableSeatId).ok).toBe(true);
    expect(allSeats1[1]!.allocatedGuestId).toBe('gst-1');

    // Regenerate preserves existing allocation by stableSeatId
    const map = new Map(allSeats1.map((s) => [s.stableSeatId, s]));
    const gen2 = generateZoneSeating({
      layout,
      zoneId: 'vip',
      seatingType: 'round_table_6',
      zoneBounds: { left: 4, top: 0, width: 72, height: 60 },
      existingSeatsByStableId: map,
    });
    const preserved = gen2.clusters.flatMap((c) => c.seats).find((s) => s.stableSeatId === allSeats1[1]!.stableSeatId);
    expect(preserved?.allocatedGuestId).toBe('gst-1');

    // Basic 3D Top View derives strictly from operational geometry & ceiling height
    layout.clusters = gen2.clusters;
    const scene3d = projectLayoutToBasic3DTopView(layout);
    expect(scene3d.boundsFt.ceilingHeight).toBe(24);
    expect(scene3d.meshes.filter((m) => m.kind === 'wall')).toHaveLength(4);
    expect(scene3d.meshes.filter((m) => m.kind === 'stage')).toHaveLength(1);
    expect(scene3d.meshes.filter((m) => m.kind === 'seating_cluster')).toHaveLength(gen2.clusters.length);
  });

  it('validates approved 4-column XLSX bulk seat allocation without silent conflicts (VEN-04)', () => {
    const layout: VenueLayoutDocument = {
      layoutId: 'lay-2',
      eventId: 'ev-1',
      spaceName: 'Hall A',
      version: 1,
      unit: 'feet',
      widthFt: 40,
      lengthFt: 40,
      ceilingHeightFt: 18,
      orientation: 'portrait',
      rotationDeg: 0,
      infrastructure: [],
      clusters: [],
      published: false,
    };
    const { clusters } = generateZoneSeating({
      layout,
      zoneId: 'main',
      seatingType: 'sofa_2',
      zoneBounds: { left: 2, top: 2, width: 30, height: 20 },
    });
    const seats = clusters.flatMap((c) => c.seats);
    const regMap = new Map([
      ['GST-01', '+919820011111'],
      ['GST-02', '+919820022222'],
    ]);

    const res = validateFourColumnSeatImport({
      availableSeats: seats,
      registeredGuestMobiles: regMap,
      rows: [
        { rowNumber: 2, seatSetNumber: 'S-01', seatSetName: 'Sofa 01', guestId: 'GST-01', mobileNumber: '+919820011111' },
        { rowNumber: 3, seatSetNumber: 'S-01', seatSetName: 'Sofa 01', guestId: 'GST-01', mobileNumber: '+919820011111' }, // dup guest
        { rowNumber: 4, seatSetNumber: 'S-01', seatSetName: 'Sofa 01', guestId: 'GST-99', mobileNumber: '+919820099999' }, // unregistered
      ],
    });
    expect(res.validRows).toHaveLength(1);
    expect(res.errors.map((e) => e.code)).toEqual(['DUPLICATE_GUEST_IN_FILE', 'GUEST_NOT_REGISTERED']);
  });
});
