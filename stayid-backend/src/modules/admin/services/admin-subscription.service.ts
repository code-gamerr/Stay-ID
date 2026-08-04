import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { UpdateSubscriptionPlanDto } from '../dto/update-subscription-plan.dto';

@Injectable()
export class AdminSubscriptionService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.subscriptionPlanConfig.findMany({ orderBy: { planKey: 'asc' } });
  }

  async update(planKey: string, dto: UpdateSubscriptionPlanDto) {
    const existing = await this.prisma.subscriptionPlanConfig.findUnique({ where: { planKey } });
    if (!existing) throw new NotFoundException('Plan not found');
    return this.prisma.subscriptionPlanConfig.update({
      where: { planKey },
      data: dto,
    });
  }
}
