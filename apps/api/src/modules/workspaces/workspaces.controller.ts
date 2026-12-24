import { Body, Controller, Inject, Param, Patch, Post } from '@nestjs/common';
import type { OperationalPermissionKey } from '@ev8nt/contracts';
import { WorkspacesDbService } from './workspaces-db.service.js';

@Controller('v1/workspaces')
export class WorkspacesController {
  constructor(@Inject(WorkspacesDbService) private readonly workspacesDb: WorkspacesDbService) {}

  @Post()
  createWorkspace(@Body() body: { ownerUserId: string; name: string; establishmentId?: string }) {
    return this.workspacesDb.createWorkspace(body);
  }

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

  @Patch(':workspaceId/members/:membershipId/manager')
  updateReportingManager(
    @Param('workspaceId') workspaceId: string,
    @Param('membershipId') membershipId: string,
    @Body() body: { managerMembershipId: string | null },
  ) {
    return this.workspacesDb.updateReportingManager(workspaceId, membershipId, body.managerMembershipId);
  }

  @Post(':workspaceId/disassociate')
  enforceDisassociation(
    @Param('workspaceId') workspaceId: string,
    @Body() body: { beneficiaryUserId: string; paidAssociationId: string; actorUserId: string },
  ) {
    return this.workspacesDb.evaluateAndEnforceDisassociation({ workspaceId, ...body });
  }
}
