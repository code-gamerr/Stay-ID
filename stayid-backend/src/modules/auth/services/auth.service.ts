import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import { AuthRepository } from '../repositories/auth.repository';
import { JwtTokenService } from './jwt.service';
import { LoginDto } from '../dto/login.dto';
import { OwnerPinLoginDto } from '../dto/owner-pin-login.dto';
import { SetOwnerPinDto } from '../dto/set-owner-pin.dto';

const REFRESH_DAYS = 90;

@Injectable()
export class AuthService {
  constructor(
    private readonly repo: AuthRepository,
    private readonly jwt: JwtTokenService,
  ) {}

  async login(dto: LoginDto, meta?: { userAgent?: string; ip?: string }) {
    const user = await this.repo.findByEmail(dto.email);
    if (!user?.isActive) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return this.issueTokens(user, meta);
  }

  async loginWithOwnerPin(dto: OwnerPinLoginDto, meta?: { userAgent?: string; ip?: string }) {
    const user = await this.repo.findByEmail(dto.email);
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

  async refresh(refreshRaw: string, meta?: { userAgent?: string; ip?: string }) {
    const refreshTokenHash = this.hashRefresh(refreshRaw);
    const session = await this.repo.findActiveSessionByRefreshHash(refreshTokenHash);
    if (!session?.user?.isActive) {
      throw new UnauthorizedException('Session expired — sign in again');
    }
    await this.repo.revokeSession(session.sessionId);
    return this.issueTokens(session.user, meta);
  }

  async logout(authUserId: string, refreshRaw?: string) {
    if (refreshRaw) {
      const refreshTokenHash = this.hashRefresh(refreshRaw);
      const session = await this.repo.findActiveSessionByRefreshHash(refreshTokenHash);
      if (session?.authUserId === authUserId) {
        await this.repo.revokeSession(session.sessionId);
        return { ok: true };
      }
    }
    await this.repo.revokeAllSessions(authUserId);
    return { ok: true };
  }

  async setOwnerPin(authUserId: string, dto: SetOwnerPinDto) {
    if (dto.pin !== dto.confirmPin) {
      throw new BadRequestException('PIN and confirmation do not match');
    }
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

  async me(authUserId: string) {
    const user = await this.repo.findById(authUserId);
    if (!user?.isActive) throw new UnauthorizedException('Not authenticated');
    const roles = user.userRoles.map((ur) => ur.role.roleKey);
    return {
      auth_user_id: user.authUserId,
      email: user.email,
      roles,
      owner_id: user.ownerId,
      identity_user_id: user.identityUserId,
      pin_set: Boolean(user.loginPinHash),
    };
  }

  private async issueTokens(
    user: {
      authUserId: string;
      email: string | null;
      ownerId: string | null;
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
      : roles.includes('OWNER')
        ? 'OWNER'
        : (roles[0] ?? 'OWNER');
    return {
      accessToken,
      refreshToken: refreshRaw,
      expiresIn: '15m',
      email: user.email,
      roles,
      primaryRole,
      ownerId: user.ownerId,
      pinSet: Boolean(user.loginPinHash),
    };
  }

  private hashRefresh(refreshRaw: string) {
    return createHash('sha256').update(refreshRaw).digest('hex');
  }
}
