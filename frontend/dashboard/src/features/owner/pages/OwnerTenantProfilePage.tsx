import { useParams, Link, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, ArrowRightLeft, Link2, LogOut, UserPlus } from 'lucide-react';
import { useGoBack } from '../../../lib/use-go-back';
import {
  createTenantAppInvite,
  fetchProperties,
  fetchTenantAccommodationHistory,
  fetchTenantPaymentSummary,
  fetchTenantSummary,
  submitOwnerStayFeedback,
  transferStay,
} from '../../../api/queries';
import { TenantBillingPanel } from '../../../components/owner/TenantBillingPanel';
import type { OwnerFeedbackInput } from '../../../components/owner/OwnerStayFeedbackForm';
import { mapApiSummaryToProfile } from '../../../types/tenantProfile';
import { TenantAccommodationHistory } from '../../../components/owner/TenantAccommodationHistory';
import { TenantIdentityHeader } from '../../../components/owner/TenantIdentityHeader';
import { TransferStayModal } from '../../../components/owner/TransferStayModal';
import { TenantAppInviteModal, type TenantAppInviteData } from '../../../components/owner/TenantAppInviteModal';
import { VerificationChecklist } from '../../../components/owner/VerificationChecklist';
import { TrustRiskPanel } from '../../../components/owner/TrustRiskPanel';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { tenantAppPublished } from '../../../lib/feature-flags';
import { getApiErrorMessage } from '../../../lib/api-errors';

export function OwnerTenantProfilePage() {
  const { userId } = useParams();
  const goBack = useGoBack('/owner/tenants');
  const location = useLocation();
  const checkinBanner = (location.state as { checkinComplete?: boolean } | null)?.checkinComplete;
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferError, setTransferError] = useState<string>();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteData, setInviteData] = useState<TenantAppInviteData | null>(null);
  const [inviteError, setInviteError] = useState<string>();

  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });

  const summary = useQuery({
    queryKey: ['tenant-summary', userId],
    queryFn: () => fetchTenantSummary(userId!),
    enabled: Boolean(userId),
  });

  const queryClient = useQueryClient();

  const accommodation = useQuery({
    queryKey: ['tenant-accommodation', userId],
    queryFn: () => fetchTenantAccommodationHistory(userId!),
    enabled: Boolean(userId),
  });

  const billing = useQuery({
    queryKey: ['tenant-payment-summary', userId],
    queryFn: () => fetchTenantPaymentSummary(userId!),
    enabled: Boolean(userId),
  });

  const submitFeedback = useMutation({
    mutationFn: ({ stayId, body }: { stayId: string; body: OwnerFeedbackInput }) =>
      submitOwnerStayFeedback(stayId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-accommodation', userId] });
    },
  });

  const transfer = useMutation({
    mutationFn: ({ stayId, roomId }: { stayId: string; roomId: string }) =>
      transferStay(stayId, { roomId }),
    onSuccess: () => {
      setTransferOpen(false);
      setTransferError(undefined);
      void queryClient.invalidateQueries({ queryKey: ['tenant-summary', userId] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-accommodation', userId] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-payment-summary', userId] });
    },
    onError: (err) => setTransferError(getApiErrorMessage(err, 'Could not transfer stay.')),
  });

  const inviteTenant = useMutation({
    mutationFn: () => createTenantAppInvite(userId!),
    onSuccess: (data) => {
      setInviteError(undefined);
      setInviteData(data);
      setInviteOpen(true);
    },
    onError: (err) => {
      setInviteError(getApiErrorMessage(err, 'Could not create invite.'));
      setInviteOpen(false);
    },
  });

  if (!userId) {
    return <EmptyState title="Invalid tenant" description="No tenant id in URL." />;
  }

  if (summary.isLoading) {
    return <p className="text-sm text-ink-muted">Loading tenant…</p>;
  }

  if (summary.isError || !summary.data) {
    return (
      <EmptyState
        title="Tenant not found"
        description="This user id does not exist or you lack permission to view it."
      />
    );
  }

  const profile = mapApiSummaryToProfile(summary.data);
  const history = accommodation.data?.history ?? [];
  const activeStay = history.find(
    (s) => s.status === 'ACTIVE' || s.status === 'CHECKOUT_PENDING',
  );
  const canTransfer =
    activeStay?.is_your_property &&
    (activeStay.status === 'ACTIVE' || activeStay.status === 'CHECKOUT_PENDING');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={goBack}
          className="flex items-center gap-1.5 text-xs font-bold text-ink-muted hover:text-brand"
        >
          <ArrowLeft size={16} />
          Back to tenants
        </button>
        <div className="flex flex-wrap gap-2">
          {tenantAppPublished && (
            <Button
              variant="secondary"
              className="gap-2"
              disabled={inviteTenant.isPending}
              onClick={() => inviteTenant.mutate()}
            >
              <Link2 size={16} />
              Invite to app
            </Button>
          )}
          {canTransfer && activeStay && (
            <Button variant="secondary" className="gap-2" onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft size={16} />
              Transfer room
            </Button>
          )}
          {activeStay ? (
            <Link to={`/owner/checkout?stayId=${activeStay.stay_id}`}>
              <Button className="gap-2">
                <LogOut size={16} />
                Check-out
              </Button>
            </Link>
          ) : (
            <Link to={`/owner/check-in?userId=${userId}`}>
              <Button variant="secondary" className="gap-2">
                <UserPlus size={16} />
                Check-in
              </Button>
            </Link>
          )}
        </div>
      </div>

      {checkinBanner ? (
        <p className="rounded-xl border border-success/25 bg-success/10 px-4 py-2 text-sm text-success">
          Check-in completed successfully.
        </p>
      ) : null}

      {inviteError ? (
        <p className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-2 text-sm text-danger">
          {inviteError}
        </p>
      ) : null}

      <TenantIdentityHeader profile={profile} />

      <div className="grid gap-4 lg:grid-cols-2">
        <VerificationChecklist items={profile.verifications} />
        <TrustRiskPanel profile={profile} />
      </div>

      {billing.isLoading && (
        <p className="text-sm text-ink-muted">Loading rent & payment details…</p>
      )}
      {billing.isError && (
        <EmptyState
          title="Could not load payment summary"
          description="Try refreshing the page."
        />
      )}
      {billing.data && <TenantBillingPanel summary={billing.data} />}

      {accommodation.isLoading && (
        <p className="text-sm text-ink-muted">Loading accommodation history…</p>
      )}
      {accommodation.isError && (
        <EmptyState
          title="Could not load stay history"
          description="Try refreshing the page."
        />
      )}
      {accommodation.data && (
        <TenantAccommodationHistory
          history={history}
          description={`${accommodation.data.total_stays} stay${
            accommodation.data.total_stays === 1 ? '' : 's'
          } on nexStayIn — including PGs and hostels you operate and others on the platform.`}
          feedbackSubmitting={submitFeedback.isPending}
          onSubmitFeedback={async (stayId, body) => {
            await submitFeedback.mutateAsync({ stayId, body });
          }}
        />
      )}

      {canTransfer && activeStay && (
        <TransferStayModal
          open={transferOpen}
          stayId={activeStay.stay_id}
          userId={userId}
          propertyId={activeStay.property_id}
          currentRoomNumber={activeStay.room_number}
          properties={properties.data}
          submitting={transfer.isPending}
          error={transferError}
          onClose={() => {
            setTransferOpen(false);
            setTransferError(undefined);
          }}
          onConfirm={({ roomId }) => transfer.mutate({ stayId: activeStay.stay_id, roomId })}
        />
      )}

      <TenantAppInviteModal
        open={inviteOpen}
        invite={inviteData}
        onClose={() => {
          setInviteOpen(false);
          setInviteData(null);
        }}
      />

    </div>
  );
}
