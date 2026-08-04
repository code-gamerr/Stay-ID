import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TenantIdentityHeader } from '../../../components/owner/TenantIdentityHeader';
import {
  OwnerStayFeedbackForm,
  type OwnerFeedbackInput,
} from '../../../components/owner/OwnerStayFeedbackForm';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { DatePicker } from '../../../components/ui/DatePicker';
import { TimePicker } from '../../../components/ui/TimePicker';
import { Input } from '../../../components/ui/Input';
import { WorkflowStepper } from '../../../components/ui/WorkflowStepper';
import {
  clampIsoDate,
  clampTimeToNowIfToday,
  combineLocalDateTime,
  formatDateTimeDisplay,
  nowTime24,
  todayIso,
} from '../../../lib/date-iso';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  completeCheckout,
  fetchCheckoutSettlement,
  fetchStayDetail,
  fetchTenantSummary,
} from '../../../api/queries';
import { mapApiSummaryToProfile } from '../../../types/tenantProfile';
import { getApiErrorMessage } from '../../../lib/api-errors';
import { ease } from '../../../components/motion/motion';
import { Check, ArrowLeft, ChevronRight } from 'lucide-react';

const steps = ['Confirm Exit Details', 'Settlement & Payments', 'Owner feedback (required)', 'Confirm & Complete'];

function isFeedbackValid(feedback: OwnerFeedbackInput | null): boolean {
  return Boolean(feedback && feedback.rating >= 1 && feedback.comments.trim().length >= 10);
}

function formatInr(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

export function OwnerCheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const stayId = searchParams.get('stayId') ?? '';
  const [step, setStep] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  const [feedback, setFeedback] = useState<OwnerFeedbackInput | null>(null);
  const [checkoutDate, setCheckoutDate] = useState('');
  const [checkoutTime, setCheckoutTime] = useState(nowTime24);
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [depositDeductions, setDepositDeductions] = useState('');
  const [stepError, setStepError] = useState<string>();
  const queryClient = useQueryClient();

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

  const checkoutMin = stay.data?.checkin_at?.slice(0, 10);
  const checkoutMax = todayIso();

  useEffect(() => {
    if (!stay.data) return;
    const nextDate = clampIsoDate(checkoutMax, checkoutMin, checkoutMax);
    setCheckoutDate(nextDate);
    setCheckoutTime(clampTimeToNowIfToday(nextDate, nowTime24(), checkoutMax));
    const d = stay.data.deposit?.deductions;
    if (d != null && d > 0) setDepositDeductions(String(d));
  }, [stay.data?.stay_id, checkoutMin, checkoutMax]);

  const checkoutAtIso =
    checkoutDate && checkoutTime ? combineLocalDateTime(checkoutDate, checkoutTime) : '';
  const maxTimeToday = checkoutDate === checkoutMax ? nowTime24() : undefined;

  const deductionsNum =
    depositDeductions.trim() === '' ? undefined : Math.max(0, Number(depositDeductions) || 0);

  const settlement = useQuery({
    queryKey: ['checkout-settlement', stayId, checkoutAtIso, deductionsNum],
    queryFn: () =>
      fetchCheckoutSettlement(stayId, {
        checkout_at: checkoutAtIso,
        ...(deductionsNum != null ? { deposit_deductions: deductionsNum } : {}),
      }),
    enabled: Boolean(stayId && checkoutAtIso && step >= 1),
  });

  const completeCheckoutMutation = useMutation({
    mutationFn: (payload: {
      feedback: OwnerFeedbackInput;
      checkoutAt: string;
      notes?: string;
      depositDeductions?: number;
    }) =>
      completeCheckout(stayId, {
        rating: payload.feedback.rating,
        comments: payload.feedback.comments,
        tags: payload.feedback.tags,
        checkout_at: payload.checkoutAt,
        notes: payload.notes,
        deposit_deductions: payload.depositDeductions,
      }),
    onSuccess: () => {
      if (stay.data?.user_id) {
        void queryClient.invalidateQueries({ queryKey: ['tenant-accommodation', stay.data.user_id] });
        void queryClient.invalidateQueries({ queryKey: ['tenant-summary', stay.data.user_id] });
        void queryClient.invalidateQueries({ queryKey: ['tenant-payment-summary', stay.data.user_id] });
      }
      setIsSuccess(true);
    },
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
  const settlementData = settlement.data;
  const estimatedRefund = settlementData?.estimated_refund ?? 0;

  function goNext() {
    setStepError(undefined);
    if (step === 0 && (!checkoutDate || !checkoutTime)) {
      setStepError('Select check-out date and time.');
      return;
    }
    if (step === 0 && stay.data && checkoutAtIso) {
      const at = new Date(checkoutAtIso);
      if (at.getTime() > Date.now()) {
        setStepError('Check-out time cannot be in the future.');
        return;
      }
      if (at.getTime() < new Date(stay.data.checkin_at).getTime()) {
        setStepError('Check-out time cannot be before check-in.');
        return;
      }
    }
    if (step === 2 && !isFeedbackValid(feedback)) {
      setStepError('Owner feedback is required: pick a star rating and write at least 10 characters.');
      return;
    }
    setStep((s) => s + 1);
  }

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
        <Card className="p-6 text-left">
          <p className="text-sm">
            <span className="text-ink-muted">Tenant:</span>{' '}
            <strong>{stay.data!.full_name}</strong>
          </p>
          {checkoutAtIso && (
            <p className="mt-2 text-sm">
              <span className="text-ink-muted">Check-out:</span>{' '}
              <strong>{formatDateTimeDisplay(checkoutAtIso)}</strong>
            </p>
          )}
          {feedback && (
            <p className="mt-2 text-sm">
              <span className="text-ink-muted">Your feedback:</span>{' '}
              <strong>{feedback.rating}/5</strong> — {feedback.comments}
            </p>
          )}
          {deposit && (
            <p className="mt-2 text-sm">
              <span className="text-ink-muted">Refund:</span>{' '}
              <strong className="text-success">{formatInr(estimatedRefund)}</strong>
            </p>
          )}
        </Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={() => navigate(`/owner/tenants/${stay.data!.user_id}`)}>
            View tenant profile
          </Button>
          <Button variant="secondary" onClick={() => navigate('/owner')}>
            <ArrowLeft size={16} />
            Dashboard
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
        <Card className="p-0">
          <div className="border-b border-line/70 bg-gradient-to-br from-brand/5 via-white to-slate-50/80 px-6 py-4">
            <h3 className="font-semibold text-ink">Confirm exit details</h3>
            <p className="mt-0.5 text-sm text-ink-muted">Record when the tenant is leaving and any notes.</p>
          </div>
          <div className="grid gap-5 overflow-visible p-6 md:grid-cols-2">
            <DatePicker
              label="Check-out date"
              value={checkoutDate}
              onChange={(d) => {
                const next = clampIsoDate(d, checkoutMin, checkoutMax);
                setCheckoutDate(next);
                setCheckoutTime((t) => clampTimeToNowIfToday(next, t, checkoutMax));
              }}
              min={checkoutMin}
              max={checkoutMax}
              hint={
                checkoutMin
                  ? `Between ${checkoutMin} and today (${checkoutMax})`
                  : `On or before today (${checkoutMax})`
              }
              required
            />
            <TimePicker
              label="Check-out time"
              value={checkoutTime}
              onChange={(t) =>
                setCheckoutTime(clampTimeToNowIfToday(checkoutDate, t, checkoutMax))
              }
              maxTime={maxTimeToday}
              hint={maxTimeToday ? 'Cannot be later than the current time today' : undefined}
              required
            />
            <div className="md:col-span-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  Notes
                </span>
                <textarea
                  value={checkoutNotes}
                  onChange={(e) => setCheckoutNotes(e.target.value)}
                  placeholder="Optional — keys returned, room condition, forwarding address…"
                  className="touch-input min-h-28 w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink shadow-sm transition-all placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
                />
              </label>
            </div>
          </div>
        </Card>
      )}

      {step === 1 && (
        <Card className="space-y-4">
          <div>
            <h3 className="font-bold text-ink">Settlement</h3>
            <p className="mt-0.5 text-sm text-ink-muted">
              Based on check-out date, pending payments, and your billing settings.
            </p>
          </div>

          {settlement.isLoading && (
            <p className="text-sm text-ink-muted">Calculating settlement…</p>
          )}
          {settlement.isError && (
            <p className="text-sm text-rust">
              {getApiErrorMessage(settlement.error, 'Could not load settlement.')}
            </p>
          )}

          {settlementData && (
            <>
              {settlementData.rent_waived_by_cutoff && (
                <p className="rounded-lg bg-brand/10 px-3 py-2 text-sm text-brand">
                  Monthly rent is waived — check-out is on or before day{' '}
                  {settlementData.policy.rent_settlement_cutoff_day} of the month.
                </p>
              )}

              {settlementData.lines.length === 0 ? (
                <p className="text-sm text-ink-muted">No pending balances for this stay.</p>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {settlementData.lines.map((line) => (
                    <li key={line.payment_id} className="flex justify-between gap-3 py-2">
                      <span>
                        {line.label}
                        {line.waived ? (
                          <span className="ml-1.5 text-xs font-semibold text-brand">(waived)</span>
                        ) : line.overdue ? (
                          <span className="ml-1.5 text-xs font-semibold text-rust">(overdue)</span>
                        ) : null}
                      </span>
                      <span className="text-right font-semibold">
                        {line.waived ? (
                          <span className="text-ink-muted line-through">
                            {formatInr(line.pending_amount)}
                          </span>
                        ) : (
                          <>
                            {formatInr(line.pending_amount)}
                            {line.late_fee > 0 && (
                              <span className="block text-xs font-semibold text-rust">
                                + {formatInr(line.late_fee)} late fee
                              </span>
                            )}
                          </>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="rounded-xl border border-line/80 bg-slate-50/80 px-4 py-3 text-sm">
                <p>
                  Amount due at checkout:{' '}
                  <strong className="text-ink">{formatInr(settlementData.amount_due)}</strong>
                </p>
                {settlementData.total_late_fee > 0 && (
                  <p className="mt-1 text-ink-muted">
                    Includes {formatInr(settlementData.total_late_fee)} in late fees (
                    {settlementData.policy.late_fee_percent}% +{' '}
                    {formatInr(settlementData.policy.late_fee_fixed)} per overdue line)
                  </p>
                )}
              </div>

              {deposit && (
                <div className="space-y-3 border-t border-line pt-4">
                  <Input
                    label="Deposit deductions (₹)"
                    type="number"
                    min={0}
                    max={deposit.amount}
                    value={depositDeductions}
                    onChange={(e) => setDepositDeductions(e.target.value)}
                    hint={`Held deposit: ${formatInr(deposit.amount)}. Deduct for damages or unpaid dues before refund.`}
                  />
                  <p className="text-sm">
                    <span className="text-ink-muted">Deposit held:</span>{' '}
                    <strong>{formatInr(deposit.amount)}</strong>
                    {deductionsNum != null && deductionsNum > 0 && (
                      <>
                        {' '}
                        · <span className="text-ink-muted">Deductions:</span>{' '}
                        <strong>{formatInr(deductionsNum)}</strong>
                      </>
                    )}
                  </p>
                  <p className="text-sm font-semibold text-brand">
                    Estimated refund: {formatInr(estimatedRefund)}
                  </p>
                </div>
              )}

              {!deposit && settlementData.amount_due === 0 && (
                <p className="text-sm font-semibold text-success">Nothing to settle at checkout.</p>
              )}
            </>
          )}
        </Card>
      )}

      {step === 2 && (
        <Card>
          <OwnerStayFeedbackForm
            hideSubmitButton
            description="Rate this tenant and add comments (at least 10 characters). This appears on their profile after checkout."
            onValuesChange={(data) => {
              setFeedback(data);
              setStepError(undefined);
            }}
            onSubmit={async (data) => {
              setFeedback(data);
              setStepError(undefined);
            }}
          />
          {feedback && isFeedbackValid(feedback) && (
            <p className="mt-4 text-sm font-semibold text-success">
              Feedback ready — continue to review and complete checkout.
            </p>
          )}
        </Card>
      )}

      {step === 3 && (
        <Card className="space-y-3 text-sm text-ink-muted">
          <p>
            Confirm checkout for <strong className="text-ink">{stay.data.full_name}</strong> at{' '}
            <strong className="text-ink">{stay.data.property_name}</strong>, room{' '}
            {stay.data.room_number}.
          </p>
          {checkoutAtIso && (
            <p>
              Check-out:{' '}
              <strong className="text-ink">{formatDateTimeDisplay(checkoutAtIso)}</strong>
            </p>
          )}
          {checkoutNotes.trim() && (
            <p>
              Notes: <span className="text-ink">{checkoutNotes.trim()}</span>
            </p>
          )}
          {settlementData && (
            <p>
              Settlement due:{' '}
              <strong className="text-ink">{formatInr(settlementData.amount_due)}</strong>
              {deposit && (
                <>
                  {' '}
                  · Refund:{' '}
                  <strong className="text-success">{formatInr(estimatedRefund)}</strong>
                </>
              )}
            </p>
          )}
          {feedback && (
            <p>
              Your feedback: <strong className="text-ink">{feedback.rating}/5</strong> —{' '}
              {feedback.comments}
            </p>
          )}
        </Card>
      )}

      {stepError && <p className="text-sm text-rust">{stepError}</p>}

      <div className="flex justify-between border-t border-line pt-4">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          Back
        </Button>
        {step < steps.length - 1 ? (
          <Button onClick={goNext}>
            Continue
            <ChevronRight size={16} />
          </Button>
        ) : (
          <Button
            disabled={completeCheckoutMutation.isPending || !isFeedbackValid(feedback)}
            onClick={() => {
              if (!isFeedbackValid(feedback)) {
                setStepError('Complete the feedback step before finishing checkout.');
                setStep(2);
                return;
              }
              completeCheckoutMutation.mutate({
                feedback: feedback!,
                checkoutAt: checkoutAtIso,
                notes: checkoutNotes.trim() || undefined,
                depositDeductions: deductionsNum,
              });
            }}
          >
            {completeCheckoutMutation.isPending ? 'Completing…' : 'Complete checkout'}
          </Button>
        )}
      </div>
      {completeCheckoutMutation.isError && (
        <p className="text-sm text-rust">
          {getApiErrorMessage(completeCheckoutMutation.error, 'Checkout failed. Check stay status and feedback.')}
        </p>
      )}
    </div>
  );
}
