import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AuthService } from '../../auth/services/auth.service';
import { TenantAuthService } from './tenant-auth.service';

@Injectable()
export class TenantLifecycleService {
  private readonly logger = new Logger(TenantLifecycleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantAuth: TenantAuthService,
    private readonly auth: AuthService,
  ) {}

  async handleCheckinActivated(stayId: string) {
    const stay = await this.prisma.stay.findUnique({
      where: { stayId },
      include: { property: { select: { propertyName: true, ownerId: true } } },
    });
    if (!stay) return;

    const identity = await this.prisma.user.findUnique({
      where: { userId: stay.userId },
      select: { userId: true, fullName: true, phone: true, email: true },
    });
    if (!identity) return;

    const authUser = await this.tenantAuth.provisionTenantAccount(
      identity.userId,
      identity.phone,
      identity.email,
    );
    const pinSet = Boolean(authUser.loginPinHash);

    let inviteUrl: string | undefined;
    let accessToken: string | undefined;

    if (!pinSet) {
      const invite = await this.tenantAuth.createInvite(identity.userId, undefined);
      inviteUrl = invite.invite_url;
    } else {
      const token = await this.tenantAuth.createCheckinAccessToken(identity.userId);
      accessToken = token ?? undefined;
    }

    const appBase = (process.env.TENANT_APP_URL ?? 'http://localhost:5174').replace(/\/$/, '');
    const loginUrl = accessToken ? `${appBase}/login?access=${accessToken}` : (inviteUrl ?? null);

    await this.prisma.tenantInAppNotification.create({
      data: {
        userId: identity.userId,
        title: `Checked in — ${stay.property.propertyName}`,
        body: pinSet
          ? `Welcome ${identity.fullName.split(' ')[0]}! Your stay is active. Open the app to view rent, room details, and updates.`
          : `Welcome ${identity.fullName.split(' ')[0]}! Set your 4-digit PIN to access the nexStayIn tenant app.`,
        payload: {
          type: 'checkin',
          stayId,
          propertyId: stay.propertyId,
          propertyName: stay.property.propertyName,
          pinRequired: !pinSet,
          inviteUrl: inviteUrl ?? null,
          accessToken: accessToken ?? null,
          loginUrl,
        },
      },
    });

    this.logger.log(`Tenant app provisioned for check-in stay ${stayId} (pinSet=${pinSet})`);
  }

  async handleCheckoutCompleted(stayId: string) {
    const stay = await this.prisma.stay.findUnique({
      where: { stayId },
      include: { property: { select: { propertyName: true } } },
    });
    if (!stay) return;

    const authUser = await this.prisma.usersAuth.findFirst({
      where: { identityUserId: stay.userId, isActive: true },
      select: { authUserId: true },
    });
    if (authUser) {
      await this.auth.logout(authUser.authUserId);
    }

    await this.prisma.tenantInAppNotification.create({
      data: {
        userId: stay.userId,
        title: `Checked out — ${stay.property.propertyName}`,
        body: 'Your stay has ended and you have been signed out. Sign in again with your PIN anytime to view stay and payment history.',
        payload: {
          type: 'checkout',
          stayId,
          propertyId: stay.propertyId,
          propertyName: stay.property.propertyName,
          forceLogout: true,
        },
      },
    });

    this.logger.log(`Tenant sessions revoked after checkout stay ${stayId}`);
  }
}
