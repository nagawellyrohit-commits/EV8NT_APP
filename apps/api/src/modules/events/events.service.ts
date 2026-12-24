/**
 * EV8NT Events, Tasks & Licences Domain Service (EVT-01..03, TSK-01..04, LIC-01)
 */
import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  canApproveTaskCompletion,
  canMarkLicenceObtained,
  eventDraftSchema,
} from '@ev8nt/contracts';
import { randomUUID } from 'node:crypto';

export interface EventRecord {
  id: string;
  creatorWorkspaceId: string;
  name: string;
  isOwnEvent: boolean;
  clientDirectoryId: string | null;
  eventType: string;
  startsOn: string;
  endsOn: string;
  confirmationStatus: 'tentative' | 'confirmed' | 'on_hold' | 'postponed' | 'cancelled';
  lifecycleStatus: 'draft' | 'active' | 'concluded' | 'closed';
  venueName?: string;
  city?: string;
  timezone: string;
  approxPax?: number | null;
}

export interface TaskRecord {
  id: string;
  workspaceId: string;
  eventId: string | null;
  title: string;
  assignerUserId: string;
  primaryAssigneeUserId: string | null;
  progressSteps: number; // 0..10
  status: 'unassigned' | 'assigned' | 'in_progress' | 'submitted' | 'approved' | 'returned' | 'cancelled';
  mediaItems: Array<{ id: string; realCapturedAtIso: string; description?: string; comments: Array<{ authorUserId: string; text: string; createdAtIso: string }> }>;
  returnReason?: string;
  approvedAtIso?: string;
}

export interface LicenceRecord {
  id: string;
  eventId: string;
  licenceType: string;
  status: 'pending' | 'applied' | 'query' | 'rejected' | 'obtained' | 'expired';
  obtainedCopyMediaId: string | null;
}

@Injectable()
export class EventsOperationsService {
  private readonly events = new Map<string, EventRecord>();
  private readonly tasks = new Map<string, TaskRecord>();
  private readonly licences = new Map<string, LicenceRecord>();

  /** EVT-01: Reserve stable central Event ID with exact 5 draft fields */
  createEventDraft(creatorWorkspaceId: string, input: unknown): EventRecord {
    const parsed = eventDraftSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({ code: 'INVALID_EVENT_DRAFT', issues: parsed.error.issues });
    }
    const record: EventRecord = {
      id: randomUUID(),
      creatorWorkspaceId,
      name: parsed.data.name,
      isOwnEvent: parsed.data.isOwnEvent,
      clientDirectoryId: parsed.data.clientDirectoryId,
      eventType: parsed.data.eventType,
      startsOn: parsed.data.startsOn,
      endsOn: parsed.data.endsOn,
      confirmationStatus: 'tentative',
      lifecycleStatus: 'draft',
      timezone: 'Asia/Kolkata',
    };
    this.events.set(record.id, record);
    return record;
  }

  /** EVT-02: Activate event once actual venue, city & timezone provided (no fake placeholders) */
  activateEvent(eventId: string, details: { city: string; venueName: string; timezone?: string; approxPax?: number | null }): EventRecord {
    const ev = this.events.get(eventId);
    if (!ev) throw new NotFoundException('EVENT_NOT_FOUND');
    if (!details.city.trim() || !details.venueName.trim()) {
      throw new BadRequestException('ACTIVATION_FIELDS_REQUIRED');
    }
    ev.city = details.city.trim();
    ev.venueName = details.venueName.trim();
    ev.timezone = details.timezone ?? 'Asia/Kolkata';
    ev.approxPax = details.approxPax ?? null;
    ev.lifecycleStatus = 'active';
    return ev;
  }

  /** TSK-01..03: Create task, update 0–10 progress & per-media comments, enforce original-assigner approval & post-edit reapproval */
  createTask(params: { workspaceId: string; eventId?: string | null; title: string; assignerUserId: string; primaryAssigneeUserId?: string | null }): TaskRecord {
    const t: TaskRecord = {
      id: randomUUID(),
      workspaceId: params.workspaceId,
      eventId: params.eventId ?? null,
      title: params.title,
      assignerUserId: params.assignerUserId,
      primaryAssigneeUserId: params.primaryAssigneeUserId ?? null,
      progressSteps: 0,
      status: params.primaryAssigneeUserId ? 'assigned' : 'unassigned',
      mediaItems: [],
    };
    this.tasks.set(t.id, t);
    return t;
  }

  submitTaskCompletion(taskId: string, actorUserId: string, progressSteps: number): TaskRecord {
    const task = this.tasks.get(taskId);
    if (!task) throw new NotFoundException('TASK_NOT_FOUND');
    if (task.primaryAssigneeUserId !== actorUserId) {
      throw new ForbiddenException('ONLY_PRIMARY_ASSIGNEE_CONTROLS_COMPLETION');
    }
    task.progressSteps = Math.max(0, Math.min(10, Math.round(progressSteps)));
    task.status = 'submitted';
    return task;
  }

  approveOrReturnTask(taskId: string, actorUserId: string, decision: 'approve' | 'return', returnReason?: string): TaskRecord {
    const task = this.tasks.get(taskId);
    if (!task) throw new NotFoundException('TASK_NOT_FOUND');
    const check = canApproveTaskCompletion({
      actorUserId,
      originalAssignerUserId: task.assignerUserId,
      currentStatus: task.status,
    });
    if (!check.allowed) {
      throw new ForbiddenException(check.reason);
    }
    if (decision === 'return') {
      if (!returnReason?.trim()) throw new BadRequestException('RETURN_REASON_REQUIRED');
      task.status = 'returned';
      task.returnReason = returnReason.trim();
    } else {
      task.status = 'approved';
      task.approvedAtIso = new Date().toISOString();
    }
    return task;
  }

  /** TSK-03: Editing an already-approved task automatically triggers reapproval */
  editTaskAfterApproval(taskId: string, actorUserId: string, newDescriptionMedia: { id: string; realCapturedAtIso: string; description: string }): TaskRecord {
    const task = this.tasks.get(taskId);
    if (!task) throw new NotFoundException('TASK_NOT_FOUND');
    if (task.primaryAssigneeUserId !== actorUserId) {
      throw new ForbiddenException('ONLY_PRIMARY_ASSIGNEE_MAY_EDIT');
    }
    task.mediaItems.push({ ...newDescriptionMedia, comments: [] });
    if (task.status === 'approved') {
      task.status = 'submitted'; // Mandatory reapproval trigger
      task.approvedAtIso = undefined;
    }
    return task;
  }

  /** LIC-01: Mandatory obtained licence copy gate before marking Obtained */
  updateLicenceStatus(licenceId: string, eventId: string, licenceType: string, status: LicenceRecord['status'], obtainedCopyMediaId: string | null): LicenceRecord {
    if (status === 'obtained' && !canMarkLicenceObtained(obtainedCopyMediaId)) {
      throw new BadRequestException('OBTAINED_LICENCE_COPY_MANDATORY');
    }
    const rec: LicenceRecord = { id: licenceId, eventId, licenceType, status, obtainedCopyMediaId };
    this.licences.set(licenceId, rec);
    return rec;
  }
}
