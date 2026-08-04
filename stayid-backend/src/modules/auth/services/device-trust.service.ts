import { createHash } from 'crypto';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { NotificationDispatchService } from '../../../shared/notifications/notification-dispatch.service';

const VERIFICATION_HOURS = 24;

@Injectable()
export class DeviceTrustService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationDispatchService,
  ) {}

  fingerprint(userAgent?: string, ip?: string) {
    return createHash('sha256')
      .update(`${userAgent ?? 'unknown'}|${ip ?? 'unknown'}`)
      .digest('hex');
  }

  deviceLabel(userAgent?: string) {
    if (!userAgent) return 'Unknown device';
    if (/mobile/i.test(userAgent)) return 'Mobile device';
    if (/windows/i.test(userAgent)) return 'Windows browser';
    if (/mac/i.test(userAgent)) return 'Mac browser';
    return 'Web browser';
  }

  /** Returns null when login may proceed; otherwise pending verification id. */
  async assertTrustedDevice(
    authUserId: string,
    roles: string[],
    meta?: { userAgent?: string; ip?: string },
  ): Promise<{ verificationId: string; expiresAt: Date } | null> {
    const isTenant = roles.includes('TENANT');
    if (!isTenant) return null;

    const fp = this.fingerprint(meta?.userAgent, meta?.ip);
    const trusted = await this.prisma.trustedDevice.findUnique({
      where: { authUserId_fingerprint: { authUserId, fingerprint: fp } },
    });
    if (trusted) {
      await this.prisma.trustedDevice.update({
        where: { deviceId: trusted.deviceId },
        data: { lastSeenAt: new Date() },
      });
      return null;
    }

    // Demo tenant phones (SEED_TENANT_PHONE, default 9876543210) auto-trust first device
    // so mobile testing works without SMS / owner approval loops.
    const authUser = await this.prisma.usersAuth.findUnique({
      where: { authUserId },
      select: { identityUserId: true, phone: true },
    });
    const demoPhones = (process.env.SEED_TENANT_PHONE || '9876543210')
      .split(',')
      .map((p) => p.replace(/\D/g, '').slice(-10))
      .filter(Boolean);
    const phoneKey = (authUser?.phone ?? '').replace(/\D/g, '').slice(-10);
    if (phoneKey && demoPhones.includes(phoneKey)) {
      await this.prisma.trustedDevice.upsert({
        where: { authUserId_fingerprint: { authUserId, fingerprint: fp } },
        create: {
          authUserId,
          fingerprint: fp,
          deviceLabel: this.deviceLabel(meta?.userAgent) ?? 'Demo device',
        },
        update: { lastSeenAt: new Date() },
      });
      return null;
    }

    await this.prisma.session.updateMany({
      where: { authUserId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    const expiresAt = new Date(Date.now() + VERIFICATION_HOURS * 60 * 60 * 1000);
    const pending = await this.prisma.deviceVerification.create({
      data: {
        authUserId,
        fingerprint: fp,
        deviceLabel: this.deviceLabel(meta?.userAgent),
        ipAddress: meta?.ip,
        expiresAt,
      },
    });

    if (authUser?.identityUserId) {
      const identity = await this.prisma.user.findUnique({
        where: { userId: authUser.identityUserId },
        select: { fullName: true },
      });
      const ownerId = await this.resolveOwnerForTenant(authUser.identityUserId);
      if (ownerId) {
        await this.notifications.dispatch({
          ownerId,
          trigger: 'CUSTOM',
          title: 'Tenant new device sign-in',
          body: `${identity?.fullName ?? authUser.phone ?? 'A tenant'} tried signing in from ${this.deviceLabel(meta?.userAgent)}. Approve under Account → Security within 24 hours.`,
          userId: authUser.identityUserId,
          payload: { verificationId: pending.verificationId, type: 'tenant_device_verification' },
        });
      }
    }

    return { verificationId: pending.verificationId, expiresAt };
  }

  private async resolveOwnerForTenant(identityUserId: string): Promise<string | null> {
    const active = await this.prisma.stay.findFirst({
      where: {
        userId: identityUserId,
        status: { in: ['ACTIVE', 'CHECKOUT_PENDING', 'RESERVED'] },
      },
      select: { property: { select: { ownerId: true } } },
      orderBy: { checkinAt: 'desc' },
    });
    if (active) return active.property.ownerId;

    const recent = await this.prisma.stay.findFirst({
      where: { userId: identityUserId },
      select: { property: { select: { ownerId: true } } },
      orderBy: { checkinAt: 'desc' },
    });
    return recent?.property.ownerId ?? null;
  }

  private async assertOwnerManagesTenant(authUserId: string, ownerId: string) {
    const authUser = await this.prisma.usersAuth.findUnique({
      where: { authUserId },
      select: { identityUserId: true },
    });
    if (!authUser?.identityUserId) {
      throw new ForbiddenException('Not authorized');
    }
    const link = await this.prisma.stay.findFirst({
      where: { userId: authUser.identityUserId, property: { ownerId } },
      select: { stayId: true },
    });
    if (!link) {
      throw new ForbiddenException('This tenant is not linked to your properties');
    }
  }

  async completeAfterApproval(verificationId: string, authUserId: string, meta?: { userAgent?: string; ip?: string }) {
    const row = await this.prisma.deviceVerification.findUnique({ where: { verificationId } });
    if (!row || row.authUserId !== authUserId) throw new NotFoundException('Verification not found');
    if (row.status !== 'APPROVED') {
      throw new ForbiddenException('Device verification is not approved yet');
    }
    const fp = this.fingerprint(meta?.userAgent, meta?.ip);
    await this.prisma.trustedDevice.upsert({
      where: { authUserId_fingerprint: { authUserId, fingerprint: fp } },
      create: { authUserId, fingerprint: fp, deviceLabel: row.deviceLabel ?? undefined },
      update: { lastSeenAt: new Date() },
    });
  }

  async listPendingForOwner(ownerId: string) {
    const stays = await this.prisma.stay.findMany({
      where: { property: { ownerId } },
      select: { userId: true },
      distinct: ['userId'],
    });
    const identityIds = stays.map((s) => s.userId);
    if (!identityIds.length) return [];

    const tenantAuthUsers = await this.prisma.usersAuth.findMany({
      where: {
        identityUserId: { in: identityIds },
        userRoles: { some: { role: { roleKey: 'TENANT' } } },
      },
      select: { authUserId: true, phone: true, identityUserId: true },
    });
    const authIds = tenantAuthUsers.map((u) => u.authUserId);
    if (!authIds.length) return [];

    const rows = await this.prisma.deviceVerification.findMany({
      where: { authUserId: { in: authIds }, status: 'PENDING', expiresAt: { gt: new Date() } },
      orderBy: { requestedAt: 'desc' },
    });

    const identityUsers = await this.prisma.user.findMany({
      where: { userId: { in: identityIds } },
      select: { userId: true, fullName: true, phone: true },
    });
    const identityById = new Map(identityUsers.map((u) => [u.userId, u]));
    const authById = new Map(tenantAuthUsers.map((u) => [u.authUserId, u]));

    return rows.map((r) => {
      const auth = authById.get(r.authUserId);
      const identity = auth?.identityUserId ? identityById.get(auth.identityUserId) : null;
      return {
        verification_id: r.verificationId,
        tenant_name: identity?.fullName ?? null,
        tenant_phone: identity?.phone ?? auth?.phone ?? null,
        device_label: r.deviceLabel,
        ip_address: r.ipAddress,
        requested_at: r.requestedAt,
        expires_at: r.expiresAt,
      };
    });
  }

  async approve(verificationId: string, ownerId: string, resolverAuthUserId: string) {
    const row = await this.prisma.deviceVerification.findUnique({ where: { verificationId } });
    if (!row) throw new NotFoundException('Verification not found');
    await this.assertOwnerManagesTenant(row.authUserId, ownerId);
    if (row.status !== 'PENDING') throw new ForbiddenException('Verification is not pending');
    if (row.expiresAt < new Date()) {
      await this.prisma.deviceVerification.update({
        where: { verificationId },
        data: { status: 'EXPIRED', resolvedAt: new Date() },
      });
      throw new ForbiddenException('Verification expired');
    }
    return this.prisma.deviceVerification.update({
      where: { verificationId },
      data: { status: 'APPROVED', resolvedAt: new Date(), resolvedBy: resolverAuthUserId },
    });
  }

  async reject(verificationId: string, ownerId: string, resolverAuthUserId: string) {
    const row = await this.prisma.deviceVerification.findUnique({ where: { verificationId } });
    if (!row) throw new NotFoundException('Verification not found');
    await this.assertOwnerManagesTenant(row.authUserId, ownerId);
    return this.prisma.deviceVerification.update({
      where: { verificationId },
      data: { status: 'REJECTED', resolvedAt: new Date(), resolvedBy: resolverAuthUserId },
    });
  }

  async getStatus(verificationId: string) {
    const row = await this.prisma.deviceVerification.findUnique({ where: { verificationId } });
    if (!row) throw new NotFoundException('Verification not found');
    if (row.status === 'PENDING' && row.expiresAt < new Date()) {
      await this.prisma.deviceVerification.update({
        where: { verificationId },
        data: { status: 'EXPIRED', resolvedAt: new Date() },
      });
      return { status: 'EXPIRED' as const, expires_at: row.expiresAt };
    }
    return { status: row.status, expires_at: row.expiresAt };
  }
}
