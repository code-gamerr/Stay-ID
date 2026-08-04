import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.usersAuth.findUnique({
      where: { email },
      include: { userRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });
  }

  findById(authUserId: string) {
    return this.prisma.usersAuth.findUnique({
      where: { authUserId },
      include: {
        userRoles: { include: { role: true } },
      },
    });
  }

  async getPermissionsForUser(authUserId: string): Promise<string[]> {
    const subOwner = await this.prisma.subOwner.findUnique({
      where: { authUserId },
    });
    if (subOwner?.isActive) {
      const auth = await this.prisma.usersAuth.findUnique({ where: { authUserId } });
      if (auth?.isActive) return subOwner.permissionKeys;
      return [];
    }

    const rows = await this.prisma.userRole.findMany({
      where: { authUserId },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });
    const keys = new Set<string>();
    for (const row of rows) {
      for (const rp of row.role.permissions) {
        keys.add(rp.permission.permissionKey);
      }
    }
    return [...keys];
  }

  updateLastLogin(authUserId: string) {
    return this.prisma.usersAuth.update({
      where: { authUserId },
      data: { lastLoginAt: new Date() },
    });
  }

  createSession(data: {
    authUserId: string;
    refreshTokenHash: string;
    expiresAt: Date;
    userAgent?: string;
    ipAddress?: string;
  }) {
    return this.prisma.session.create({ data });
  }

  findActiveSessionByRefreshHash(refreshTokenHash: string) {
    return this.prisma.session.findFirst({
      where: {
        refreshTokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: {
          include: { userRoles: { include: { role: true } } },
        },
      },
    });
  }

  revokeSession(sessionId: string) {
    return this.prisma.session.update({
      where: { sessionId },
      data: { revokedAt: new Date() },
    });
  }

  revokeAllSessions(authUserId: string) {
    return this.prisma.session.updateMany({
      where: { authUserId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  setLoginPin(authUserId: string, loginPinHash: string) {
    return this.prisma.usersAuth.update({
      where: { authUserId },
      data: { loginPinHash },
    });
  }
}
