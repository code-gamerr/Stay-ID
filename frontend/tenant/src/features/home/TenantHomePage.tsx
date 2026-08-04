import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, BedDouble, IndianRupee } from 'lucide-react';
import {
  fetchPendingCheckoutFeedback,
  fetchTenantAnnouncements,
  fetchTenantComplaints,
  fetchTenantMe,
  requestTenantCheckout,
  submitTenantCheckoutFeedback,
  submitTenantComplaintFeedback,
} from '../../api/queries';
import { TenantCheckoutFeedbackForm } from '../../components/feedback/TenantCheckoutFeedbackForm';
import { TenantHouseFeedbackForm } from '../../components/complaints/TenantHouseFeedbackForm';
import { TenantAnnouncementsPanel } from '../../components/notifications/TenantAnnouncementsPanel';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { getApiErrorMessage } from '../../lib/api';

export function TenantHomePage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ['tenant-me'], queryFn: fetchTenantMe });
  const complaints = useQuery({ queryKey: ['tenant-complaints'], queryFn: fetchTenantComplaints });
  const checkoutFeedback = useQuery({
    queryKey: ['tenant-checkout-feedback-pending'],
    queryFn: fetchPendingCheckoutFeedback,
  });
  const announcements = useQuery({
    queryKey: ['tenant-announcements'],
    queryFn: fetchTenantAnnouncements,
  });

  const submitComplaintFeedback = useMutation({
    mutationFn: ({
      complaintId,
      body,
    }: {
      complaintId: string;
      body: { rating: number; comments: string; tags?: string[] };
    }) => submitTenantComplaintFeedback(complaintId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-complaints'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-notifications'] });
    },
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
      void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
    },
  });

  const requestCheckout = useMutation({
    mutationFn: requestTenantCheckout,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-me'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-notifications'] });
      toast.push('Check-out requested', 'success');
    },
  });

  if (me.isLoading) return <p className="text-sm text-ink-muted">Loading…</p>;
  if (me.isError || !me.data) {
    return <p className="text-sm text-danger">Could not load your stay details.</p>;
  }

  const { profile, billing_summary: billing } = me.data;
  const stay = profile.current_accommodation;
  const pending = billing.current_balance.total_pending;
  const hasActiveStay = billing.has_active_stay || profile.active_stay;
  const complaintFeedbackPending = (complaints.data ?? []).filter((c) => c.feedback_required);
  const checkoutFeedbackPending = checkoutFeedback.data ?? [];
  const isCheckoutPending = billing.active_stay?.status === 'CHECKOUT_PENDING';
  const announcementsList = announcements.data ?? [];

  return (
    <div className="space-y-5">
      {/* Hero: identity + stay status */}
      <section className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {hasActiveStay ? 'Current stay' : 'Welcome'}
        </p>
        {stay ? (
          <>
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">{stay.property_name}</h1>
            <p className="text-sm text-ink-muted">
              Room {stay.room_number ?? '—'}
              {stay.city ? ` · ${stay.city}` : ''} · {profile.full_name}
            </p>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">{profile.full_name}</h1>
            <p className="text-sm text-ink-muted">No active stay. Check Stays for history.</p>
          </>
        )}
      </section>

      {/* Amount due — primary next action */}
      <Card className="!p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Amount due</p>
            <p className="font-display text-3xl font-bold text-ink">₹{pending.toLocaleString('en-IN')}</p>
            {billing.next_month ? (
              <p className="mt-1 text-xs text-ink-muted">
                Next rent ₹{billing.next_month.amount.toLocaleString('en-IN')} · {billing.next_month.due_date}
              </p>
            ) : null}
          </div>
          <div className="rounded-xl bg-brand-soft p-3 text-brand">
            <IndianRupee size={22} />
          </div>
        </div>
        <Link to="/payments" className="mt-4 block">
          <Button className="w-full gap-2">
            {pending > 0 ? 'Pay now' : 'View payments'}
            <ArrowRight size={16} />
          </Button>
        </Link>
      </Card>

      {hasActiveStay ? (
        <div className="flex gap-2">
          {!isCheckoutPending ? (
            <Button
              variant="secondary"
              className="flex-1"
              disabled={requestCheckout.isPending}
              onClick={() => {
                void requestCheckout.mutateAsync().catch((err) => {
                  toast.push(getApiErrorMessage(err, 'Could not request check-out.'), 'danger');
                });
              }}
            >
              Request check-out
            </Button>
          ) : (
            <p className="flex-1 rounded-xl border border-brand/20 bg-brand-soft px-3 py-2.5 text-center text-xs font-semibold text-brand-dark">
              Check-out requested — waiting on owner
            </p>
          )}
          <Link to="/stays" className="flex-1">
            <Button variant="outline" className="w-full gap-2">
              <BedDouble size={16} />
              Stays
            </Button>
          </Link>
        </div>
      ) : null}

      {announcementsList.length > 0 ? (
        <TenantAnnouncementsPanel announcements={announcementsList} />
      ) : null}

      {checkoutFeedbackPending.map((item) => (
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

      {complaintFeedbackPending.map((complaint) => (
        <Card key={complaint.complaint_id} className="border-brand/25 bg-brand-soft/40">
          <TenantHouseFeedbackForm
            title={`Rate ${complaint.property_name}`}
            description={`Your issue "${complaint.title}" was resolved.`}
            disabled={submitComplaintFeedback.isPending}
            onSubmit={async (body) => {
              try {
                await submitComplaintFeedback.mutateAsync({ complaintId: complaint.complaint_id, body });
                toast.push('Feedback submitted', 'success');
              } catch (err) {
                toast.push(getApiErrorMessage(err, 'Could not submit feedback.'), 'danger');
              }
            }}
          />
        </Card>
      ))}
    </div>
  );
}
