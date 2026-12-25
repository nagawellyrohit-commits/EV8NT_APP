import { Body, Controller, Get, Inject, Param, Patch, Post, Query } from '@nestjs/common';
import type { OperationalPermissionKey } from '@ev8nt/contracts';
import { RequireAuth, RequireOperationalPermission } from '../../common/guards/operational-permission.guard.js';
import { WorkspacesDbService } from './workspaces-db.service.js';

@Controller('v1/workspaces')
export class WorkspacesController {
  constructor(@Inject(WorkspacesDbService) private readonly workspacesDb: WorkspacesDbService) {}

  @RequireAuth()
  @Get()
  listWorkspaces(@Query('userId') userId?: string) {
    return this.workspacesDb.listUserWorkspaces(userId);
  }

  @RequireAuth()
  @RequireOperationalPermission('directory:view_team')
  @Get(':workspaceId/directory')
  listDirectory(@Param('workspaceId') workspaceId: string, @Query('recordType') recordType?: 'team' | 'client' | 'vendor') {
    return this.workspacesDb.listDirectory(workspaceId, recordType);
  }

  @RequireAuth()
  @RequireOperationalPermission('directory:manage_team')
  @Post(':workspaceId/directory')
  addDirectoryRecord(
    @Param('workspaceId') workspaceId: string,
    @Body()
    body: {
      recordType: 'team' | 'client' | 'vendor';
      displayName: string;
      mobileE164: string;
      designation?: string;
      accessState?: 'info_only' | 'pending_classification' | 'active';
    },
  ) {
    return this.workspacesDb.addDirectoryRecord({ workspaceId, ...body });
  }

  @RequireAuth()
  @RequireOperationalPermission('directory:view_team')
  @Get(':workspaceId/members')
  listMembers(@Param('workspaceId') workspaceId: string) {
    return this.workspacesDb.listMembers(workspaceId);
  }

  @RequireAuth()
  @Post()
  createWorkspace(@Body() body: { ownerUserId: string; name: string; establishmentId?: string }) {
    return this.workspacesDb.createWorkspace(body);
  }

  @RequireAuth()
  @RequireOperationalPermission('directory:manage_team')
  @Post(':workspaceId/members/onboard-qr')
  onboardMemberViaQr(
    @Param('workspaceId') workspaceId: string,
    @Body()
    body: {
      actorUserId: string;
      personalQrUri: string;
      contextualRoleType: 'partner' | 'client' | 'vendor' | 'team';
      permissions: OperationalPermissionKey[];
      reportingManagerMembershipId?: string;
      scopedEventIds?: string[];
    },
  ) {
    return this.workspacesDb.onboardMemberViaPersonalQr({ workspaceId, ...body });
  }

  @RequireAuth()
  @RequireOperationalPermission('directory:manage_hierarchy')
  @Patch(':workspaceId/members/:membershipId/manager')
  updateReportingManager(
    @Param('workspaceId') workspaceId: string,
    @Param('membershipId') membershipId: string,
    @Body() body: { managerMembershipId: string | null },
  ) {
    return this.workspacesDb.updateReportingManager(workspaceId, membershipId, body.managerMembershipId);
  }

  @RequireAuth()
  @RequireOperationalPermission('workspace:manage_associations')
  @Post(':workspaceId/disassociate')
  enforceDisassociation(
    @Param('workspaceId') workspaceId: string,
    @Body() body: { beneficiaryUserId: string; paidAssociationId: string; actorUserId: string },
  ) {
    return this.workspacesDb.evaluateAndEnforceDisassociation({ workspaceId, ...body });
  }
}
