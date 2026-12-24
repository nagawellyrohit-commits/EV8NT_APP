/**
 * EV8NT Named Activity Itinerary, Travel/Passport Readiness, Accommodation Disclosure & Unified Bulk Ops
 * Implements TL01–TL08, MOB-01, MOB-04, MOB-05, MOB-08, MOB-09.
 */
import { Injectable, BadRequestException } from '@nestjs/common';
import { checkPassportSixMonthWarning } from '@ev8nt/contracts';
import { randomUUID } from 'node:crypto';

export type ActivityAttendanceStatus = 'expected' | 'present' | 'not_recorded' | 'skipped' | 'rejoined';

export interface NamedActivity {
  activityId: string;
  eventId: string;
  actualName: string; // Never AM/PM or grouped bus buckets (TL06 / MOB-01)
  category: string;
  startsAtIso: string;
  endsAtIso: string;
  timezone: string;
  ownerUserId: string;
  qrEnabled: boolean;
}

export interface BulkSelectiveRowUpdate {
  guestId: string;
  fields: Record<string, string | null | undefined>;
}

@Injectable()
export class MobilityOperationsService {
  private readonly activities = new Map<string, NamedActivity>();
  private readonly attendanceByActivity = new Map<string, Map<string, ActivityAttendanceStatus>>();
  private readonly roomDisclosedGuests = new Set<string>();
  private readonly guestProfiles = new Map<string, Record<string, string | null>>();

  createNamedActivity(params: Omit<NamedActivity, 'activityId'>): NamedActivity {
    const trimmed = params.actualName.trim();
    if (!trimmed || /^(am|pm|morning|evening|bus\s*\d+)$/i.test(trimmed)) {
      throw new BadRequestException('ACTUAL_NAMED_ACTIVITY_REQUIRED_NO_GENERIC_BUCKETS');
    }
    const act: NamedActivity = { activityId: randomUUID(), ...params, actualName: trimmed };
    this.activities.set(act.activityId, act);
    this.attendanceByActivity.set(act.activityId, new Map());
    return act;
  }

  /**
   * MOB-08: Record independent attendance or rejoining per actual named Activity ID.
   * Disabled QR => status stays 'not_recorded' (never inferred absent).
   * Zero event check-in billing impact.
   */
  recordActivityAttendance(activityId: string, guestId: string, status: ActivityAttendanceStatus) {
    const act = this.activities.get(activityId);
    if (!act) throw new BadRequestException('ACTIVITY_NOT_FOUND');
    const map = this.attendanceByActivity.get(activityId)!;
    map.set(guestId, status);
    return { activityId, guestId, status, extraCheckinChargeInr: 0 };
  }

  getActivityStatusForGuest(activityId: string, guestId: string): ActivityAttendanceStatus {
    const act = this.activities.get(activityId);
    if (!act) throw new BadRequestException('ACTIVITY_NOT_FOUND');
    const recorded = this.attendanceByActivity.get(activityId)?.get(guestId);
    if (recorded) return recorded;
    return act.qrEnabled ? 'expected' : 'not_recorded';
  }

  evaluateGuestPassport(passportExpiryIso: string, travelDateIso: string) {
    return checkPassportSixMonthWarning({
      passportExpiryDate: new Date(passportExpiryIso),
      referenceTravelDate: new Date(travelDateIso),
    });
  }

  /** MOB-05: Host-controlled room number disclosure (withheld until host releases pre-tour or check-in) */
  releaseRoomNumber(guestId: string): void {
    this.roomDisclosedGuests.add(guestId);
  }

  getGuestRoomView(guestId: string, room: { hotelName: string; roomCategory: string; roomNumber: string }) {
    const disclosed = this.roomDisclosedGuests.has(guestId);
    return {
      hotelName: room.hotelName,
      roomCategory: room.roomCategory,
      roomNumber: disclosed ? room.roomNumber : null,
      roomNumberDisclosed: disclosed,
    };
  }

  /**
   * MOB-09 / TL07 Unified Bulk Operations Selective Partial-Row Merge:
   * Only commits approved non-undefined fields; preserves all untouched values & existing documents.
   */
  seedGuestProfile(guestId: string, initial: Record<string, string | null>): void {
    this.guestProfiles.set(guestId, { ...initial });
  }

  commitSelectiveBulkUpdates(rows: ReadonlyArray<BulkSelectiveRowUpdate>): {
    updatedCount: number;
    unmatchedGuestIds: string[];
  } {
    let updatedCount = 0;
    const unmatchedGuestIds: string[] = [];

    for (const row of rows) {
      const existing = this.guestProfiles.get(row.guestId);
      if (!existing) {
        unmatchedGuestIds.push(row.guestId);
        continue; // Zero silent guest creation
      }
      for (const [k, v] of Object.entries(row.fields)) {
        if (v !== undefined) {
          existing[k] = v;
        }
      }
      updatedCount++;
    }
    return { updatedCount, unmatchedGuestIds };
  }

  getGuestProfile(guestId: string) {
    return this.guestProfiles.get(guestId) ?? null;
  }
}
