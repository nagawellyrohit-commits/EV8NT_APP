import { Body, Controller, Inject, Post } from '@nestjs/common';
import { AuthDbService } from './auth-db.service.js';

@Controller('v1/auth')
export class AuthController {
  constructor(@Inject(AuthDbService) private readonly authDb: AuthDbService) {}

  @Post('otp/request')
  requestOtp(
    @Body() body: { mobileE164: string; purpose?: 'login' | 'register' | 'enquiry' | 'succession' | 'reassignment' },
  ) {
    return this.authDb.requestOtp(body.mobileE164, body.purpose ?? 'login');
  }

  @Post('otp/verify')
  verifyOtp(@Body() body: { challengeId: string; mobileE164: string; otpCode: string; fullName?: string }) {
    return this.authDb.verifyOtpAndIssueSession(body);
  }
}
