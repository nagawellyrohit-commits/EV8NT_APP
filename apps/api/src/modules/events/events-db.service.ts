/**
 * Live PostgreSQL Event Lifecycle, Task Evidence & Original-Assigner Approval (TSK-01..06),
 * Venue Layout / Seating / Basic 3D Top View (VEN-01..05), Incidents & Event Closure Service.
 */
import { Injectable, Inject, Optional, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  projectLayoutToBasic3DTopView,
  type VenueLayoutDocument,
} from '@ev8nt/venue-engine';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PushNotificationService } from '../../integrations/push-notification.service.js';

@Injectable()
export class EventsDbService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional() @Inject(PushNotificationService) private readonly pushService?: PushNotificationService,
  ) {}

  async getDevPreviewContext() {
    const owner = await this.prisma.user.findUnique({ where: { mobileE164: '+919820000002' } });
    const ws = owner ? await this.prisma.workspace.findFirst({ where: { ownerUserId: owner.id } }) : null;
    const events = ws
      ? await this.prisma.event.findMany({
          where: { creatorWorkspaceId: ws.id },
          include: { wallet: true, tasks: { orderBy: { createdAt: 'desc' } }, licences: true },
          orderBy: { createdAt: 'desc' },
        })
      : [];
    const channels = ws?.establishmentId
      ? await this.prisma.connectedChannel.findMany({ where: { ownerEstablishmentId: ws.establishmentId } })
      : [];
    return {
      isDevPreview: true,
      ownerUserId: owner?.id ?? null,
      workspaceId: ws?.id ?? null,
      establishmentId: ws?.establishmentId ?? null,
      workspaceName: ws?.name ?? null,
      channels,
      events,
    };
  }

  async createEventWithWallet(params: {
    creatorWorkspaceId: string;
    name: string;
    eventType: string;
    startsAt: Date;
    endsAt: Date;
    city?: string;
    venueName?: string;
    approxPax?: number;
    isOwnEvent?: boolean;
    depositBalancePaise?: number;
  }) {
    if (!params.name.trim()) throw new BadRequestException('EVENT_NAME_REQUIRED');
    if (params.endsAt.getTime() < params.startsAt.getTime()) {
      throw new BadRequestException('EVENT_END_BEFORE_START');
    }

    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          creatorWorkspaceId: params.creatorWorkspaceId,
          name: params.name.trim(),
          eventType: params.eventType,
          isOwnEvent: Boolean(params.isOwnEvent),
          startsAt: params.startsAt,
          endsAt: params.endsAt,
          city: params.city ?? null,
          venueName: params.venueName ?? null,
          approxPax: params.approxPax ?? null,
          lifecycleStatus: 'active',
          confirmationStatus: 'confirmed',
        },
      });

      const wallet = await tx.eventWallet.create({
        data: {
          eventId: event.id,
          payerWorkspaceId: params.creatorWorkspaceId,
          expectedPax: params.approxPax ?? 0,
          depositBalancePaise: params.depositBalancePaise ?? 0,
        },
      });

      return { event, wallet };
    });
  }

  /** TSK-01..05: Task creation, 0..10 progress, timestamped media evidence + per-media comments */
  async createTask(params: {
    workspaceId: string;
    eventId?: string;
    phase?: 'pre' | 'during' | 'post';
    category: string;
    title: string;
    description?: string;
    assignerUserId: string;
    primaryAssigneeUserId?: string;
    dueAt: Date;
  }) {
    const task = await this.prisma.task.create({
      data: {
        workspaceId: params.workspaceId,
        eventId: params.eventId ?? null,
        phase: params.phase ?? null,
        category: params.category,
        title: params.title.trim(),
        description: params.description ?? null,
        assignerUserId: params.assignerUserId,
        primaryAssigneeUserId: params.primaryAssigneeUserId ?? null,
        status: params.primaryAssigneeUserId ? 'in_progress' : 'unassigned',
        dueAt: params.dueAt,
      },
    });
    if (params.primaryAssigneeUserId && this.pushService) {
      await this.pushService.sendToUser({
        targetUserId: params.primaryAssigneeUserId,
        title: 'New Task Assigned',
        body: task.title,
        deepLinkRoute: `workspace/tasks/${task.id}`,
        data: { taskId: task.id, workspaceId: task.workspaceId },
      });
    }
    return task;
  }

  async updateTaskProgressAndMedia(params: {
    taskId: string;
    actorUserId: string;
    progressSteps: number;
    mediaEvidence?: { mediaAssetId: string; description?: string; realCapturedAt: Date };
  }) {
    if (!Number.isInteger(params.progressSteps) || params.progressSteps < 0 || params.progressSteps > 10) {
      throw new BadRequestException('TASK_PROGRESS_MUST_BE_0_TO_10');
    }

    return this.prisma.$transaction(async (tx) => {
      const task = await tx.task.findUnique({ where: { id: params.taskId } });
      if (!task) throw new NotFoundException('TASK_NOT_FOUND');

      if (params.mediaEvidence) {
        await tx.taskMediaItem.create({
          data: {
            taskId: task.id,
            mediaAssetId: params.mediaEvidence.mediaAssetId,
            description: params.mediaEvidence.description ?? null,
            realCapturedAt: params.mediaEvidence.realCapturedAt,
          },
        });
      }

      const nextStatus = params.progressSteps === 10 ? 'submitted_for_approval' : 'in_progress';
      return tx.task.update({
        where: { id: task.id },
        data: { progressSteps: params.progressSteps, status: nextStatus },
        include: { mediaItems: true },
      });
    });
  }

  /** TSK-03: Only original assigner may approve or return a submitted task */
  async decideTaskApproval(params: {
    taskId: string;
    actorUserId: string;
    decision: 'approve' | 'return';
    returnReason?: string;
  }) {
    const task = await this.prisma.task.findUnique({ where: { id: params.taskId } });
    if (!task) throw new NotFoundException('TASK_NOT_FOUND');
    if (task.assignerUserId !== params.actorUserId) {
      throw new ForbiddenException('ONLY_ORIGINAL_ASSIGNER_MAY_APPROVE_OR_RETURN');
    }
    if (params.decision === 'return' && !params.returnReason?.trim()) {
      throw new BadRequestException('RETURN_REASON_REQUIRED');
    }

    return this.prisma.task.update({
      where: { id: task.id },
      data:
        params.decision === 'approve'
          ? { status: 'approved', approvedAt: new Date(), returnReason: null }
          : { status: 'returned', returnReason: params.returnReason!.trim(), progressSteps: Math.min(task.progressSteps, 9) },
    });
  }

  /** VEN-01..05: Save authoritative 2D Venue Layout version & derive Basic 3D Top View + 4-col Excel rows */
  async saveVenueLayoutVersion(params: {
    eventId: string;
    spaceName: string;
    layout: VenueLayoutDocument;
    setAsOperationalSelected?: boolean;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const latest = await tx.venueLayout.findFirst({
        where: { eventId: params.eventId, spaceName: params.spaceName },
        orderBy: { version: 'desc' },
      });
      const nextVersion = (latest?.version ?? 0) + 1;

      if (params.setAsOperationalSelected) {
        await tx.venueLayout.updateMany({
          where: { eventId: params.eventId, isOperationalSelected: true },
          data: { isOperationalSelected: false },
        });
      }

      const versionedLayout: VenueLayoutDocument = { ...params.layout, version: nextVersion };
      const saved = await tx.venueLayout.create({
        data: {
          eventId: params.eventId,
          spaceName: params.spaceName,
          version: nextVersion,
          isOperationalSelected: Boolean(params.setAsOperationalSelected),
          geometryJson: versionedLayout as unknown as object,
        },
      });

      const topView3d = projectLayoutToBasic3DTopView(versionedLayout);
      return { saved, topView3d };
    });
  }

  async exportSeatingFourColumnRows(layoutId: string) {
    const allocations = await this.prisma.seatAllocation.findMany({
      where: { layoutId, eventRegistrationId: { not: null } },
    });
    const regIds = allocations.map((a) => a.eventRegistrationId!).filter(Boolean);
    const regs = await this.prisma.eventRegistration.findMany({
      where: { id: { in: regIds } },
      include: { guest: true },
    });
    const regMap = new Map(regs.map((r) => [r.id, r]));

    return allocations.map((a) => {
      const r = a.eventRegistrationId ? regMap.get(a.eventRegistrationId) : undefined;
      return {
        seatSetNumber: a.seatSetNumber,
        seatSetName: a.seatSetName,
        guestId: r?.guestId ?? '',
        mobileNumber: r?.guest.mobileE164 ?? '',
      };
    });
  }

  /** Incident logging & resolution */
  async createIncident(params: {
    eventId: string;
    reporterUserId?: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    locationDetails: string;
    summary: string;
  }) {
    return this.prisma.incident.create({
      data: {
        eventId: params.eventId,
        reporterUserId: params.reporterUserId ?? null,
        severity: params.severity,
        locationDetails: params.locationDetails,
        summary: params.summary,
      },
    });
  }

  async resolveIncident(incidentId: string, responderUserId: string, status: 'assigned' | 'escalated' | 'resolved' = 'resolved') {
    return this.prisma.incident.update({
      where: { id: incidentId },
      data: {
        responderUserId,
        status,
        resolvedAt: status === 'resolved' ? new Date() : null,
      },
    });
  }

  /** Event Closure Immutable Archive (E60) */
  async closeEventWithArchive(params: {
    eventId: string;
    closedByUserId: string;
    exceptions?: string[];
  }) {
    return this.prisma.$transaction(async (tx) => {
      const ev = await tx.event.findUnique({
        where: { id: params.eventId },
        include: { wallet: true, tasks: true, licences: true, incidents: true },
      });
      if (!ev) throw new NotFoundException('EVENT_NOT_FOUND');

      const distinctCheckins = await tx.scanTransaction.count({
        where: { eventId: ev.id, scanMode: 'entry', isFirstDistinct: true },
      });

      const closure = await tx.eventClosure.create({
        data: {
          eventId: ev.id,
          closedByUserId: params.closedByUserId,
          exceptionsJson: params.exceptions ?? [],
          immutableSnapshot: {
            eventName: ev.name,
            closedAtIso: new Date().toISOString(),
            totalTasks: ev.tasks.length,
            approvedTasks: ev.tasks.filter((t) => t.status === 'approved').length,
            distinctCheckins,
            openIncidents: ev.incidents.filter((i) => i.status !== 'resolved').length,
            licencesCount: ev.licences.length,
          },
        },
      });

      await tx.event.update({
        where: { id: ev.id },
        data: { lifecycleStatus: 'closed' },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: params.closedByUserId,
          domain: 'event_closure',
          action: 'EVENT_CLOSED_IMMUTABLE_ARCHIVE',
          entityType: 'EventClosure',
          entityId: closure.id,
          metadata: { eventId: ev.id, archiveVersion: closure.archiveVersion },
        },
      });

      return closure;
    });
  }
}
