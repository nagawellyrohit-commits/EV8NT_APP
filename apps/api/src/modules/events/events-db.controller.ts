import { Body, Controller, Get, Inject, NotFoundException, Param, Patch, Post } from '@nestjs/common';
import type { VenueLayoutDocument } from '@ev8nt/venue-engine';
import { EventsDbService } from './events-db.service.js';

@Controller('v1')
export class EventsDbController {
  constructor(@Inject(EventsDbService) private readonly eventsDb: EventsDbService) {}

  @Get('dev/preview-context')
  getDevPreviewContext() {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException('ROUTE_NOT_FOUND');
    }
    return this.eventsDb.getDevPreviewContext();
  }

  @Post('events')
  createEvent(
    @Body()
    body: {
      creatorWorkspaceId: string;
      name: string;
      eventType: string;
      startsAt: string;
      endsAt: string;
      city?: string;
      venueName?: string;
      approxPax?: number;
      isOwnEvent?: boolean;
      depositBalancePaise?: number;
    },
  ) {
    return this.eventsDb.createEventWithWallet({
      ...body,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
    });
  }

  @Post('tasks')
  createTask(
    @Body()
    body: {
      workspaceId: string;
      eventId?: string;
      phase?: 'pre' | 'during' | 'post';
      category: string;
      title: string;
      description?: string;
      assignerUserId: string;
      primaryAssigneeUserId?: string;
      dueAt: string;
    },
  ) {
    return this.eventsDb.createTask({ ...body, dueAt: new Date(body.dueAt) });
  }

  @Patch('tasks/:taskId/progress')
  updateTaskProgress(
    @Param('taskId') taskId: string,
    @Body()
    body: {
      actorUserId: string;
      progressSteps: number;
      mediaEvidence?: { mediaAssetId: string; description?: string; realCapturedAt: string };
    },
  ) {
    return this.eventsDb.updateTaskProgressAndMedia({
      taskId,
      actorUserId: body.actorUserId,
      progressSteps: body.progressSteps,
      mediaEvidence: body.mediaEvidence
        ? { ...body.mediaEvidence, realCapturedAt: new Date(body.mediaEvidence.realCapturedAt) }
        : undefined,
    });
  }

  @Post('tasks/:taskId/decision')
  decideTaskApproval(
    @Param('taskId') taskId: string,
    @Body() body: { actorUserId: string; decision: 'approve' | 'return'; returnReason?: string },
  ) {
    return this.eventsDb.decideTaskApproval({ taskId, ...body });
  }

  @Post('events/:eventId/venue-layouts')
  saveVenueLayout(
    @Param('eventId') eventId: string,
    @Body() body: { spaceName: string; layout: VenueLayoutDocument; setAsOperationalSelected?: boolean },
  ) {
    return this.eventsDb.saveVenueLayoutVersion({ eventId, ...body });
  }

  @Get('venue-layouts/:layoutId/seating-export')
  exportSeating(@Param('layoutId') layoutId: string) {
    return this.eventsDb.exportSeatingFourColumnRows(layoutId);
  }

  @Post('events/:eventId/incidents')
  createIncident(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      reporterUserId?: string;
      severity: 'low' | 'medium' | 'high' | 'critical';
      locationDetails: string;
      summary: string;
    },
  ) {
    return this.eventsDb.createIncident({ eventId, ...body });
  }

  @Patch('incidents/:incidentId/resolve')
  resolveIncident(
    @Param('incidentId') incidentId: string,
    @Body() body: { responderUserId: string; status?: 'assigned' | 'escalated' | 'resolved' },
  ) {
    return this.eventsDb.resolveIncident(incidentId, body.responderUserId, body.status ?? 'resolved');
  }

  @Post('events/:eventId/close')
  closeEvent(
    @Param('eventId') eventId: string,
    @Body() body: { closedByUserId: string; exceptions?: string[] },
  ) {
    return this.eventsDb.closeEventWithArchive({ eventId, ...body });
  }
}
