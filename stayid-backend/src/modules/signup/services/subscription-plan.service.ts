import { BadRequestException, Injectable } from '@nestjs/common';
import { SignupBillingCycle, SignupPlan, SubscriptionPlanConfig } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';

const FEATURE_EXTRAS: Record<string, string[]> = {
  STARTER: [
    'Tenant registry & Aadhaar search',
    'Check-in / check-out workflows',
    'Payments & deposit tracking',
    'Occupancy & room management',
    'Email support',
  ],
  GROWTH: [
    'Everything in Starter',
    'Complaints & maintenance module',
    'Billing: tokens, refunds, invoices',
    'Automation rules & notification center',
    'Reports & analytics',
    'Priority support',
  ],
};

export type PublicSubscriptionPlan = {
  id: string;
  plan_key: SignupPlan;
  name: string;
  description: string;
  monthly_inr: number;
  annual_inr: number;
  annual_discount_percent: number;
  max_properties: number | null;
  max_beds: number | null;
  is_active: boolean;
  highlighted: boolean;
  badge: string | null;
  features: string[];
};

@Injectable()
export class SubscriptionPlanService {
  constructor(private readonly prisma: PrismaService) {}

  annualInr(monthlyInr: number, annualDiscountPercent: number) {
    return Math.round(monthlyInr * 12 * (1 - annualDiscountPercent / 100));
  }

  private buildFeatures(row: SubscriptionPlanConfig): string[] {
    const head: string[] = [];
    if (row.maxProperties != null && row.maxBeds != null) {
      head.push(
        `${row.maxProperties} propert${row.maxProperties === 1 ? 'y' : 'ies'} · up to ${row.maxBeds} beds`,
      );
    } else if (row.maxProperties != null) {
      head.push(`Up to ${row.maxProperties} properties`);
    } else if (row.maxBeds != null) {
      head.push(`Up to ${row.maxBeds} beds`);
    }
    return [...head, ...(FEATURE_EXTRAS[row.planKey] ?? [])];
  }

  private toPublicPlan(row: SubscriptionPlanConfig): PublicSubscriptionPlan {
    const planKey = row.planKey as SignupPlan;
    return {
      id: row.planKey.toLowerCase(),
      plan_key: planKey,
      name: row.displayName,
      description: row.description ?? '',
      monthly_inr: row.monthlyInr,
      annual_inr: this.annualInr(row.monthlyInr, row.annualDiscountPercent),
      annual_discount_percent: row.annualDiscountPercent,
      max_properties: row.maxProperties,
      max_beds: row.maxBeds,
      is_active: row.isActive,
      highlighted: row.planKey === 'GROWTH',
      badge: row.planKey === 'GROWTH' ? 'Most popular' : null,
      features: this.buildFeatures(row),
    };
  }

  async listAll() {
    return this.prisma.subscriptionPlanConfig.findMany({ orderBy: { monthlyInr: 'asc' } });
  }

  async listActivePublicPlans() {
    const rows = await this.prisma.subscriptionPlanConfig.findMany({
      where: { isActive: true },
      orderBy: { monthlyInr: 'asc' },
    });
    return rows.map((row) => this.toPublicPlan(row));
  }

  async getPlanConfig(plan: SignupPlan) {
    const row = await this.prisma.subscriptionPlanConfig.findUnique({ where: { planKey: plan } });
    if (!row) throw new BadRequestException('Subscription plan not found');
    if (!row.isActive) throw new BadRequestException('This plan is not available for signup');
    return row;
  }

  async planAmountPaise(plan: SignupPlan, billingCycle: SignupBillingCycle) {
    const row = await this.getPlanConfig(plan);
    const inr =
      billingCycle === SignupBillingCycle.ANNUAL
        ? this.annualInr(row.monthlyInr, row.annualDiscountPercent)
        : row.monthlyInr;
    return inr * 100;
  }

  async getPublicSignupConfig() {
    const catalog = await this.listActivePublicPlans();
    const plans = Object.fromEntries(
      catalog.map((p) => [
        p.id,
        { monthly_inr: p.monthly_inr, annual_inr: p.annual_inr },
      ]),
    ) as Record<string, { monthly_inr: number; annual_inr: number }>;

    return { catalog, plans };
  }
}
