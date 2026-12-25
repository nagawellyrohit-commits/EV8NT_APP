import { Body, Controller, Get, Inject, Param, Patch, Post } from '@nestjs/common';
import { RequireAuth, RequireOperationalPermission } from '../../common/guards/operational-permission.guard.js';
import { ExtendedOpsDbService } from './extended-ops-db.service.js';

@RequireAuth()
@Controller('v1/ops')
export class ExtendedOpsController {
  constructor(@Inject(ExtendedOpsDbService) private readonly extendedOps: ExtendedOpsDbService) {}

  @RequireOperationalPermission('procurement:manage_vendor_reqs')
  @Get('events/:eventId')
  getEventExtendedOps(@Param('eventId') eventId: string) {
    return this.extendedOps.getEventExtendedOpsSummary(eventId);
  }

  @RequireOperationalPermission('procurement:manage_vendor_reqs')
  @Post('events/:eventId/vendor-requirements')
  createVendorReq(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      workspaceId: string;
      vendorUserId?: string;
      vendorName: string;
      category: string;
      title: string;
      externalDocS3Key?: string;
      informationalDocState?: 'none' | 'approve' | 'negotiate' | 'disapprove';
      recordedAmountInr?: number;
      dueAt: string;
    },
  ) {
    return this.extendedOps.createVendorRequirement({ eventId, ...body, dueAt: new Date(body.dueAt) });
  }

  @RequireOperationalPermission('procurement:upload_external_docs_status')
  @Patch('vendor-requirements/:requirementId/delivery')
  updateVendorDelivery(
    @Param('requirementId') requirementId: string,
    @Body() body: { deliveryStatus: 'assigned' | 'delivered' | 'accepted' | 'issue'; evidenceMediaId?: string },
  ) {
    return this.extendedOps.updateVendorDelivery({ requirementId, ...body });
  }

  @RequireOperationalPermission('inventory:manage_stock')
  @Post('inventory')
  createInventory(
    @Body()
    body: {
      workspaceId: string;
      eventId?: string;
      name: string;
      category: string;
      unit: string;
      station?: string;
      openingQty: number;
    },
  ) {
    return this.extendedOps.createInventoryItem(body);
  }

  @RequireOperationalPermission('inventory:manage_stock')
  @Post('inventory/:itemId/movements')
  recordMovement(
    @Param('itemId') itemId: string,
    @Body()
    body: {
      movementType: 'reserve' | 'dispatch' | 'receive' | 'issue' | 'consume' | 'return_reusable' | 'damaged' | 'missing';
      quantity: number;
      vendorUserId?: string;
      physicalCount?: number;
      notes?: string;
    },
  ) {
    return this.extendedOps.recordInventoryMovement({ itemId, ...body });
  }

  @RequireOperationalPermission('artists:manage_engagements')
  @Post('events/:eventId/artists')
  createArtist(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      activityId?: string;
      artistName: string;
      coordinatorUserId: string;
      riderReady?: boolean;
      techReady?: boolean;
      hospitalityReady?: boolean;
      rehearsalDone?: boolean;
      deliverables?: Array<{ name: string; version: string; ready: boolean }>;
    },
  ) {
    return this.extendedOps.createArtistEngagement({ eventId, ...body });
  }

  @RequireOperationalPermission('hospitality:configure_menu')
  @Post('events/:eventId/hospitality')
  createHospitalityOrder(
    @Param('eventId') eventId: string,
    @Body()
    body: {
      mealSessionName: string;
      station: string;
      eventRegistrationId?: string;
      menuItem?: string;
      dietaryPreference?: string;
      orderStatus?: 'allocated' | 'received' | 'preparing' | 'served' | 'cancelled';
      serviceException?: string;
    },
  ) {
    return this.extendedOps.createHospitalityMealOrder({ eventId, ...body });
  }
}
