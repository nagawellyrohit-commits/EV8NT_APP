import { Body, Controller, Get, Headers, Inject, Post } from '@nestjs/common';
import { PublicRoute, RequireAuth } from '../../common/guards/operational-permission.guard.js';
import { AuthDbService } from './auth-db.service.js';

@Controller('v1/auth')
export class AuthController {
  constructor(@Inject(AuthDbService) private readonly authDb: AuthDbService) {}

  @PublicRoute()
  @Post('otp/request')
  requestOtp(
    @Body() body: { mobileE164: string; purpose?: 'login' | 'register' | 'enquiry' | 'succession' | 'reassignment' },
  ) {
    return this.authDb.requestOtp(body.mobileE164, body.purpose ?? 'login');
  }

  @PublicRoute()
  @Post('otp/verify')
  verifyOtp(@Body() body: { challengeId: string; mobileE164: string; otpCode: string; fullName?: string }) {
    return this.authDb.verifyOtpAndIssueSession(body);
  }

  @RequireAuth()
  @Get('me')
  getMe(@Headers('authorization') authHeader?: string) {
    return this.authDb.getProfileByAccessToken(authHeader);
  }

  @PublicRoute()
  @Post('refresh')
  refresh(@Body() body: { refreshToken: string }) {
    return this.authDb.refreshSession(body.refreshToken);
  }

  @RequireAuth()
  @Post('logout')
  logout(@Body() body: { sessionId: string }) {
    return this.authDb.logoutSession(body.sessionId);
  }
}
