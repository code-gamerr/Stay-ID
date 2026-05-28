import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { AuthUser, isAdmin } from '../../../shared/types/auth-user';

@Injectable()
export class CommunicationService {
  constructor(private readonly prisma: PrismaService) {}

  private ownerId(user: AuthUser) {
    if (isAdmin(user)) throw new BadRequestException('Owner context required');
    if (!user.ownerId) throw new ForbiddenException('Owner account required');
    return user.ownerId;
  }

  listAnnouncements(user: AuthUser) {
    return this.prisma.announcement.findMany({
      where: { ownerId: this.ownerId(user) },
      orderBy: { publishedAt: 'desc' },
      take: 50,
    });
  }

  createAnnouncement(body: { title: string; body: string; propertyId?: string }, user: AuthUser) {
    return this.prisma.announcement.create({
      data: {
        ownerId: this.ownerId(user),
        propertyId: body.propertyId,
        title: body.title,
        body: body.body,
      },
    });
  }
}
