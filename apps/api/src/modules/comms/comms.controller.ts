import { Body, Controller, Get, Inject, Param, Post, Query } from '@nestjs/common';
import { RequireAuth, RequireOperationalPermission } from '../../common/guards/operational-permission.guard.js';
import { CommsDbService } from './comms-db.service.js';

@Controller('v1')
export class CommsController {
  constructor(@Inject(CommsDbService) private readonly commsDb: CommsDbService) {}

  @RequireAuth()
  @RequireOperationalPermission('communication:inbuilt_chat')
  @Get('chat/threads')
  listThreads(@Query('contextType') contextType?: string, @Query('contextId') contextId?: string) {
    return this.commsDb.listChatThreads(contextType, contextId);
  }

  @RequireAuth()
  @RequireOperationalPermission('communication:inbuilt_chat')
  @Get('chat/threads/:threadId/messages')
  listMessages(@Param('threadId') threadId: string) {
    return this.commsDb.listThreadMessages(threadId);
  }

  @RequireAuth()
  @RequireOperationalPermission('communication:inbuilt_chat')
  @Post('chat/messages')
  postMessage(
    @Body()
    body: {
      contextType: 'marketplace_req' | 'relationship' | 'workspace' | 'event' | 'task';
      contextId: string;
      senderUserId: string;
      bodyText: string;
      mediaAssetId?: string;
      workspaceId?: string;
    },
  ) {
    return this.commsDb.postContextualMessage(body);
  }

  @RequireAuth()
  @RequireOperationalPermission('communication:connect_whatsapp')
  @Post('channels/connect')
  connectChannel(
    @Body()
    body: {
      ownerEstablishmentId: string;
      actorUserId: string;
      channelType: 'whatsapp' | 'email';
      provider: 'meta_embedded' | 'google_oauth' | 'microsoft_oauth' | 'ses_domain';
      senderIdentifier: string;
      encryptedCredentials: string;
      embeddedSignupCode?: string;
    },
  ) {
    return this.commsDb.connectBusinessChannel(body);
  }

  @RequireAuth()
  @Post('media/presign-upload')
  presignMediaUpload(
    @Body() body: { workspaceId?: string; fileName: string; mimeType: string; expiresInSeconds?: number },
  ) {
    return this.commsDb.createPresignedMediaUpload(body);
  }

  @RequireAuth()
  @Post('media/moderate')
  moderateMedia(
    @Body()
    body: {
      ownerWorkspaceId?: string;
      s3Bucket: string;
      s3Key: string;
      mimeType: string;
      visibility: 'public' | 'private';
      sampleBase64?: string;
      fileSizeBytes?: number;
      malwareClean?: boolean;
      moderationSafe?: boolean;
    },
  ) {
    return this.commsDb.registerAndModerateMedia(body);
  }

  @RequireAuth()
  @Post('notifications/push-token')
  registerPushToken(
    @Body() body: { userId: string; expoPushToken: string; platform?: 'android' | 'ios' | 'web' },
  ) {
    return this.commsDb.registerPushToken(body);
  }

  @RequireAuth()
  @Post('ask-ev8nt/query')
  askEv8nt(
    @Body() body: { callerUserId: string; workspaceId?: string; eventId?: string; question: string; narrativeSummary?: boolean },
  ) {
    return this.commsDb.askEv8ntReadOnly(body);
  }
}
