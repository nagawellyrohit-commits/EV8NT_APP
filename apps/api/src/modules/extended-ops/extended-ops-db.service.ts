/**
 * Live PostgreSQL Extended Operations Service:
 * Vendor Requirements & Optional External Docs (OPS / E39-E42 / V01-V04),
 * Production Inventory Stock & Movements (INV / E43-E46),
 * Speaker & Artist Engagements (ART / E47-E48),
 * Hospitality & F&B Meals & Dietary Exceptions (HOS / E49-E51).
 */
import { Injectable, Inject, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ExtendedOpsDbService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /** OPS: Vendor requirement with optional external quotation doc & informational state only (zero EV8NT settlement) */
  async createVendorRequirement(params: {
    workspaceId: string;
    eventId: string;
    vendorUserId?: string;
    vendorName: string;
    category: string;
    title: string;
    externalDocS3Key?: string;
    informationalDocState?: 'none' | 'approve' | 'negotiate' | 'disapprove';
    recordedAmountInr?: number;
    dueAt: Date;
  }) {
    return this.prisma.vendorRequirement.create({
      data: {
        workspaceId: params.workspaceId,
        eventId: params.eventId,
        vendorUserId: params.vendorUserId ?? null,
        vendorName: params.vendorName,
        category: params.category,
        title: params.title,
        externalDocS3Key: params.externalDocS3Key ?? null,
        informationalDocState: params.informationalDocState ?? 'none',
        recordedAmountInr: params.recordedAmountInr ?? null,
        dueAt: params.dueAt,
      },
    });
  }

  async updateVendorDelivery(params: {
    requirementId: string;
    deliveryStatus: 'assigned' | 'delivered' | 'accepted' | 'issue';
    evidenceMediaId?: string;
  }) {
    return this.prisma.vendorRequirement.update({
      where: { id: params.requirementId },
      data: {
        deliveryStatus: params.deliveryStatus,
        ...(params.evidenceMediaId ? { evidenceMediaId: params.evidenceMediaId } : {}),
      },
    });
  }

  /** INV: Production Inventory Stock Ledger & Unit-Separated Movements (zero stock valuation) */
  async createInventoryItem(params: {
    workspaceId: string;
    eventId?: string;
    name: string;
    category: string;
    unit: string;
    station?: string;
    openingQty: number;
  }) {
    if (params.openingQty < 0) throw new BadRequestException('OPENING_QTY_NON_NEGATIVE');
    return this.prisma.inventoryItem.create({
      data: {
        workspaceId: params.workspaceId,
        eventId: params.eventId ?? null,
        name: params.name,
        category: params.category,
        unit: params.unit,
        station: params.station ?? null,
        openingQty: params.openingQty,
      },
    });
  }

  async recordInventoryMovement(params: {
    itemId: string;
    movementType: 'reserve' | 'dispatch' | 'receive' | 'issue' | 'consume' | 'return_reusable' | 'damaged' | 'missing';
    quantity: number;
    vendorUserId?: string;
    physicalCount?: number;
    notes?: string;
  }) {
    const item = await this.prisma.inventoryItem.findUnique({ where: { id: params.itemId } });
    if (!item) throw new NotFoundException('INVENTORY_ITEM_NOT_FOUND');
    if (params.quantity < 0) throw new BadRequestException('MOVEMENT_QTY_NON_NEGATIVE');

    return this.prisma.inventoryMovement.create({
      data: {
        itemId: params.itemId,
        movementType: params.movementType,
        quantity: params.quantity,
        vendorUserId: params.vendorUserId ?? null,
        physicalCount: params.physicalCount ?? null,
        notes: params.notes ?? null,
      },
    });
  }

  /** ART: Speaker & Artist Engagement Readiness */
  async createArtistEngagement(params: {
    eventId: string;
    activityId?: string;
    artistName: string;
    coordinatorUserId: string;
    riderReady?: boolean;
    techReady?: boolean;
    hospitalityReady?: boolean;
    rehearsalDone?: boolean;
    deliverables?: Array<{ name: string; version: string; ready: boolean }>;
  }) {
    return this.prisma.artistEngagement.create({
      data: {
        eventId: params.eventId,
        activityId: params.activityId ?? null,
        artistName: params.artistName,
        coordinatorUserId: params.coordinatorUserId,
        riderReady: Boolean(params.riderReady),
        techReady: Boolean(params.techReady),
        hospitalityReady: Boolean(params.hospitalityReady),
        rehearsalDone: Boolean(params.rehearsalDone),
        deliverablesJson: params.deliverables ?? [],
      },
    });
  }

  /** HOS: Meal Allocation, F&B Orders & Dietary Exceptions (external settlement only, no POS) */
  async createHospitalityMealOrder(params: {
    eventId: string;
    mealSessionName: string;
    station: string;
    eventRegistrationId?: string;
    menuItem?: string;
    dietaryPreference?: string;
    orderStatus?: 'allocated' | 'received' | 'preparing' | 'served' | 'cancelled';
    serviceException?: string;
  }) {
    return this.prisma.hospitalityMealOrder.create({
      data: {
        eventId: params.eventId,
        mealSessionName: params.mealSessionName,
        station: params.station,
        eventRegistrationId: params.eventRegistrationId ?? null,
        menuItem: params.menuItem ?? null,
        dietaryPreference: params.dietaryPreference ?? null,
        orderStatus: params.orderStatus ?? 'allocated',
        serviceException: params.serviceException ?? null,
      },
    });
  }

  async getEventExtendedOpsSummary(eventId: string) {
    const [vendorRequirements, inventoryItems, artists, hospitalityOrders] = await Promise.all([
      this.prisma.vendorRequirement.findMany({ where: { eventId }, orderBy: { dueAt: 'asc' } }),
      this.prisma.inventoryItem.findMany({ where: { eventId }, include: { movements: true }, orderBy: { createdAt: 'desc' } }),
      this.prisma.artistEngagement.findMany({ where: { eventId }, orderBy: { createdAt: 'desc' } }),
      this.prisma.hospitalityMealOrder.findMany({ where: { eventId }, orderBy: { createdAt: 'desc' } }),
    ]);
    return { vendorRequirements, inventoryItems, artists, hospitalityOrders };
  }
}
