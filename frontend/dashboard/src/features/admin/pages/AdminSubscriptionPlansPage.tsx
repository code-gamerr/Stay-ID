import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import {
  fetchAdminSubscriptionPlans,
  updateAdminSubscriptionPlan,
  type SubscriptionPlanRow,
} from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';

function PlanEditor({ plan }: { plan: SubscriptionPlanRow }) {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState(plan.displayName);
  const [monthlyInr, setMonthlyInr] = useState(String(plan.monthlyInr));
  const [annualDiscountPercent, setAnnualDiscountPercent] = useState(
    String(plan.annualDiscountPercent),
  );
  const [maxProperties, setMaxProperties] = useState(
    plan.maxProperties != null ? String(plan.maxProperties) : '',
  );
  const [maxBeds, setMaxBeds] = useState(plan.maxBeds != null ? String(plan.maxBeds) : '');
  const [description, setDescription] = useState(plan.description ?? '');
  const [isActive, setIsActive] = useState(plan.isActive);

  useEffect(() => {
    setDisplayName(plan.displayName);
    setMonthlyInr(String(plan.monthlyInr));
    setAnnualDiscountPercent(String(plan.annualDiscountPercent));
    setMaxProperties(plan.maxProperties != null ? String(plan.maxProperties) : '');
    setMaxBeds(plan.maxBeds != null ? String(plan.maxBeds) : '');
    setDescription(plan.description ?? '');
    setIsActive(plan.isActive);
  }, [plan]);

  const save = useMutation({
    mutationFn: () =>
      updateAdminSubscriptionPlan(plan.planKey, {
        displayName,
        monthlyInr: Number(monthlyInr),
        annualDiscountPercent: Number(annualDiscountPercent),
        maxProperties: maxProperties ? Number(maxProperties) : undefined,
        maxBeds: maxBeds ? Number(maxBeds) : undefined,
        description: description || undefined,
        isActive,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subscription-plans'] });
      queryClient.invalidateQueries({ queryKey: ['signup-config'] });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard size={18} className="text-brand" />
          <h3 className="font-semibold text-ink">{plan.planKey}</h3>
        </div>
        <Badge tone={isActive ? 'success' : 'neutral'}>{isActive ? 'Active' : 'Inactive'}</Badge>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
        <Input label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        <Input
          label="Monthly price (₹)"
          type="number"
          min={0}
          value={monthlyInr}
          onChange={(e) => setMonthlyInr(e.target.value)}
        />
        <Input
          label="Annual discount (%)"
          type="number"
          min={0}
          max={100}
          value={annualDiscountPercent}
          onChange={(e) => setAnnualDiscountPercent(e.target.value)}
        />
        <Input
          label="Max properties"
          type="number"
          min={1}
          value={maxProperties}
          onChange={(e) => setMaxProperties(e.target.value)}
          hint="Leave empty for unlimited"
        />
        <Input
          label="Max beds"
          type="number"
          min={1}
          value={maxBeds}
          onChange={(e) => setMaxBeds(e.target.value)}
          hint="Leave empty for unlimited"
        />
        <label className="flex items-center gap-2 self-end text-sm font-medium text-ink">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          Plan available for signup
        </label>
        <div className="sm:col-span-2">
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2 flex items-center gap-3">
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save plan'}
          </Button>
          {save.isSuccess && <span className="text-sm text-success">Saved</span>}
          {save.isError && <span className="text-sm text-rust">Could not save plan</span>}
        </div>
      </form>
    </Card>
  );
}

export function AdminSubscriptionPlansPage() {
  const plans = useQuery({
    queryKey: ['admin-subscription-plans'],
    queryFn: fetchAdminSubscriptionPlans,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Subscription plans"
        description="Changes here update the landing page pricing, owner signup checkout, and Razorpay charge amounts."
      />

      {plans.isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {plans.isError && <EmptyState title="Could not load subscription plans" />}
      <div className="space-y-4">
        {(plans.data ?? []).map((plan) => (
          <PlanEditor key={plan.planKey} plan={plan} />
        ))}
      </div>
    </div>
  );
}
