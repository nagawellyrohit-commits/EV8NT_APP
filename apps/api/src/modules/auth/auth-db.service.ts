/**
 * Live PostgreSQL Auth, Mobile-Keyed Universal Identity & Signed Personal QR Service (ID-01 / ID-02)
 */
import { Injectable, Inject, Optional, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Msg91SandboxOtpAdapter, type OtpDispatchAdapter } from '../../integrations/adapters.js';
import { EV8NT_ADAPTER_TOKENS } from '../../integrations/integrations.module.js';
import { Ev8ntCacheService } from '../../integrations/ev8nt-cache.service.js';
import { getSigningSecret } from '../../config/ev8nt-env.config.js';

export function isDevTestingMode(): boolean {
  return process.env.NODE_ENV !== 'production' && process.env.EV8NT_DEV_TESTING_MODE === 'true';
}

@Injectable()
export class AuthDbService {
  private readonly jwtSecret = getSigningSecret('JWT_ACCESS_SECRET');
  private readonly qrSecret = getSigningSecret('QR_SIGNING_SECRET');
  private readonly otpAdapter: OtpDispatchAdapter;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Optional() @Inject(EV8NT_ADAPTER_TOKENS.OTP) otpAdapter?: OtpDispatchAdapter,
    @Optional() @Inject(Ev8ntCacheService) private readonly cache?: Ev8ntCacheService,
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
    const devMode = isDevTestingMode();
    if (!devMode && this.cache) {
      const allowed = await this.cache.checkAndAcquireCooldown(`otp:cd:${normalized}:${purpose}`, 30);
      if (!allowed) {
        throw new BadRequestException('OTP_COOLDOWN_ACTIVE_WAIT_30S');
      }
    }
    const otpCode = devMode ? (process.env.EV8NT_DEV_UNIVERSAL_OTP?.trim() || '1234') : String(randomInt(100000, 999999));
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
      devTestingMode: devMode,
      // Returned ONLY in non-production sandbox tests; NEVER returned in production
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

    const devUniversalOtp = process.env.EV8NT_DEV_UNIVERSAL_OTP?.trim() || '1234';
    const devUniversalOtpAccepted = isDevTestingMode() && params.otpCode.trim() === devUniversalOtp;
    const expected = Buffer.from(challenge.otpHash, 'hex');
    const actual = Buffer.from(this.hashSecret(`${normalized}:${params.otpCode.trim()}`), 'hex');
    if (!devUniversalOtpAccepted && (expected.length !== actual.length || !timingSafeEqual(expected, actual))) {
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

  /** Verifies HMAC-signed access token and checks live session revocation state */
  async getProfileByAccessToken(authHeader?: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('MISSING_BEARER_TOKEN');
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const [payloadB64, providedSig] = token.split('.');
    if (!payloadB64 || !providedSig) {
      throw new UnauthorizedException('MALFORMED_ACCESS_TOKEN');
    }
    const expectedSig = createHmac('sha256', this.jwtSecret).update(payloadB64).digest('base64url');
    if (expectedSig !== providedSig) {
      throw new UnauthorizedException('INVALID_ACCESS_TOKEN_SIGNATURE');
    }
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub: string;
      sid: string;
      exp: number;
    };
    if (payload.exp < Date.now()) {
      throw new UnauthorizedException('ACCESS_TOKEN_EXPIRED');
    }
    const session = await this.prisma.session.findUnique({
      where: { id: payload.sid },
      include: { user: true },
    });
    if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('SESSION_REVOKED_OR_EXPIRED');
    }
    const activePs = await this.prisma.primarySubscription.findFirst({
      where: { beneficiaryUserId: session.userId, status: 'active', expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: 'desc' },
    });
    return {
      user: session.user,
      sessionId: session.id,
      activePrimarySubscription: activePs,
      personalOperationalQr: this.signPersonalOperationalQr(session.user.id, session.user.personalQrNonce),
    };
  }

  async refreshSession(refreshToken: string) {
    if (!refreshToken) throw new UnauthorizedException('REFRESH_TOKEN_REQUIRED');
    const hash = this.hashSecret(refreshToken);
    const session = await this.prisma.session.findFirst({
      where: { refreshTokenHash: hash, revokedAt: null },
      include: { user: true },
    });
    if (!session || session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('INVALID_OR_EXPIRED_REFRESH_TOKEN');
    }
    const accessPayload = Buffer.from(
      JSON.stringify({ sub: session.userId, sid: session.id, exp: Date.now() + 15 * 60 * 1000 }),
    ).toString('base64url');
    const accessSig = createHmac('sha256', this.jwtSecret).update(accessPayload).digest('base64url');
    return {
      sessionId: session.id,
      accessToken: `${accessPayload}.${accessSig}`,
      expiresInSeconds: 900,
    };
  }

  async logoutSession(sessionId: string) {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true, sessionId };
  }
}
