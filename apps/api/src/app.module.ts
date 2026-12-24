import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { OperationalPermissionGuard } from './common/guards/operational-permission.guard.js';
import {
  BillingController,
  HealthController,
  MarketplaceController,
  ReportsController,
} from './modules/core.controllers.js';
import { EventsOperationsService } from './modules/events/events.service.js';
import { ScanningAndWalletService } from './modules/scanning/scanning.service.js';

@Module({
  controllers: [HealthController, MarketplaceController, BillingController, ReportsController],
  providers: [
    EventsOperationsService,
    ScanningAndWalletService,
    {
      provide: APP_GUARD,
      useClass: OperationalPermissionGuard,
    },
  ],
})
export class AppModule {}
