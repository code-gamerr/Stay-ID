import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { PrismaService } from '../../../database/prisma.service';
import { AuthRepository } from '../repositories/auth.repository';
import { JwtTokenService } from './jwt.service';
import { DeviceTrustService } from './device-trust.service';
import { LoginDto } from '../dto/login.dto';
import { OwnerPinLoginDto } from '../dto/owner-pin-login.dto';
import { SetOwnerPinDto } from '../dto/set-owner-pin.dto';
import { assertStrongOwnerPin } from '../owner-pin.policy';
import { REFRESH_DAYS } from '../auth.constants';

@Injectable()
export class AuthService {
  constructor(
    private readonly repo: AuthRepository,
    private readonly prisma: PrismaService,
    private readonly jwt: JwtTokenService,
    private readonly deviceTrust: DeviceTrustService,
  ) {}

  async ownerSignInPreview(email: string) {
    const normalized = email.trim().toLowerCase();
    if (!normalized.includes('@')) {
      return { found: false as const };
    }
    const user = await this.repo.findByEmail(normalized);
    if (!user?.isActive || !user.ownerId) {
      return { found: false as const };
    }
    const roles = user.userRoles.map((ur) => ur.role.roleKey);
    if (!roles.includes('OWNER') && !roles.includes('SUB_OWNER')) {
      return { found: false as const };
    }

    const subOwner = await this.prisma.subOwner.findUnique({
      where: { authUserId: user.authUserId },
    });
    if (subOwner?.isActive) {
      const owner = await this.prisma.owner.findUnique({
        where: { ownerId: user.ownerId },
        select: { businessName: true },
      });
      return {
        found: true as const,
        full_name: this.maskOwnerPreviewName(subOwner.fullName),
        business_name: owner?.businessName ?? null,
        is_sub_owner: true as const,
      };
    }

    const owner = await this.prisma.owner.findUnique({
      where: { ownerId: user.ownerId },
      select: { fullName: true, businessName: true },
    });
    if (!owner) return { found: false as const };
    return {
      found: true as const,
      full_name: this.maskOwnerPreviewName(owner.fullName),
      business_name: owner.businessName,
      is_sub_owner: false as const,
    };
  }

  async login(dto: LoginDto, meta?: { userAgent?: string; ip?: string }) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.repo.findByEmail(email);
    if (!user?.isActive) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(user, meta);
  }

  async loginWithOwnerPin(dto: OwnerPinLoginDto, meta?: { userAgent?: string; ip?: string }) {
    const user = await this.repo.findByEmail(dto.email.trim().toLowerCase());
    if (!user?.isActive || !user.loginPinHash) {
      throw new UnauthorizedException('Invalid email or PIN');
    }
    const roles = user.userRoles.map((ur) => ur.role.roleKey);
    if (!roles.includes('OWNER')) {
      throw new UnauthorizedException('PIN sign-in is only for PG owners');
    }
    const ok = await bcrypt.compare(dto.pin, user.loginPinHash);
    if (!ok) throw new UnauthorizedException('Invalid email or PIN');
    return this.issueTokens(user, meta);
  }

  async loginTenantUser(authUserId: string, meta?: { userAgent?: string; ip?: string }) {
    const user = await this.repo.findById(authUserId);
    if (!user?.isActive) throw new UnauthorizedException('Invalid credentials');
    const roles = user.userRoles.map((ur) => ur.role.roleKey);
    if (!roles.includes('TENANT')) {
      throw new UnauthorizedException('Tenant account required');
    }
    return this.issueTokens(user, meta);
  }

  async refresh(refreshRaw: string, meta?: { userAgent?: string; ip?: string }) {
    const refreshTokenHash = this.hashRefresh(refreshRaw);
    const session = await this.repo.findActiveSessionByRefreshHash(refreshTokenHash);
    if (!session?.user?.isActive) {
      throw new UnauthorizedException('Session expired — sign in again');
    }
    await this.repo.revokeSession(session.sessionId);
    return this.issueTokens(session.user, meta);
  }

  async logout(authUserId?: string, refreshRaw?: string) {
    try {
      if (refreshRaw) {
        const refreshTokenHash = this.hashRefresh(refreshRaw);
        const session = await this.repo.findActiveSessionByRefreshHash(refreshTokenHash);
        if (session && (!authUserId || session.authUserId === authUserId)) {
          await this.repo.revokeSession(session.sessionId);
          return { ok: true as const };
        }
      }
      if (authUserId) {
        await this.repo.revokeAllSessions(authUserId);
      }
    } catch {
      // Never fail the client logout path — cookie is cleared by the controller regardless.
    }
    return { ok: true as const };
  }

  async setOwnerPin(authUserId: string, dto: SetOwnerPinDto) {
    if (dto.pin !== dto.confirmPin) {
      throw new BadRequestException('PIN and confirmation do not match');
    }
    assertStrongOwnerPin(dto.pin);
    const user = await this.repo.findById(authUserId);
    if (!user?.isActive) throw new UnauthorizedException('Not authenticated');
    const roles = user.userRoles.map((ur) => ur.role.roleKey);
    if (!roles.includes('OWNER')) {
      throw new BadRequestException('Only PG owners can set a sign-in PIN');
    }
    const loginPinHash = await bcrypt.hash(dto.pin, 10);
    await this.repo.setLoginPin(authUserId, loginPinHash);
    return { pinSet: true };
  }

  async ownerPinStatus(authUserId: string) {
    const user = await this.repo.findById(authUserId);
    if (!user) throw new UnauthorizedException('Not authenticated');
    return { pinSet: Boolean(user.loginPinHash) };
  }

  getDeviceVerificationStatus(verificationId: string) {
    return this.deviceTrust.getStatus(verificationId);
  }

  async me(authUserId: string) {
    const user = await this.repo.findById(authUserId);
    if (!user?.isActive) throw new UnauthorizedException('Not authenticated');
    const roles = user.userRoles.map((ur) => ur.role.roleKey);
    const subOwner = await this.prisma.subOwner.findUnique({
      where: { authUserId },
    });
    const isSubOwner = Boolean(subOwner?.isActive);
    const permissions = await this.repo.getPermissionsForUser(authUserId);
    return {
      auth_user_id: user.authUserId,
      email: user.email,
      roles,
      owner_id: user.ownerId,
      identity_user_id: user.identityUserId,
      pin_set: Boolean(user.loginPinHash),
      is_sub_owner: isSubOwner,
      nav_keys: isSubOwner ? subOwner!.navKeys : [],
      sub_owner_name: isSubOwner ? subOwner!.fullName : null,
      permissions,
    };
  }

  private async issueTokens(
    user: {
      authUserId: string;
      email: string | null;
      phone?: string | null;
      ownerId: string | null;
      identityUserId?: string | null;
      loginPinHash?: string | null;
      userRoles: { role: { roleKey: string } }[];
    },
    meta?: { userAgent?: string; ip?: string },
  ) {
    const accessToken = this.jwt.signAccess({
      sub: user.authUserId,
      email: user.email ?? undefined,
    });
    const refreshRaw = createHash('sha256')
      .update(`${user.authUserId}:${Date.now()}:${Math.random()}`)
      .digest('hex');
    const refreshTokenHash = this.hashRefresh(refreshRaw);
    const expiresAt = new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000);
    await this.repo.createSession({
      authUserId: user.authUserId,
      refreshTokenHash,
      expiresAt,
      userAgent: meta?.userAgent,
      ipAddress: meta?.ip,
    });
    await this.repo.updateLastLogin(user.authUserId);

    const roles = user.userRoles.map((ur) => ur.role.roleKey);
    const primaryRole = roles.includes('ADMIN')
      ? 'ADMIN'
      : roles.includes('OWNER') || roles.includes('SUB_OWNER')
        ? 'OWNER'
        : roles.includes('TENANT')
          ? 'TENANT'
          : (roles[0] ?? 'OWNER');

    const subOwner = await this.prisma.subOwner.findUnique({
      where: { authUserId: user.authUserId },
    });
    const isSubOwner = Boolean(subOwner?.isActive);

    let fullName: string | null = null;
    let businessName: string | null = null;
    if (user.ownerId) {
      const owner = await this.prisma.owner.findUnique({
        where: { ownerId: user.ownerId },
        select: { fullName: true, businessName: true },
      });
      fullName = isSubOwner ? subOwner!.fullName : (owner?.fullName ?? null);
      businessName = owner?.businessName ?? null;
    } else if (user.identityUserId) {
      const identity = await this.prisma.user.findUnique({
        where: { userId: user.identityUserId },
        select: { fullName: true },
      });
      fullName = identity?.fullName ?? null;
    }

    return {
      accessToken,
      refreshToken: refreshRaw,
      expiresIn: '15m',
      email: user.email,
      phone: user.phone,
      roles,
      primaryRole,
      ownerId: user.ownerId,
      identityUserId: user.identityUserId ?? null,
      pinSet: Boolean(user.loginPinHash),
      fullName,
      businessName,
      isSubOwner,
      navAccess: isSubOwner ? subOwner!.navKeys : [],
    };
  }

  private hashRefresh(refreshRaw: string) {
    return createHash('sha256').update(refreshRaw).digest('hex');
  }

  private maskOwnerPreviewName(fullName: string): string {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'Owner';
    if (parts.length === 1) {
      const part = parts[0];
      if (part.length <= 2) return part;
      return `${part[0]}${'*'.repeat(Math.min(4, part.length - 1))}`;
    }
    return `${parts[0]} ${parts[parts.length - 1][0]}.`;
  }
}
