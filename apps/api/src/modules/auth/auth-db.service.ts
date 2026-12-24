/**
 * Live PostgreSQL Auth, Mobile-Keyed Universal Identity & Signed Personal QR Service (ID-01 / ID-02)
 */
import { Injectable, Inject, Optional, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Msg91SandboxOtpAdapter, type OtpDispatchAdapter } from '../../integrations/adapters.js';

@Injectable()
export class AuthDbService {
  private readonly jwtSecret = process.env.JWT_ACCESS_SECRET ?? 'ev8nt_dev_jwt_secret_256bit';
  private readonly qrSecret = process.env.QR_SIGNING_SECRET ?? 'ev8nt_dev_qr_secret_256bit';
  private readonly otpAdapter: OtpDispatchAdapter;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional() otpAdapter?: OtpDispatchAdapter,
  ) {
    this.otpAdapter = otpAdapter ?? new Msg91SandboxOtpAdapter();
  }

  private hashSecret(val: string): string {
    return createHmac('sha256', this.jwtSecret).update(val).digest('hex');
  }

  async requestOtp(mobileE164: string, purpose: 'login' | 'register' | 'enquiry' | 'succession' | 'reassignment') {
    const normalized = mobileE164.replace(/\s+/g, '');
    if (!/^\+\d{10,15}$/.test(normalized)) {
      throw new BadRequestException('INVALID_E164_MOBILE');
    }
    const otpCode = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    const challenge = await this.prisma.otpChallenge.create({
      data: {
        mobileE164: normalized,
        otpHash: this.hashSecret(`${normalized}:${otpCode}`),
        purpose,
        expiresAt,
      },
    });

    const dispatch = await this.otpAdapter.sendOtp({ mobileE164: normalized, otpCode, purpose });
    return {
      challengeId: challenge.id,
      expiresAt: expiresAt.toISOString(),
      provider: this.otpAdapter.providerName,
      providerRef: dispatch.providerRef,
      // Returned ONLY in non-production sandbox tests for automated verification
      sandboxOtp: process.env.NODE_ENV === 'production' ? undefined : otpCode,
    };
  }

  /**
   * Verifies OTP, deduplicates single universal User ID by mobileE164, issues revocable Session,
   * and generates cryptographically signed Universal Personal Operational QR (U_OP).
   */
  async verifyOtpAndIssueSession(params: {
    challengeId: string;
    mobileE164: string;
    otpCode: string;
    fullName?: string;
  }) {
    const normalized = params.mobileE164.replace(/\s+/g, '');
    const challenge = await this.prisma.otpChallenge.findUnique({ where: { id: params.challengeId } });
    if (!challenge || challenge.mobileE164 !== normalized || challenge.verifiedAt) {
      throw new UnauthorizedException('INVALID_OTP_CHALLENGE');
    }
    if (challenge.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('OTP_EXPIRED');
    }
    if (challenge.attempts >= 5) {
      throw new UnauthorizedException('OTP_MAX_ATTEMPTS_EXCEEDED');
    }

    const expected = Buffer.from(challenge.otpHash, 'hex');
    const actual = Buffer.from(this.hashSecret(`${normalized}:${params.otpCode}`), 'hex');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      await this.prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('INVALID_OTP_CODE');
    }

    await this.prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { verifiedAt: new Date() },
    });

    // Mobile-keyed deduplication: always reuse existing natural-person User ID
    const user = await this.prisma.user.upsert({
      where: { mobileE164: normalized },
      update: {},
      create: {
        mobileE164: normalized,
        fullName: params.fullName?.trim() || 'EV8NT User',
        personalQrNonce: randomBytes(16).toString('hex'),
      },
    });

    const refreshToken = randomBytes(32).toString('hex');
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: this.hashSecret(refreshToken),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    const accessPayload = Buffer.from(
      JSON.stringify({ sub: user.id, sid: session.id, exp: Date.now() + 15 * 60 * 1000 }),
    ).toString('base64url');
    const accessSig = createHmac('sha256', this.jwtSecret).update(accessPayload).digest('base64url');

    return {
      user,
      sessionId: session.id,
      accessToken: `${accessPayload}.${accessSig}`,
      refreshToken,
      personalOperationalQr: this.signPersonalOperationalQr(user.id, user.personalQrNonce),
    };
  }

  signPersonalOperationalQr(userId: string, nonce: string): string {
    const body = `U_OP:${userId}:${nonce}`;
    const sig = createHmac('sha256', this.qrSecret).update(body).digest('base64url').slice(0, 22);
    return `ev8nt://u/${Buffer.from(`${body}:${sig}`).toString('base64url')}`;
  }
}
