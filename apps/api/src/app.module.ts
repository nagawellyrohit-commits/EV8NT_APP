import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { PrismaService } from './prisma/prisma.service.js';
import { Ev8ntExceptionFilter } from './common/filters/ev8nt-exception.filter.js';
import { OperationalPermissionGuard } from './common/guards/operational-permission.guard.js';
import { HealthController } from './modules/core.controllers.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { AuthDbService } from './modules/auth/auth-db.service.js';
import { LegalBillingController } from './modules/legal/legal-billing.controller.js';
import { LegalBillingDbService } from './modules/legal/legal-billing-db.service.js';
import { MarketplaceDbController } from './modules/marketplace/marketplace.controller.js';
import { MarketplaceDbService } from './modules/marketplace/marketplace-db.service.js';
import { OperationsController } from './modules/operations/operations.controller.js';
import { OperationsDbService } from './modules/operations/operations-db.service.js';
import { WorkspacesController } from './modules/workspaces/workspaces.controller.js';
import { WorkspacesDbService } from './modules/workspaces/workspaces-db.service.js';
import { CommsController } from './modules/comms/comms.controller.js';
import { CommsDbService } from './modules/comms/comms-db.service.js';
import { ProviderController } from './modules/provider/provider.controller.js';
import { ProviderDbService } from './modules/provider/provider-db.service.js';
import { ReportsDbController } from './modules/reports/reports.controller.js';
import { ReportsDbService } from './modules/reports/reports-db.service.js';
import { ReportExportService } from './modules/reports/report-export.service.js';
import { EventsDbController } from './modules/events/events-db.controller.js';
import { EventsDbService } from './modules/events/events-db.service.js';
import { MobilityController } from './modules/mobility/mobility.controller.js';
import { MobilityDbService } from './modules/mobility/mobility-db.service.js';
import { ExtendedOpsController } from './modules/extended-ops/extended-ops.controller.js';
import { ExtendedOpsDbService } from './modules/extended-ops/extended-ops-db.service.js';
import { CampaignsController } from './modules/campaigns/campaigns.controller.js';
import { CampaignsDbService } from './modules/campaigns/campaigns-db.service.js';
import { EventsOperationsService } from './modules/events/events.service.js';
import { ScanningAndWalletService } from './modules/scanning/scanning.service.js';
import { MobilityOperationsService } from './modules/mobility/mobility.service.js';

@Module({
  controllers: [
    HealthController,
    AuthController,
    LegalBillingController,
    MarketplaceDbController,
    OperationsController,
    WorkspacesController,
    CommsController,
    ProviderController,
    ReportsDbController,
    EventsDbController,
    MobilityController,
    ExtendedOpsController,
    CampaignsController,
  ],
  providers: [
    PrismaService,
    AuthDbService,
    LegalBillingDbService,
    MarketplaceDbService,
    OperationsDbService,
    WorkspacesDbService,
    CommsDbService,
    ProviderDbService,
    ReportsDbService,
    ReportExportService,
    EventsDbService,
    MobilityDbService,
    ExtendedOpsDbService,
    CampaignsDbService,
    EventsOperationsService,
    ScanningAndWalletService,
    MobilityOperationsService,
    {
      provide: APP_FILTER,
      useClass: Ev8ntExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: OperationalPermissionGuard,
    },
  ],
})
export class AppModule {}
