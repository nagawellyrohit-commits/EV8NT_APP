import { Controller, Get } from '@nestjs/common';
import { EV8NT_NAVIGATION, EV8NT_PALETTES } from '@ev8nt/design-tokens';
import { PublicRoute } from '../common/guards/operational-permission.guard.js';

@PublicRoute()
@Controller('v1/health')
export class HealthController {
  @Get()
  getHealth() {
    return {
      status: 'ok',
      service: 'ev8nt-api',
      version: '2.0.0',
      region: process.env.AWS_REGION ?? 'ap-south-1',
      navigation: {
        marketplaceTabs: EV8NT_NAVIGATION.marketplaceTabs.map((t) => t.label),
        workspaceTabs: EV8NT_NAVIGATION.workspaceTabs.map((t) => t.label),
      },
      defaultPalette: EV8NT_PALETTES.control.light.accent,
    };
  }
}
