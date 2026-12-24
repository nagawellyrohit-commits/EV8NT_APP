import { Body, Controller, Get, Inject, Param, Post, Query } from '@nestjs/common';
import { CommsDbService } from './comms-db.service.js';

@Controller('v1')
export class CommsController {
  constructor(@Inject(CommsDbService) private readonly commsDb: CommsDbService) {}

  @Get('chat/threads')
  listThreads(@Query('contextType') contextType?: string, @Query('contextId') contextId?: string) {
    return this.commsDb.listChatThreads(contextType, contextId);
  }

  @Get('chat/threads/:threadId/messages')
  listMessages(@Param('threadId') threadId: string) {
    return this.commsDb.listThreadMessages(threadId);
  }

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
    },
  ) {
    return this.commsDb.connectBusinessChannel(body);
  }

  @Post('media/moderate')
  moderateMedia(
    @Body()
    body: {
      ownerWorkspaceId?: string;
      s3Bucket: string;
      s3Key: string;
      mimeType: string;
      visibility: 'public' | 'private';
      malwareClean: boolean;
      moderationSafe: boolean;
    },
  ) {
    return this.commsDb.registerAndModerateMedia(body);
  }

  @Post('ask-ev8nt/query')
  askEv8nt(
    @Body() body: { callerUserId: string; workspaceId?: string; eventId?: string; question: string },
  ) {
    return this.commsDb.askEv8ntReadOnly(body);
  }
}
