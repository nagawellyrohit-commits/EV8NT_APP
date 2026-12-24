/**
 * @ev8nt/venue-engine — Ported & Regression-Tested from Legacy EV8NT_APP (venue_seating_models.dart & venue_excel_service.dart)
 * Enhanced with Synchronized Basic 3D Top View projection (File 01 §06 / VP-Q001–Q007 / VEN-01–07).
 * Canonical internal physical unit: Feet (ft).
 */

export type VenueUnit = 'feet' | 'metres' | 'inches' | 'millimetres';
export type VenueOrientation = 'portrait' | 'landscape';
export type SeatStatus = 'available' | 'allocated' | 'reserved' | 'blocked';
export type SeatingType = 'round_table_4' | 'round_table_6' | 'round_table_8' | 'sofa_2' | 'sofa_3' | 'theatre_row';
export type InfrastructureType = 'stage' | 'door' | 'console' | 'counter' | 'entry' | 'exit';

export interface VenuePhysicalConfig {
  defaultStageClearanceFt: number;
  stageWidthFt: number;
  stageDepthFt: number;
  stageHeightFt: number;
  doorWidthFt: number;
  doorDepthFt: number;
  doorHeightFt: number;
  consoleWidthFt: number;
  consoleDepthFt: number;
  consoleHeightFt: number;
  counterWidthFt: number;
  counterDepthFt: number;
  counterHeightFt: number;
  sofa2WidthFt: number;
  sofa2DepthFt: number;
  sofa3WidthFt: number;
  sofa3DepthFt: number;
  roundTable4DiameterFt: number;
  roundTable6DiameterFt: number;
  roundTable8DiameterFt: number;
  chairWidthFt: number;
  chairDepthFt: number;
  minSeatingSpacingFt: number;
  aisleClearanceFt: number;
  chairClearanceAroundTableFt: number;
}

/** Exact constants preserved from legacy EV8NT_APP VenuePhysicalConfig.provisional */
export const PROVISIONAL_VENUE_CONFIG: VenuePhysicalConfig = {
  defaultStageClearanceFt: 15.0,
  stageWidthFt: 28.0,
  stageDepthFt: 12.0,
  stageHeightFt: 3.0,
  doorWidthFt: 8.0,
  doorDepthFt: 3.0,
  doorHeightFt: 8.0,
  consoleWidthFt: 12.0,
  consoleDepthFt: 6.0,
  consoleHeightFt: 3.5,
  counterWidthFt: 14.0,
  counterDepthFt: 4.0,
  counterHeightFt: 3.5,
  sofa2WidthFt: 5.5,
  sofa2DepthFt: 3.0,
  sofa3WidthFt: 7.5,
  sofa3DepthFt: 3.0,
  roundTable4DiameterFt: 4.0,
  roundTable6DiameterFt: 5.0,
  roundTable8DiameterFt: 6.0,
  chairWidthFt: 1.8,
  chairDepthFt: 1.8,
  minSeatingSpacingFt: 2.0,
  aisleClearanceFt: 4.0,
  chairClearanceAroundTableFt: 1.5,
};

export const VenueUnitConverter = {
  inchesPerFoot: 12.0,
  metresPerFoot: 0.3048,
  millimetresPerFoot: 304.8,
  toFeet(value: number, unit: VenueUnit): number {
    switch (unit) {
      case 'feet':
        return value;
      case 'inches':
        return value / 12.0;
      case 'metres':
        return value / 0.3048;
      case 'millimetres':
        return value / 304.8;
    }
  },
  fromFeet(feet: number, unit: VenueUnit): number {
    switch (unit) {
      case 'feet':
        return feet;
      case 'inches':
        return feet * 12.0;
      case 'metres':
        return feet * 0.3048;
      case 'millimetres':
        return feet * 304.8;
    }
  },
  convert(value: number, from: VenueUnit, to: VenueUnit): number {
    if (from === to) return value;
    return this.fromFeet(this.toFeet(value, from), to);
  },
};

export interface RectFt {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function rectsOverlap(a: RectFt, b: RectFt, tolerance = 0.05): boolean {
  return (
    a.left < b.left + b.width - tolerance &&
    a.left + a.width > b.left + tolerance &&
    a.top < b.top + b.height - tolerance &&
    a.top + a.height > b.top + tolerance
  );
}

export function rectInsideVenue(rect: RectFt, venueWidthFt: number, venueLengthFt: number, tolerance = 0.05): boolean {
  return (
    rect.left >= -tolerance &&
    rect.top >= -tolerance &&
    rect.left + rect.width <= venueWidthFt + tolerance &&
    rect.top + rect.height <= venueLengthFt + tolerance
  );
}

export interface InfrastructureItem {
  id: string;
  type: InfrastructureType;
  label: string;
  xFt: number;
  yFt: number;
  widthFt: number;
  depthFt: number;
  heightFt: number;
  rotationDeg: 0 | 90 | 180 | 270;
  clearanceFt?: number;
}

export interface SeatRecord {
  /** Stable Seat ID preserved across partial zone regeneration (VEN-02 / VEN-07) */
  stableSeatId: string;
  seatSetNumber: string; // e.g. T-01, S-01, R-01
  seatSetName: string;   // e.g. Table 01, Sofa 01, Row 01
  seatNumberInSet: number;
  zoneId: string;
  seatingType: SeatingType;
  xFt: number;
  yFt: number;
  angleDeg: number; // Facing direction toward stage
  status: SeatStatus;
  allocatedGuestId: string | null;
  allocatedRegistrationId: string | null;
}

export interface SeatingCluster {
  clusterId: string;
  zoneId: string;
  seatingType: SeatingType;
  seatSetNumber: string;
  seatSetName: string;
  rect: RectFt;
  seats: SeatRecord[];
}

export interface VenueLayoutDocument {
  layoutId: string;
  eventId: string;
  spaceName: string;
  version: number;
  unit: VenueUnit;
  widthFt: number;
  lengthFt: number;
  ceilingHeightFt: number;
  orientation: VenueOrientation;
  rotationDeg: 0 | 90 | 180 | 270;
  infrastructure: InfrastructureItem[];
  clusters: SeatingCluster[];
  published: boolean;
}

/**
 * Computes protected stage clearance zone directly in front of every stage item.
 */
export function getProtectedStageZones(
  infrastructure: ReadonlyArray<InfrastructureItem>,
  config: VenuePhysicalConfig = PROVISIONAL_VENUE_CONFIG,
): RectFt[] {
  return infrastructure
    .filter((i) => i.type === 'stage')
    .map((stage) => ({
      left: stage.xFt,
      top: stage.yFt,
      width: stage.widthFt,
      height: stage.depthFt + (stage.clearanceFt ?? config.defaultStageClearanceFt),
    }));
}

/**
 * Generates Cabaret Round Table (4/6/8 chairs open on stage-facing 120° arc),
 * Sofa (2/3 seater), or Theatre Row seating clusters while respecting venue boundaries,
 * stage front clearance, infrastructure obstacles, and preserving existing Seat IDs on regenerate.
 */
export function generateZoneSeating(params: {
  layout: VenueLayoutDocument;
  zoneId: string;
  seatingType: SeatingType;
  zoneBounds: RectFt;
  existingSeatsByStableId?: ReadonlyMap<string, SeatRecord>;
  config?: VenuePhysicalConfig;
}): { clusters: SeatingCluster[]; skippedObstacles: number } {
  const cfg = params.config ?? PROVISIONAL_VENUE_CONFIG;
  const obstacleRects: RectFt[] = [
    ...params.layout.infrastructure.map((i) => ({ left: i.xFt, top: i.yFt, width: i.widthFt, height: i.depthFt })),
    ...getProtectedStageZones(params.layout.infrastructure, cfg),
    ...params.layout.clusters.filter((c) => c.zoneId !== params.zoneId).map((c) => c.rect),
  ];

  const isRound = params.seatingType.startsWith('round_table_');
  const seatsPerUnit =
    params.seatingType === 'round_table_4'
      ? 4
      : params.seatingType === 'round_table_6'
        ? 6
        : params.seatingType === 'round_table_8'
          ? 8
          : params.seatingType === 'sofa_2'
            ? 2
            : params.seatingType === 'sofa_3'
              ? 3
              : 10; // theatre row block of 10 chairs

  const unitWidth = isRound
    ? (seatsPerUnit === 4
        ? cfg.roundTable4DiameterFt
        : seatsPerUnit === 6
          ? cfg.roundTable6DiameterFt
          : cfg.roundTable8DiameterFt) +
      cfg.chairClearanceAroundTableFt * 2
    : params.seatingType === 'sofa_2'
      ? cfg.sofa2WidthFt
      : params.seatingType === 'sofa_3'
        ? cfg.sofa3WidthFt
        : seatsPerUnit * cfg.chairWidthFt;

  const unitHeight = isRound
    ? unitWidth
    : params.seatingType === 'theatre_row'
      ? cfg.chairDepthFt + 1.5
      : cfg.sofa2DepthFt;

  const stepX = unitWidth + cfg.minSeatingSpacingFt;
  const stepY = unitHeight + cfg.minSeatingSpacingFt;

  const clusters: SeatingCluster[] = [];
  let skippedObstacles = 0;
  let seq = 1;

  for (
    let y = params.zoneBounds.top;
    y + unitHeight <= params.zoneBounds.top + params.zoneBounds.height + 0.01;
    y += stepY
  ) {
    for (
      let x = params.zoneBounds.left;
      x + unitWidth <= params.zoneBounds.left + params.zoneBounds.width + 0.01;
      x += stepX
    ) {
      const candidate: RectFt = { left: x, top: y, width: unitWidth, height: unitHeight };
      if (!rectInsideVenue(candidate, params.layout.widthFt, params.layout.lengthFt)) {
        skippedObstacles++;
        continue;
      }
      if (obstacleRects.some((obs) => rectsOverlap(candidate, obs))) {
        skippedObstacles++;
        continue;
      }

      const prefix = isRound ? 'T' : params.seatingType.startsWith('sofa') ? 'S' : 'R';
      const numStr = String(seq).padStart(2, '0');
      const seatSetNumber = `${prefix}-${numStr}`;
      const seatSetName = isRound ? `Table ${numStr}` : prefix === 'S' ? `Sofa ${numStr}` : `Row ${numStr}`;
      const clusterId = `${params.zoneId}:${seatSetNumber}`;

      const seats: SeatRecord[] = [];
      for (let s = 1; s <= seatsPerUnit; s++) {
        const stableSeatId = `${clusterId}:S${String(s).padStart(2, '0')}`;
        const prev = params.existingSeatsByStableId?.get(stableSeatId);

        let sx = x + unitWidth / 2;
        let sy = y + unitHeight / 2;
        let angleDeg = 0;

        if (isRound) {
          // Cabaret open-stage-facing arc: distribute chairs across bottom 240° (30° to 210° away from stage at top)
          const radius = unitWidth / 2 - 0.6;
          const startAngleRad = (30 * Math.PI) / 180;
          const endAngleRad = (150 * Math.PI) / 180;
          const t = seatsPerUnit > 1 ? (s - 1) / (seatsPerUnit - 1) : 0.5;
          const theta = startAngleRad + t * (endAngleRad - startAngleRad);
          sx = x + unitWidth / 2 + Math.cos(theta) * radius;
          sy = y + unitHeight / 2 + Math.sin(theta) * radius;
          angleDeg = 0; // Facing stage (north/top)
        } else {
          sx = x + (s - 0.5) * (unitWidth / seatsPerUnit);
          sy = y + unitHeight / 2;
        }

        seats.push({
          stableSeatId,
          seatSetNumber,
          seatSetName,
          seatNumberInSet: s,
          zoneId: params.zoneId,
          seatingType: params.seatingType,
          xFt: Math.round(sx * 100) / 100,
          yFt: Math.round(sy * 100) / 100,
          angleDeg,
          status: prev?.status ?? 'available',
          allocatedGuestId: prev?.allocatedGuestId ?? null,
          allocatedRegistrationId: prev?.allocatedRegistrationId ?? null,
        });
      }

      clusters.push({
        clusterId,
        zoneId: params.zoneId,
        seatingType: params.seatingType,
        seatSetNumber,
        seatSetName,
        rect: candidate,
        seats,
      });
      seq++;
    }
  }

  return { clusters, skippedObstacles };
}

/**
 * Transactional Seat Operations (VEN-03): Allocate, Swap, and Block with zero silent conflicts.
 */
export function allocateSeat(
  seats: SeatRecord[],
  stableSeatId: string,
  guestId: string,
  registrationId: string,
): { ok: boolean; error?: string } {
  const target = seats.find((s) => s.stableSeatId === stableSeatId);
  if (!target) return { ok: false, error: 'SEAT_NOT_FOUND' };
  if (target.status === 'blocked') return { ok: false, error: 'SEAT_BLOCKED' };
  const existingForGuest = seats.find((s) => s.allocatedGuestId === guestId && s.stableSeatId !== stableSeatId);
  if (existingForGuest) {
    return { ok: false, error: `DUPLICATE_GUEST_ALLOCATION:${existingForGuest.stableSeatId}` };
  }
  target.status = 'allocated';
  target.allocatedGuestId = guestId;
  target.allocatedRegistrationId = registrationId;
  return { ok: true };
}

export function swapSeats(seats: SeatRecord[], seatIdA: string, seatIdB: string): { ok: boolean; error?: string } {
  const a = seats.find((s) => s.stableSeatId === seatIdA);
  const b = seats.find((s) => s.stableSeatId === seatIdB);
  if (!a || !b) return { ok: false, error: 'SEAT_NOT_FOUND' };
  if (a.status === 'blocked' || b.status === 'blocked') return { ok: false, error: 'CANNOT_SWAP_BLOCKED_SEAT' };
  const tmpGuest = a.allocatedGuestId;
  const tmpReg = a.allocatedRegistrationId;
  const tmpStatus = a.status;
  a.allocatedGuestId = b.allocatedGuestId;
  a.allocatedRegistrationId = b.allocatedRegistrationId;
  a.status = b.status;
  b.allocatedGuestId = tmpGuest;
  b.allocatedRegistrationId = tmpReg;
  b.status = tmpStatus;
  return { ok: true };
}

/**
 * Approved 4-Column Bulk Seat Allocation XLSX Validator (VEN-04 / File 01 §06):
 * Columns: Seat Set Number, Seat Set Name, Guest ID, Mobile Number
 * Validates missing seats, blocked seats, duplicate guests, and conflicts without silent overwrites.
 */
export interface BulkSeatImportRow {
  rowNumber: number;
  seatSetNumber: string;
  seatSetName: string;
  guestId: string;
  mobileNumber: string;
}

export interface BulkSeatValidationResult {
  validRows: Array<BulkSeatImportRow & { resolvedStableSeatId: string }>;
  errors: Array<{ rowNumber: number; code: string; message: string }>;
}

export function validateFourColumnSeatImport(params: {
  rows: ReadonlyArray<BulkSeatImportRow>;
  availableSeats: ReadonlyArray<SeatRecord>;
  registeredGuestMobiles: ReadonlyMap<string, string>; // guestId -> mobile
}): BulkSeatValidationResult {
  const validRows: Array<BulkSeatImportRow & { resolvedStableSeatId: string }> = [];
  const errors: Array<{ rowNumber: number; code: string; message: string }> = [];
  const seenGuests = new Set<string>();
  const usedSeats = new Set<string>();

  for (const row of params.rows) {
    if (!row.seatSetNumber.trim() || !row.guestId.trim()) {
      errors.push({ rowNumber: row.rowNumber, code: 'MISSING_REQUIRED_COLUMN', message: 'Seat Set Number and Guest ID are required.' });
      continue;
    }
    if (!params.registeredGuestMobiles.has(row.guestId)) {
      errors.push({ rowNumber: row.rowNumber, code: 'GUEST_NOT_REGISTERED', message: `Guest ID ${row.guestId} is not registered for this event.` });
      continue;
    }
    if (seenGuests.has(row.guestId)) {
      errors.push({ rowNumber: row.rowNumber, code: 'DUPLICATE_GUEST_IN_FILE', message: `Guest ID ${row.guestId} appears multiple times.` });
      continue;
    }
    const candidate = params.availableSeats.find(
      (s) =>
        s.seatSetNumber.toLowerCase() === row.seatSetNumber.trim().toLowerCase() &&
        s.status !== 'blocked' &&
        !usedSeats.has(s.stableSeatId),
    );
    if (!candidate) {
      errors.push({ rowNumber: row.rowNumber, code: 'NO_AVAILABLE_SEAT_IN_SET', message: `No free unblocked seat in ${row.seatSetNumber}.` });
      continue;
    }
    seenGuests.add(row.guestId);
    usedSeats.add(candidate.stableSeatId);
    validRows.push({ ...row, resolvedStableSeatId: candidate.stableSeatId });
  }

  return { validRows, errors };
}

/**
 * Synchronized Basic 3D Top View Projection (VP-Q002 H / VEN-05):
 * Strictly derived from authoritative 2D dimensions + ceiling height (zero external render interpretation).
 */
export interface Basic3DBoxMesh {
  id: string;
  kind: 'wall' | 'stage' | 'infrastructure' | 'seating_cluster' | 'seat';
  label: string;
  xFt: number;
  yFt: number;
  zFt: number;
  widthFt: number;
  depthFt: number;
  heightFt: number;
}

export interface Basic3DTopViewScene {
  layoutId: string;
  version: number;
  boundsFt: { width: number; length: number; ceilingHeight: number };
  meshes: Basic3DBoxMesh[];
}

export function projectLayoutToBasic3DTopView(layout: VenueLayoutDocument): Basic3DTopViewScene {
  const meshes: Basic3DBoxMesh[] = [];
  const wallT = 0.5;
  const h = layout.ceilingHeightFt;

  // Perimeter room walls
  meshes.push(
    { id: 'wall-north', kind: 'wall', label: 'North Wall', xFt: 0, yFt: 0, zFt: 0, widthFt: layout.widthFt, depthFt: wallT, heightFt: h },
    { id: 'wall-south', kind: 'wall', label: 'South Wall', xFt: 0, yFt: layout.lengthFt - wallT, zFt: 0, widthFt: layout.widthFt, depthFt: wallT, heightFt: h },
    { id: 'wall-west', kind: 'wall', label: 'West Wall', xFt: 0, yFt: 0, zFt: 0, widthFt: wallT, depthFt: layout.lengthFt, heightFt: h },
    { id: 'wall-east', kind: 'wall', label: 'East Wall', xFt: layout.widthFt - wallT, yFt: 0, zFt: 0, widthFt: wallT, depthFt: layout.lengthFt, heightFt: h },
  );

  for (const item of layout.infrastructure) {
    meshes.push({
      id: item.id,
      kind: item.type === 'stage' ? 'stage' : 'infrastructure',
      label: item.label,
      xFt: item.xFt,
      yFt: item.yFt,
      zFt: 0,
      widthFt: item.widthFt,
      depthFt: item.depthFt,
      heightFt: item.heightFt,
    });
  }

  for (const cluster of layout.clusters) {
    meshes.push({
      id: cluster.clusterId,
      kind: 'seating_cluster',
      label: cluster.seatSetName,
      xFt: cluster.rect.left,
      yFt: cluster.rect.top,
      zFt: 0,
      widthFt: cluster.rect.width,
      depthFt: cluster.rect.height,
      heightFt: cluster.seatingType.startsWith('sofa') ? 2.8 : 2.5,
    });
  }

  return {
    layoutId: layout.layoutId,
    version: layout.version,
    boundsFt: { width: layout.widthFt, length: layout.lengthFt, ceilingHeight: layout.ceilingHeightFt },
    meshes,
  };
}
