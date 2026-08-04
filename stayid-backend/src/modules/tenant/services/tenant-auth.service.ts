import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { createHash, randomInt } from 'crypto';
import { PrismaService } from '../../../database/prisma.service';
import { AuthService } from '../../auth/services/auth.service';
import { DeviceTrustService } from '../../auth/services/device-trust.service';
import {
  TenantInviteAcceptDto,
  TenantOtpRequestDto,
  TenantOtpVerifyDto,
  TenantPinLoginDto,
  TenantDeviceVerificationCompleteDto,
} from '../dto/tenant-auth.dto';
import { normalizePhoneDigits, phoneLookupVariants } from '../../../shared/phone/normalize';
import { isTenantAppPublished, tenantAppUnavailableMessage } from '../../../shared/tenant-app-config';

const OTP_TTL_MS = 10 * 60 * 1000;
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class TenantAuthService {
  private readonly logger = new Logger(TenantAuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly deviceTrust: DeviceTrustService,
  ) {}

  async requestOtp(dto: TenantOtpRequestDto) {
    const identity = await this.findIdentityByPhone(dto.phone);
    if (identity) {
      // Never honor OTP bypass codes in production (even if env leaked).
      const rawDevCode = process.env.NODE_ENV === 'production' ? undefined : process.env.TENANT_OTP_DEV_CODE;
      const code =
        rawDevCode && rawDevCode.length === 6 ? rawDevCode : String(randomInt(100000, 999999));
      const devCodeHint = process.env.NODE_ENV !== 'production' ? code : undefined;
      const codeHash = createHash('sha256').update(code).digest('hex');
      const phoneKey = normalizePhoneDigits(dto.phone);

      await this.prisma.tenantOtpChallenge.create({
        data: {
          phone: phoneKey,
          codeHash,
          expiresAt: new Date(Date.now() + OTP_TTL_MS),
        },
      });

      if (process.env.NODE_ENV !== 'production') {
        this.logger.log(`Tenant OTP for ${phoneKey}: ${code}`);
      }

      return {
        sent: true,
        expires_in_seconds: OTP_TTL_MS / 1000,
        ...(devCodeHint ? { dev_code: devCodeHint } : {}),
      };
    }

    return {
      sent: true,
      expires_in_seconds: OTP_TTL_MS / 1000,
    };
  }

  async verifyOtp(dto: TenantOtpVerifyDto, meta?: { userAgent?: string; ip?: string }) {
    const identity = await this.findIdentityByPhone(dto.phone);
    if (!identity) {
      throw new UnauthorizedException('Invalid phone number or verification code');
    }

    const phoneKey = normalizePhoneDigits(dto.phone);
    try {
      await this.consumeOtp(phoneKey, dto.code);
    } catch {
      throw new UnauthorizedException('Invalid phone number or verification code');
    }

    const authUser = await this.ensureTenantAuth(identity.userId, identity.phone, identity.email);

    if (dto.pin || dto.confirmPin) {
      if (!dto.pin || dto.pin !== dto.confirmPin) {
        throw new BadRequestException('PIN and confirmation do not match');
      }
      await this.setTenantPin(authUser.authUserId, dto.pin);
    }

    return this.loginTenantWithDeviceCheck(authUser, meta);
  }

  async completeDeviceVerificationLogin(
    dto: TenantDeviceVerificationCompleteDto,
    verificationId: string,
    meta?: { userAgent?: string; ip?: string },
  ) {
    const phoneKey = normalizePhoneDigits(dto.phone);
    const authUser = await this.prisma.usersAuth.findFirst({
      where: {
        phone: phoneKey,
        isActive: true,
        userRoles: { some: { role: { roleKey: 'TENANT' } } },
      },
    });
    if (!authUser) {
      throw new UnauthorizedException('Invalid phone or PIN');
    }

    const row = await this.prisma.deviceVerification.findUnique({
      where: { verificationId },
    });
    if (!row || row.authUserId !== authUser.authUserId) {
      throw new NotFoundException('Verification not found');
    }

    if (authUser.loginPinHash) {
      if (!dto.pin) throw new UnauthorizedException('PIN required to complete sign-in');
      const ok = await bcrypt.compare(dto.pin, authUser.loginPinHash);
      if (!ok) throw new UnauthorizedException('Invalid phone or PIN');
    }

    await this.deviceTrust.completeAfterApproval(verificationId, authUser.authUserId, meta);
    return this.auth.loginTenantUser(authUser.authUserId, meta);
  }

  private async loginTenantWithDeviceCheck(
    authUser: {
      authUserId: string;
      userRoles: { role: { roleKey: string } }[];
    },
    meta?: { userAgent?: string; ip?: string },
  ) {
    const roles = authUser.userRoles.map((r) => r.role.roleKey);
    const pending = await this.deviceTrust.assertTrustedDevice(authUser.authUserId, roles, meta);
    if (pending) {
      return {
        requiresDeviceVerification: true,
        verificationId: pending.verificationId,
        expiresAt: pending.expiresAt,
        message:
          'New device detected. Your PG owner must approve this device within 24 hours under Account → Security, then sign in again.',
      };
    }
    return this.auth.loginTenantUser(authUser.authUserId, meta);
  }

  async setPinForAuthUser(authUserId: string, pin: string, confirmPin: string) {
    if (pin !== confirmPin) {
      throw new BadRequestException('PIN and confirmation do not match');
    }
    await this.resolveTenantAuth(authUserId);
    await this.setTenantPin(authUserId, pin);
    return { pinSet: true };
  }

  private async resolveTenantAuth(authUserId: string) {
    const authUser = await this.prisma.usersAuth.findUnique({
      where: { authUserId },
      include: { userRoles: { include: { role: true } } },
    });
    if (!authUser?.isActive) throw new UnauthorizedException('Not authenticated');
    const isTenant = authUser.userRoles.some((r) => r.role.roleKey === 'TENANT');
    if (!isTenant) throw new UnauthorizedException('Tenant account required');
    return authUser;
  }

  async loginWithPin(dto: TenantPinLoginDto, meta?: { userAgent?: string; ip?: string }) {
    const phoneKey = normalizePhoneDigits(dto.phone);
    const authUser = await this.prisma.usersAuth.findFirst({
      where: {
        phone: phoneKey,
        isActive: true,
        userRoles: { some: { role: { roleKey: 'TENANT' } } },
      },
      include: { userRoles: { include: { role: true } } },
    });
    if (!authUser?.loginPinHash) {
      throw new UnauthorizedException('Invalid phone or PIN');
    }
    const ok = await bcrypt.compare(dto.pin, authUser.loginPinHash);
    if (!ok) throw new UnauthorizedException('Invalid phone or PIN');
    return this.loginTenantWithDeviceCheck(authUser, meta);
  }

  async provisionTenantAccount(identityUserId: string, phone: string, email: string | null) {
    return this.ensureTenantAuth(identityUserId, phone, email);
  }

  async createCheckinAccessToken(identityUserId: string): Promise<string | null> {
    const authUser = await this.prisma.usersAuth.findFirst({
      where: { identityUserId, isActive: true },
    });
    if (!authUser?.loginPinHash) return null;
    return this.jwt.sign(
      { sub: authUser.authUserId, purpose: 'tenant_checkin' },
      {
        secret: this.config.getOrThrow('JWT_SECRET'),
        expiresIn: '7d',
      },
    );
  }

  async exchangeCheckinAccessToken(token: string, meta?: { userAgent?: string; ip?: string }) {
    let payload: { sub?: string; purpose?: string };
    try {
      payload = this.jwt.verify(token, { secret: this.config.getOrThrow('JWT_SECRET') });
    } catch {
      throw new UnauthorizedException('Check-in access link is invalid or expired');
    }
    if (payload.purpose !== 'tenant_checkin' || !payload.sub) {
      throw new UnauthorizedException('Check-in access link is invalid or expired');
    }
    await this.resolveTenantAuth(payload.sub);
    return this.auth.loginTenantUser(payload.sub, meta);
  }

  async acceptInvite(dto: TenantInviteAcceptDto, meta?: { userAgent?: string; ip?: string }) {
    if (dto.pin !== dto.confirmPin) {
      throw new BadRequestException('PIN and confirmation do not match');
    }

    const tokenHash = createHash('sha256').update(dto.token).digest('hex');
    const invite = await this.prisma.tenantInvite.findUnique({ where: { tokenHash } });
    if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
      throw new BadRequestException('Invite link is invalid or expired');
    }

    const identity = await this.prisma.user.findUnique({ where: { userId: invite.identityUserId } });
    if (!identity) throw new NotFoundException('Tenant not found');

    const authUser = await this.ensureTenantAuth(identity.userId, identity.phone, identity.email);
    await this.setTenantPin(authUser.authUserId, dto.pin);

    await this.prisma.tenantInvite.update({
      where: { inviteId: invite.inviteId },
      data: { acceptedAt: new Date() },
    });

    return this.auth.loginTenantUser(authUser.authUserId, meta);
  }

  async createInvite(identityUserId: string, createdByAuthUserId?: string) {
    if (!isTenantAppPublished()) {
      throw new BadRequestException(tenantAppUnavailableMessage());
    }

    const identity = await this.prisma.user.findUnique({ where: { userId: identityUserId } });
    if (!identity) throw new NotFoundException('Tenant not found');

    const rawToken = createHash('sha256')
      .update(`${identityUserId}:${Date.now()}:${randomInt(1_000_000, 9_999_999)}`)
      .digest('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

    await this.prisma.tenantInvite.create({
      data: {
        identityUserId,
        tokenHash,
        createdByAuthUserId,
        expiresAt,
      },
    });

    const appBase = process.env.TENANT_APP_URL ?? 'http://localhost:5174';
    return {
      token: rawToken,
      invite_url: `${appBase.replace(/\/$/, '')}/invite?token=${rawToken}`,
      expires_at: expiresAt,
    };
  }

  async createOwnerAppInvite(identityUserId: string, _createdByAuthUserId?: string) {
    if (!isTenantAppPublished()) {
      throw new BadRequestException(tenantAppUnavailableMessage());
    }

    const identity = await this.prisma.user.findUnique({ where: { userId: identityUserId } });
    if (!identity) throw new NotFoundException('Tenant not found');

    const authUser = await this.ensureTenantAuth(identity.userId, identity.phone, identity.email);
    const pin = String(randomInt(1000, 9999));
    await this.setTenantPin(authUser.authUserId, pin);

    const accessToken = await this.createCheckinAccessToken(identity.userId);
    const appBase = (process.env.TENANT_APP_URL ?? 'http://localhost:5174').replace(/\/$/, '');
    const loginUrl = accessToken ? `${appBase}/login?access=${accessToken}` : `${appBase}/login`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    return {
      tenant_name: identity.fullName,
      phone: identity.phone,
      pin,
      login_url: loginUrl,
      qr_data: loginUrl,
      expires_at: expiresAt,
    };
  }

  private async findIdentityByPhone(phone: string) {
    const last10 = normalizePhoneDigits(phone);
    if (last10.length < 10) return null;
    const variants = phoneLookupVariants(phone);
    return this.prisma.user.findFirst({
      where: {
        OR: [{ phone: { in: variants } }, { phone: { endsWith: last10 } }],
      },
    });
  }

  private async consumeOtp(phoneKey: string, code: string) {
    const codeHash = createHash('sha256').update(code).digest('hex');
    const challenge = await this.prisma.tenantOtpChallenge.findFirst({
      where: {
        phone: phoneKey,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!challenge || challenge.codeHash !== codeHash) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }
    await this.prisma.tenantOtpChallenge.update({
      where: { challengeId: challenge.challengeId },
      data: { consumedAt: new Date() },
    });
  }

  private async ensureTenantAuth(identityUserId: string, phone: string, email: string | null) {
    const phoneKey = normalizePhoneDigits(phone);
    const existing = await this.prisma.usersAuth.findFirst({
      where: {
        OR: [{ identityUserId }, { phone: phoneKey }],
      },
      include: { userRoles: { include: { role: true } } },
    });

    if (existing) {
      const hasTenantRole = existing.userRoles.some((r) => r.role.roleKey === 'TENANT');
      if (!hasTenantRole) {
        const tenantRole = await this.prisma.role.findUnique({ where: { roleKey: 'TENANT' } });
        if (tenantRole) {
          await this.prisma.userRole.create({
            data: { authUserId: existing.authUserId, roleId: tenantRole.roleId },
          });
        }
        return this.prisma.usersAuth.findUniqueOrThrow({
          where: { authUserId: existing.authUserId },
          include: { userRoles: { include: { role: true } } },
        });
      }
      if (!existing.identityUserId) {
        await this.prisma.usersAuth.update({
          where: { authUserId: existing.authUserId },
          data: { identityUserId, phone: phoneKey },
        });
      }
      return existing;
    }

    const tenantRole = await this.prisma.role.findUnique({ where: { roleKey: 'TENANT' } });
    if (!tenantRole) throw new BadRequestException('TENANT role is not configured');

    const passwordHash = await bcrypt.hash(createHash('sha256').update(`${Date.now()}`).digest('hex'), 12);
    return this.prisma.usersAuth.create({
      data: {
        phone: phoneKey,
        email,
        passwordHash,
        identityUserId,
        isActive: true,
        userRoles: { create: { roleId: tenantRole.roleId } },
      },
      include: { userRoles: { include: { role: true } } },
    });
  }

  private async setTenantPin(authUserId: string, pin: string) {
    const loginPinHash = await bcrypt.hash(pin, 10);
    await this.prisma.usersAuth.update({
      where: { authUserId },
      data: { loginPinHash },
    });
  }
}
