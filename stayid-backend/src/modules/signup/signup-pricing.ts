import { SignupPlan } from '@prisma/client';

export function planLabel(plan: SignupPlan): string {
  return plan === SignupPlan.STARTER ? 'Starter' : 'Growth';
}
