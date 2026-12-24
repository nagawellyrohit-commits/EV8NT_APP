import { Body, Controller, Get, Headers, HttpException, Post, Query } from '@nestjs/common';
import {
  calculateEventGuestCheckinBilling,
  calculatePaidAssociationCharge,
  calculatePrimarySubscriptionCharge,
  DEFAULT_COMMERCIAL_TARIFF,
  formatPr01Display,
} from '@ev8nt/contracts';
import { CANONICAL_REPORTS, REPORT_HUBS, getReportsForRoleFamily, type ReportRoleFamily } from '@ev8nt/report-specs';
import { EV8NT_NAVIGATION, EV8NT_PALETTES } from '@ev8nt/design-tokens';
import { RazorpaySandboxUpiAdapter } from '../integrations/adapters.js';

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

@Controller('v1/marketplace')
export class MarketplaceController {
  /**
   * Public Marketplace Home (NAV-01 / BC01):
   * Accessible without mandatory login. Never labeled "Marketplace" on public Home.
   * Zero paid ranking, zero native ratings/reviews; PR01 single Above ₹X minimum value.
   */
  @Get('home')
  getPublicHome(@Query('city') city = 'Mumbai') {
    return {
      surface: 'Home',
      city,
      requiresLogin: false,
      navigation: EV8NT_NAVIGATION.marketplaceTabs,
      categories: [
        { slug: 'venues', name: 'Venues', pricingBasis: 'Event', icon: 'Building2' },
        { slug: 'photography', name: 'Photography', pricingBasis: 'Day', icon: 'Camera' },
        { slug: 'artists', name: 'Artists', pricingBasis: 'Performance', icon: 'Music2' },
        { slug: 'decor', name: 'Décor', pricingBasis: 'Event', icon: 'Flower2' },
      ],
      rankingPolicy: 'ORGANIC_OBJECTIVE_CREDENTIALS_ONLY',
      nativeRatingsSupported: false,
      pr01SampleFormat: formatPr01Display(500000, 'Event'),
    };
  }

  /**
   * ENQ-04 / ENQ-05 Visitor Count-Only Masking Rule:
   * Unpaid visitors see response/conversation counts only — never respondent identity or chat content.
   */
  @Get('enquiries/summary')
  getEnquirySummary(@Headers('x-ev8nt-ps-active') psActiveHeader?: string) {
    const psActive = psActiveHeader === 'true';
    return {
      psActive,
      respondentIdentityDisclosed: psActive,
      items: [
        {
          requirementId: 'req-demo-001',
          status: 'open',
          responseCount: 6,
          activeConversationCount: 3,
          respondents: psActive ? [{ establishmentName: 'Verified Subscriber View Enabled' }] : null,
          upgradePrompt: psActive
            ? null
            : 'Activate Annual Primary Subscription (₹3,600 + 18% GST) to view respondent identities and private chat.',
        },
      ],
    };
  }
}

@Controller('v1/billing')
export class BillingController {
  private readonly upiAdapter = new RazorpaySandboxUpiAdapter();

  @Get('tariffs')
  getCurrentTariffs() {
    return {
      primarySubscription: calculatePrimarySubscriptionCharge(DEFAULT_COMMERCIAL_TARIFF),
      paidAssociationOneMonth: calculatePaidAssociationCharge(1, DEFAULT_COMMERCIAL_TARIFF),
      guestCheckinRule: {
        freeThreshold: DEFAULT_COMMERCIAL_TARIFF.guestFreeThreshold,
        perAdditionalDistinctGuestInr: DEFAULT_COMMERCIAL_TARIFF.guestPerCheckinBaseInr,
        gstRate: DEFAULT_COMMERCIAL_TARIFF.guestGstRate,
        sacCode: DEFAULT_COMMERCIAL_TARIFF.guestSacCode,
      },
    };
  }

  /**
   * LBS-R04 Mandatory Consent-Before-Payment Gate:
   * Rejects payable UPI QR generation with HTTP 451 if personal acceptance of current terms is missing.
   */
  @Post('upi/intent')
  async createUpiIntent(
    @Body()
    body: {
      chargeType: 'PS' | 'PA';
      months?: number;
      personalConsentVersionIds?: string[];
      idempotencyKey?: string;
    },
  ) {
    if (!body.personalConsentVersionIds || body.personalConsentVersionIds.length === 0) {
      throw new HttpException(
        {
          error: {
            code: 'CONSENT_REQUIRED',
            message: 'Personal affirmative acceptance of current Terms, AUP and Privacy Notice is mandatory before generating a payable UPI QR (LBS-R04).',
          },
        },
        451,
      );
    }

    const breakdown =
      body.chargeType === 'PS'
        ? calculatePrimarySubscriptionCharge(DEFAULT_COMMERCIAL_TARIFF)
        : calculatePaidAssociationCharge(body.months ?? 1, DEFAULT_COMMERCIAL_TARIFF);

    const intentId = body.idempotencyKey ?? `upi_${Date.now()}`;
    const qr = await this.upiAdapter.createDynamicUpiQr({
      intentId,
      amountPaise: Math.round(breakdown.grossInr * 100),
      description: body.chargeType === 'PS' ? 'EV8NT Annual Primary Subscription' : `EV8NT Paid Association (${body.months ?? 1} mo)`,
      expiresInSeconds: 600,
    });

    return {
      intentId,
      chargeType: body.chargeType,
      breakdown,
      paymentMethod: 'UPI_QR_ONLY',
      provider: this.upiAdapter.providerName,
      qr,
    };
  }

  @Post('event-wallet/preview')
  previewEventWallet(@Body() body: { confirmedDistinctMainCheckins: number; depositBalanceInr: number }) {
    return calculateEventGuestCheckinBilling({
      confirmedDistinctMainCheckins: body.confirmedDistinctMainCheckins,
      depositBalanceInr: body.depositBalanceInr,
    });
  }
}

@Controller('v1/reports')
export class ReportsController {
  @Get('catalogue')
  getCatalogue(@Query('roleFamily') roleFamily?: ReportRoleFamily) {
    const items = roleFamily ? getReportsForRoleFamily(roleFamily) : CANONICAL_REPORTS;
    return {
      totalCanonicalReports: CANONICAL_REPORTS.length,
      totalHubs: REPORT_HUBS.length,
      filteredCount: items.length,
      reports: items,
    };
  }
}
