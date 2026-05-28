import { SignupBillingCycle, SignupPlan } from '@prisma/client';

const MONTHLY_INR: Record<SignupPlan, number> = {
  STARTER: 999,
  GROWTH: 2499,
};

export function planAmountPaise(plan: SignupPlan, billingCycle: SignupBillingCycle): number {
  const monthly = MONTHLY_INR[plan];
  const inr =
    billingCycle === SignupBillingCycle.ANNUAL ? Math.round(monthly * 12 * 0.8) : monthly;
  return inr * 100;
}

export function planLabel(plan: SignupPlan): string {
  return plan === SignupPlan.STARTER ? 'Starter' : 'Growth';
}
