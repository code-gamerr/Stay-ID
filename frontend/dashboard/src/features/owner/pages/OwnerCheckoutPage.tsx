import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { TenantIdentityHeader } from '../../../components/owner/TenantIdentityHeader';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { WorkflowStepper } from '../../../components/ui/WorkflowStepper';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchStayDetail, fetchTenantSummary } from '../../../api/queries';
import { mapApiSummaryToProfile } from '../../../types/tenantProfile';
import { api } from '../../../lib/api';
import { ease } from '../../../components/motion/motion';
import { Check, ArrowLeft, FileText, ChevronRight } from 'lucide-react';

const steps = ['Confirm Exit Details', 'Settlement & Payments', 'Provide Feedback', 'Confirm & Complete'];

export function OwnerCheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const stayId = searchParams.get('stayId') ?? '';
  const [step, setStep] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);

  const stay = useQuery({
    queryKey: ['stay-detail', stayId],
    queryFn: () => fetchStayDetail(stayId),
    enabled: Boolean(stayId),
  });

  const tenant = useQuery({
    queryKey: ['tenant-summary', stay.data?.user_id],
    queryFn: () => fetchTenantSummary(stay.data!.user_id),
    enabled: Boolean(stay.data?.user_id),
  });

  const completeCheckout = useMutation({
    mutationFn: () => api.post(`/stays/${stayId}/checkout/complete`),
    onSuccess: () => setIsSuccess(true),
  });

  if (!stayId) {
    return (
      <EmptyState
        title="Select a stay to check out"
        description="Open checkout from a tenant profile with an active stay."
      />
    );
  }

  if (stay.isLoading || tenant.isLoading) {
    return <p className="text-sm text-ink-muted">Loading checkout…</p>;
  }

  if (stay.isError || !stay.data || tenant.isError || !tenant.data) {
    return <EmptyState title="Stay not found" description="Invalid stay id or API error." />;
  }

  const profile = mapApiSummaryToProfile(tenant.data);
  const deposit = stay.data.deposit;
  const paidTotal = stay.data.payments
    .filter((p) => p.status === 'PAID')
    .reduce((s, p) => s + p.amount, 0);
  const pendingTotal = stay.data.payments
    .filter((p) => p.status !== 'PAID')
    .reduce((s, p) => s + p.amount, 0);
  const refund =
    deposit != null ? Math.max(0, deposit.amount - deposit.deductions - pendingTotal) : 0;

  if (isSuccess) {
    return (
      <motion.div
        className="mx-auto max-w-2xl space-y-6 py-8 text-center"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease }}
      >
        <motion.div
          className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-success text-white"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        >
          <Check size={48} className="stroke-[3]" />
        </motion.div>
        <h1 className="font-display text-3xl font-extrabold text-ink">Checkout completed</h1>
        <Card className="text-left p-6">
          <p className="text-sm">
            <span className="text-ink-muted">Tenant:</span>{' '}
            <strong>{stay.data.full_name}</strong>
          </p>
          {deposit && (
            <p className="mt-2 text-sm">
              <span className="text-ink-muted">Refund:</span>{' '}
              <strong className="text-success">₹{refund.toLocaleString('en-IN')}</strong>
            </p>
          )}
        </Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={() => navigate('/owner')}>
            <ArrowLeft size={16} />
            Dashboard
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <FileText size={16} />
            Print receipt
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="font-display text-2xl font-bold text-ink">Check-out</h1>
      <TenantIdentityHeader profile={profile} compact />
      <Card>
        <WorkflowStepper steps={steps} currentIndex={step} />
      </Card>

      {step === 0 && (
        <Card className="grid gap-4 md:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1.5 block font-semibold">Check-out date</span>
            <input type="date" className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />
          </label>
          <label className="text-sm md:col-span-2">
            <span className="mb-1.5 block font-semibold">Notes</span>
            <textarea className="min-h-24 w-full rounded-xl border border-line px-3 py-2 text-sm" />
          </label>
        </Card>
      )}

      {step === 1 && (
        <Card className="space-y-4">
          <h3 className="font-bold text-ink">Settlement</h3>
          {stay.data.payments.length === 0 ? (
            <p className="text-sm text-ink-muted">No payment records for this stay.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {stay.data.payments.map((p) => (
                <li key={p.payment_id} className="flex justify-between py-2">
                  <span>
                    {p.payment_type} · {p.status}
                  </span>
                  <span className="font-semibold">₹{p.amount.toLocaleString('en-IN')}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-sm">
            Paid: <strong>₹{paidTotal.toLocaleString('en-IN')}</strong> · Pending:{' '}
            <strong>₹{pendingTotal.toLocaleString('en-IN')}</strong>
          </p>
          {deposit && (
            <p className="text-sm text-brand font-semibold">
              Estimated refund: ₹{refund.toLocaleString('en-IN')}
            </p>
          )}
        </Card>
      )}

      {step === 2 && (
        <Card>
          <label className="text-sm block">
            <span className="mb-1.5 block font-semibold">Feedback</span>
            <textarea className="min-h-28 w-full rounded-xl border border-line px-3 py-2 text-sm" />
          </label>
        </Card>
      )}

      {step === 3 && (
        <Card className="text-sm text-ink-muted">
          Confirm checkout for {stay.data.full_name} at {stay.data.property_name}, room{' '}
          {stay.data.room_number}.
        </Card>
      )}

      <div className="flex justify-between border-t border-line pt-4">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          Back
        </Button>
        {step < steps.length - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)}>
            Continue
            <ChevronRight size={16} />
          </Button>
        ) : (
          <Button disabled={completeCheckout.isPending} onClick={() => completeCheckout.mutate()}>
            {completeCheckout.isPending ? 'Completing…' : 'Complete checkout'}
          </Button>
        )}
      </div>
      {completeCheckout.isError && (
        <p className="text-sm text-rust">Checkout API failed. Check permissions and stay status.</p>
      )}
    </div>
  );
}
