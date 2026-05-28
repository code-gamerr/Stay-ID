import { Injectable, NotFoundException } from '@nestjs/common';
import { StayRepository } from '../repositories/stay.repository';
import { AuditService } from '../../../shared/audit/audit.service';

@Injectable()
export class CheckoutService {
  constructor(
    private readonly repo: StayRepository,
    private readonly audit: AuditService,
  ) {}

  async requestCheckout(stayId: string, actorAuthUserId?: string) {
    const stay = await this.repo.findStay(stayId);
    if (!stay) throw new NotFoundException('Stay not found');
    const updated = await this.repo.requestCheckout(stayId);
    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkout.request',
      resourceType: 'stay',
      resourceId: stayId,
    });
    return updated;
  }

  async completeCheckout(stayId: string, actorAuthUserId?: string) {
    const stay = await this.repo.findStay(stayId);
    if (!stay) throw new NotFoundException('Stay not found');
    const updated = await this.repo.completeCheckout(stayId);
    await this.audit.log({
      actorAuthUserId,
      action: 'stay.checkout.complete',
      resourceType: 'stay',
      resourceId: stayId,
    });
    return updated;
  }
}
