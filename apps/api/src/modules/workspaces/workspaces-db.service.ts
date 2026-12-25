/**
 * Live PostgreSQL Workspace, Organisational Hierarchy (Cycle-Checked),
 * Personal QR Onboarding, Directory Records, Bounded Delegation & WS-05 Disassociation Service.
 */
import { Injectable, Inject, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import {
  canContinueDisassociatedPaTask,
  validateBoundedDelegation,
  type OperationalPermissionKey,
} from '@ev8nt/contracts';
import { PrismaService } from '../../prisma/prisma.service.js';
import { getSigningSecret } from '../../config/ev8nt-env.config.js';

@Injectable()
export class WorkspacesDbService {
  private readonly qrSecret = getSigningSecret('QR_SIGNING_SECRET');

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async createWorkspace(params: {
    ownerUserId: string;
    name: string;
    establishmentId?: string;
  }) {
    if (!params.name.trim()) throw new BadRequestException('WORKSPACE_NAME_REQUIRED');

    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          name: params.name.trim(),
          ownerUserId: params.ownerUserId,
          establishmentId: params.establishmentId ?? null,
        },
      });

      const ownerMembership = await tx.workspaceMembership.create({
        data: {
          workspaceId: workspace.id,
          userId: params.ownerUserId,
          contextualRoleType: 'partner',
          permissionsJson: [
            // Full canonical EV8NT owner OperationalPermissionKey set (@ev8nt/contracts)
            'workspace:view',
            'workspace:edit_profile',
            'workspace:manage_associations',
            'workspace:manage_billing_payer',
            'workspace:manage_succession',
            'directory:view_team',
            'directory:manage_team',
            'directory:manage_hierarchy',
            'directory:manage_roles_permissions',
            'directory:view_clients',
            'directory:manage_clients',
            'directory:view_vendors',
            'directory:manage_vendors',
            'marketplace_listing:edit_profile',
            'marketplace_listing:manage_services',
            'marketplace_listing:publish_hide',
            'marketplace_listing:respond_opportunities',
            'events:view',
            'events:create_draft',
            'events:activate_edit',
            'events:change_schedule',
            'events:cancel_archive',
            'events:manage_closure',
            'tasks:view_assigned',
            'tasks:view_all_scoped',
            'tasks:create_assign',
            'tasks:update_progress_evidence',
            'tasks:comment_media',
            'tasks:approve_return',
            'guests:acquire_import',
            'guests:view_directory',
            'guests:edit_directory',
            'guests:manage_reg_forms',
            'guests:issue_revoke_qr',
            'scanning:scan_entry_exit',
            'scanning:manual_checkin',
            'scanning:scan_gift',
            'scanning:override_duplicate_gift',
            'scanning:manage_event_wallet',
            'venue:view_layout',
            'venue:edit_layout_geometry',
            'venue:allocate_seats',
            'venue:publish_layout',
            'venue:control_guest_seat_reveal',
            'venue:manage_creative_gallery_artwork',
            'itinerary:manage_activities',
            'itinerary:record_activity_attendance',
            'travel:manage_segments_pnr',
            'travel:verify_docs_visa',
            'travel:publish_guest_tickets',
            'accommodation:manage_blocks_allocation',
            'accommodation:release_room_numbers',
            'transport:manage_vehicles_drivers',
            'transport:driver_manifest_view',
            'bulk_ops:execute_bulk_imports',
            'procurement:manage_vendor_reqs',
            'procurement:upload_external_docs_status',
            'inventory:manage_stock',
            'artists:manage_engagements',
            'hospitality:configure_menu',
            'hospitality:fulfil_orders',
            'governance:manage_licences',
            'governance:manage_incidents',
            'governance:manage_surveys',
            'communication:inbuilt_chat',
            'communication:connect_whatsapp',
            'communication:connect_email',
            'communication:create_send_campaigns',
            'reports:view',
            'reports:export',
          ],
          accessState: 'active',
          activatedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: params.ownerUserId,
          domain: 'workspace',
          action: 'WORKSPACE_CREATED',
          entityType: 'Workspace',
          entityId: workspace.id,
          metadata: { establishmentId: params.establishmentId ?? null },
        },
      });

      return { workspace, ownerMembership };
    });
  }

  /**
   * ID-02 Universal Personal Operational QR Verification & Onboarding:
   * Verifies cryptographic signature on `ev8nt://u/...`, locates user in PostgreSQL,
   * and creates DirectoryRecord + WorkspaceMembership (pending_classification or active).
   */
  verifyPersonalOperationalQr(qrUri: string): { userId: string; nonce: string } {
    if (!qrUri.startsWith('ev8nt://u/')) throw new BadRequestException('INVALID_PERSONAL_QR_FORMAT');
    const decoded = Buffer.from(qrUri.slice('ev8nt://u/'.length), 'base64url').toString('utf8');
    const parts = decoded.split(':');
    if (parts.length !== 4 || parts[0] !== 'U_OP') {
      throw new BadRequestException('MALFORMED_PERSONAL_QR_PAYLOAD');
    }
    const [, userId, nonce, providedSig] = parts;
    if (!userId || !nonce || !providedSig) {
      throw new BadRequestException('MALFORMED_PERSONAL_QR_PAYLOAD');
    }
    const expectedSig = createHmac('sha256', this.qrSecret)
      .update(`U_OP:${userId}:${nonce}`)
      .digest('base64url')
      .slice(0, 22);
    if (providedSig !== expectedSig) {
      throw new ForbiddenException('PERSONAL_QR_SIGNATURE_INVALID');
    }
    return { userId, nonce };
  }

  async onboardMemberViaPersonalQr(params: {
    workspaceId: string;
    actorUserId: string;
    personalQrUri: string;
    contextualRoleType: 'partner' | 'client' | 'vendor' | 'team';
    permissions: OperationalPermissionKey[];
    reportingManagerMembershipId?: string;
    scopedEventIds?: string[];
  }) {
    const { userId, nonce } = this.verifyPersonalOperationalQr(params.personalQrUri);

    const targetUser = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser || targetUser.personalQrNonce !== nonce) {
      throw new NotFoundException('PERSONAL_QR_USER_MISMATCH');
    }

    // Bounded Delegation check: actor cannot grant permissions they do not possess
    const actorMembership = await this.prisma.workspaceMembership.findUnique({
      where: { workspaceId_userId: { workspaceId: params.workspaceId, userId: params.actorUserId } },
    });
    if (!actorMembership || actorMembership.accessState !== 'active') {
      throw new ForbiddenException('ACTOR_MEMBERSHIP_INACTIVE');
    }
    const actorPerms = (actorMembership.permissionsJson as OperationalPermissionKey[]) ?? [];
    const delegationCheck = validateBoundedDelegation(new Set(actorPerms), params.permissions);
    if (!delegationCheck.valid) {
      throw new ForbiddenException(`EXCEEDS_DELEGATOR_SCOPE:${delegationCheck.exceeded.join(',')}`);
    }

    // Check cycle before attaching reporting manager
    if (params.reportingManagerMembershipId) {
      await this.assertNoHierarchyCycle(params.workspaceId, null, params.reportingManagerMembershipId);
    }

    return this.prisma.$transaction(async (tx) => {
      const membership = await tx.workspaceMembership.upsert({
        where: { workspaceId_userId: { workspaceId: params.workspaceId, userId: targetUser.id } },
        update: {
          contextualRoleType: params.contextualRoleType,
          permissionsJson: params.permissions,
          ...(params.scopedEventIds ? { scopedEventIdsJson: params.scopedEventIds } : {}),
          reportingManagerMembershipId: params.reportingManagerMembershipId ?? null,
          accessState: 'active',
          activatedAt: new Date(),
        },
        create: {
          workspaceId: params.workspaceId,
          userId: targetUser.id,
          contextualRoleType: params.contextualRoleType,
          permissionsJson: params.permissions,
          ...(params.scopedEventIds ? { scopedEventIdsJson: params.scopedEventIds } : {}),
          reportingManagerMembershipId: params.reportingManagerMembershipId ?? null,
          accessState: 'active',
          activatedAt: new Date(),
        },
      });

      const directoryType =
        params.contextualRoleType === 'client'
          ? 'client'
          : params.contextualRoleType === 'vendor'
            ? 'vendor'
            : 'team';

      await tx.directoryRecord.create({
        data: {
          workspaceId: params.workspaceId,
          recordType: directoryType,
          linkedUserId: targetUser.id,
          accessState: 'active',
          displayName: targetUser.fullName,
          mobileE164: targetUser.mobileE164,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: params.actorUserId,
          domain: 'workspace',
          action: 'MEMBER_ONBOARDED_VIA_QR',
          entityType: 'WorkspaceMembership',
          entityId: membership.id,
          metadata: { targetUserId: targetUser.id, role: params.contextualRoleType },
        },
      });

      return membership;
    });
  }

  /** Cycle-checked reporting line update (prevents A -> B -> A infinite hierarchies) */
  async updateReportingManager(workspaceId: string, membershipId: string, managerMembershipId: string | null) {
    if (managerMembershipId) {
      await this.assertNoHierarchyCycle(workspaceId, membershipId, managerMembershipId);
    }
    return this.prisma.workspaceMembership.update({
      where: { id: membershipId },
      data: { reportingManagerMembershipId: managerMembershipId },
    });
  }

  private async assertNoHierarchyCycle(
    workspaceId: string,
    childMembershipId: string | null,
    proposedManagerId: string,
  ) {
    if (childMembershipId && childMembershipId === proposedManagerId) {
      throw new BadRequestException('HIERARCHY_SELF_CYCLE_FORBIDDEN');
    }
    const members = await this.prisma.workspaceMembership.findMany({
      where: { workspaceId },
      select: { id: true, reportingManagerMembershipId: true },
    });
    const managerById = new Map(members.map((m) => [m.id, m.reportingManagerMembershipId]));
    if (!managerById.has(proposedManagerId)) {
      throw new NotFoundException('REPORTING_MANAGER_NOT_IN_WORKSPACE');
    }

    const visited = new Set<string>();
    let cursor: string | null | undefined = proposedManagerId;
    while (cursor) {
      if (childMembershipId && cursor === childMembershipId) {
        throw new BadRequestException('HIERARCHY_CYCLE_DETECTED');
      }
      if (visited.has(cursor)) {
        throw new BadRequestException('HIERARCHY_CYCLE_DETECTED');
      }
      visited.add(cursor);
      cursor = managerById.get(cursor);
    }
  }

  /**
   * WS-05 Earlier-of-Two Disassociation Governance:
   * Evaluates min(PA_expiry, PS_expiry) from live PostgreSQL entitlements.
   * When disassociated, retains historical task/audit ownership while revoking live operational access.
   */
  async evaluateAndEnforceDisassociation(params: {
    workspaceId: string;
    beneficiaryUserId: string;
    paidAssociationId: string;
    actorUserId: string;
  }) {
    const [pa, ps] = await Promise.all([
      this.prisma.paidAssociation.findUnique({ where: { id: params.paidAssociationId } }),
      this.prisma.primarySubscription.findFirst({
        where: { beneficiaryUserId: params.beneficiaryUserId, status: 'active' },
        orderBy: { expiresAt: 'desc' },
      }),
    ]);
    if (!pa) throw new NotFoundException('PAID_ASSOCIATION_NOT_FOUND');

    const now = new Date();
    const psActive = Boolean(ps && ps.expiresAt.getTime() > now.getTime());
    const retainedTask = pa.retainedTaskId
      ? await this.prisma.task.findUnique({ where: { id: pa.retainedTaskId } })
      : null;

    const effective = canContinueDisassociatedPaTask({
      now,
      psActive,
      paExpiresAt: pa.expiresAt,
      taskExplicitlyRetained: Boolean(pa.retainedTaskId),
      taskCompleted: retainedTask?.status === 'approved',
    });

    if (!effective.allowed) {
      await this.prisma.$transaction(async (tx) => {
        await tx.paidAssociation.update({
          where: { id: pa.id },
          data: { status: 'disassociated' },
        });
        await tx.workspaceMembership.updateMany({
          where: { workspaceId: params.workspaceId, userId: params.beneficiaryUserId },
          data: { accessState: 'inactive' },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: params.actorUserId,
            domain: 'workspace',
            action: 'WS05_DISASSOCIATION_ENFORCED',
            entityType: 'PaidAssociation',
            entityId: pa.id,
            metadata: { reason: effective.reason, paExpiresAt: pa.expiresAt.toISOString() },
          },
        });
      });
    }

    return effective;
  }

  listUserWorkspaces(userId?: string) {
    return this.prisma.workspace.findMany({
      where: userId ? { OR: [{ ownerUserId: userId }, { memberships: { some: { userId } } }] } : undefined,
      include: {
        memberships: { include: { user: true } },
        directoryRecords: true,
        events: {
          include: { wallet: true, tasks: { orderBy: { createdAt: 'desc' } } },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  listDirectory(workspaceId: string, recordType?: 'team' | 'client' | 'vendor') {
    return this.prisma.directoryRecord.findMany({
      where: { workspaceId, ...(recordType ? { recordType } : {}) },
      orderBy: { createdAt: 'desc' },
    });
  }

  addDirectoryRecord(params: {
    workspaceId: string;
    recordType: 'team' | 'client' | 'vendor';
    displayName: string;
    mobileE164: string;
    designation?: string;
    accessState?: 'info_only' | 'pending_classification' | 'active';
  }) {
    return this.prisma.directoryRecord.create({
      data: {
        workspaceId: params.workspaceId,
        recordType: params.recordType,
        displayName: params.displayName.trim(),
        mobileE164: params.mobileE164.replace(/\s+/g, ''),
        designation: params.designation ?? null,
        accessState: params.accessState ?? 'info_only',
      },
    });
  }

  listMembers(workspaceId: string) {
    return this.prisma.workspaceMembership.findMany({
      where: { workspaceId },
      include: { user: true },
      orderBy: { activatedAt: 'desc' },
    });
  }
}
