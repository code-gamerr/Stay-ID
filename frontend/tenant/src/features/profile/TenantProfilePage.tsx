import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Headphones, LogOut } from 'lucide-react';
import {
  fetchPendingCheckoutFeedback,
  fetchTenantMe,
  submitTenantCheckoutFeedback,
} from '../../api/queries';
import { TenantCheckoutFeedbackForm } from '../../components/feedback/TenantCheckoutFeedbackForm';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useToast } from '../../components/ui/Toast';
import { useSessionStore } from '../../store/session';
import { getApiErrorMessage } from '../../lib/api';

function formatDate(value?: string | null) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatGender(value?: string | null) {
  if (!value) return '—';
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function TenantProfilePage() {
  const toast = useToast();
  const clearSession = useSessionStore((s) => s.clearSession);
  const phone = useSessionStore((s) => s.phone);
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });
  const checkoutFeedback = useQuery({
    queryKey: ['tenant-checkout-feedback-pending'],
    queryFn: fetchPendingCheckoutFeedback,
  });

  const submitCheckoutFeedback = useMutation({
    mutationFn: ({
      stayId,
      body,
    }: {
      stayId: string;
      body: {
        overall_rating: number;
        cleanliness_rating: number;
        management_rating: number;
        would_recommend_rating: number;
        comments?: string;
      };
    }) => submitTenantCheckoutFeedback(stayId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-checkout-feedback-pending'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-notifications'] });
    },
  });

  const profile = me.data?.profile;
  const totals = me.data?.billing_summary.totals;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">Profile</h1>
        <p className="text-sm text-ink-muted">Account details, deposit, and help.</p>
      </div>

      {(checkoutFeedback.data ?? []).map((item) => (
        <Card key={item.stay_id} className="border-success/25 bg-emerald-50/50">
          <TenantCheckoutFeedbackForm
            propertyName={item.property_name}
            disabled={submitCheckoutFeedback.isPending}
            onSubmit={async (body) => {
              try {
                await submitCheckoutFeedback.mutateAsync({ stayId: item.stay_id, body });
                toast.push('Thanks for your feedback', 'success');
              } catch (err) {
                toast.push(getApiErrorMessage(err, 'Could not submit stay feedback.'), 'danger');
              }
            }}
          />
        </Card>
      ))}

      <Card className="space-y-2">
        <p className="text-xs font-bold uppercase text-ink-muted">Account</p>
        <p className="font-semibold text-ink">{profile?.full_name ?? '—'}</p>
        <p className="text-sm text-ink-muted">{phone ?? me.data?.phone ?? profile?.phone ?? '—'}</p>
        {profile?.email ? <p className="text-sm text-ink-muted">{profile.email}</p> : null}
        <p className="text-xs text-ink-faint">
          PIN {me.data?.pin_set ? 'is set' : 'not set'} · Contact PG owner to update Aadhaar details
        </p>
      </Card>

      <Card className="space-y-3">
        <p className="text-xs font-bold uppercase text-ink-muted">Personal details</p>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          <div>
            <dt className="text-ink-faint">Date of birth</dt>
            <dd className="font-medium text-ink">{formatDate(profile?.dob)}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Gender</dt>
            <dd className="font-medium text-ink">{formatGender(profile?.gender)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-ink-faint">Father&apos;s name</dt>
            <dd className="font-medium text-ink">{profile?.father_name ?? '—'}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-ink-faint">Occupation</dt>
            <dd className="font-medium text-ink">{profile?.occupation ?? '—'}</dd>
          </div>
        </dl>
      </Card>

      <Card className="space-y-2">
        <p className="text-xs font-bold uppercase text-ink-muted">Address</p>
        <p className="text-sm text-ink">
          {[profile?.address_line_1, profile?.address_line_2].filter(Boolean).join(', ') || '—'}
        </p>
        <p className="text-sm text-ink-muted">
          {[profile?.city, profile?.state, profile?.pincode].filter(Boolean).join(', ') || '—'}
        </p>
      </Card>

      <Card className="space-y-2">
        <p className="text-xs font-bold uppercase text-ink-muted">Emergency contact</p>
        <p className="text-sm font-medium text-ink">{profile?.emergency_name ?? '—'}</p>
        <p className="text-sm text-ink-muted">{profile?.emergency_phone ?? '—'}</p>
      </Card>

      {me.data?.deposit_summary ? (
        <Card className="space-y-1">
          <p className="text-xs font-bold uppercase text-ink-muted">Security deposit</p>
          <p className="text-sm text-ink">
            Held: <strong>₹{me.data.deposit_summary.amount_held.toLocaleString('en-IN')}</strong>
            {me.data.deposit_summary.deductions > 0 ? (
              <span className="text-danger">
                {' '}
                · Deductions ₹{me.data.deposit_summary.deductions.toLocaleString('en-IN')}
              </span>
            ) : null}
          </p>
          <p className="text-xs text-ink-muted">
            Refundable estimate: ₹{me.data.deposit_summary.refundable_estimate.toLocaleString('en-IN')} ·{' '}
            {me.data.deposit_summary.status}
          </p>
        </Card>
      ) : null}

      {totals ? (
        <Card className="space-y-1">
          <p className="text-xs font-bold uppercase text-ink-muted">Payment summary</p>
          <p className="text-sm text-ink">
            Total paid: <strong>₹{totals.total_paid.toLocaleString('en-IN')}</strong>
          </p>
          {totals.total_pending > 0 ? (
            <p className="text-sm text-danger">Pending: ₹{totals.total_pending.toLocaleString('en-IN')}</p>
          ) : null}
          <p className="text-xs text-ink-faint">{totals.payment_count} payment records</p>
        </Card>
      ) : null}

      <Link to="/help" className="block no-underline">
        <Card className="flex items-center gap-3 hover:border-brand/40">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Headphones size={20} />
          </div>
          <div>
            <p className="font-semibold text-ink">Help & support</p>
            <p className="text-xs text-ink-muted">Maintenance, PG complaints, nexStayIn support</p>
          </div>
        </Card>
      </Link>

      <Link to="/stays" className="block text-center text-sm font-semibold text-brand">
        View full stay history
      </Link>

      <Button
        variant="secondary"
        className="w-full gap-2"
        onClick={() => {
          clearSession();
          window.location.assign('/login');
        }}
      >
        <LogOut size={16} />
        Sign out
      </Button>
    </div>
  );
}
