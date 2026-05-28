import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { fetchStays, fetchTenantSummary } from '../../../api/queries';
import { mapApiSummaryToProfile } from '../../../types/tenantProfile';
import { TenantIdentityHeader } from '../../../components/owner/TenantIdentityHeader';
import { VerificationChecklist } from '../../../components/owner/VerificationChecklist';
import { TrustRiskPanel } from '../../../components/owner/TrustRiskPanel';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';

export function OwnerTenantProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const summary = useQuery({
    queryKey: ['tenant-summary', userId],
    queryFn: () => fetchTenantSummary(userId!),
    enabled: Boolean(userId),
  });

  const stays = useQuery({
    queryKey: ['tenant-stays', userId],
    queryFn: () => fetchStays({ userId }),
    enabled: Boolean(userId),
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
  const activeStay = stays.data?.find((s) => s.status === 'ACTIVE' || s.status === 'CHECKOUT_PENDING');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <button
        type="button"
        onClick={() => navigate('/owner/tenants')}
        className="flex items-center gap-1.5 text-xs font-bold text-ink-muted hover:text-brand"
      >
        <ArrowLeft size={16} />
        Back to tenants
      </button>

      <TenantIdentityHeader profile={profile} />

      <div className="grid gap-5 lg:grid-cols-2">
        <VerificationChecklist items={profile.verifications} />
        <TrustRiskPanel profile={profile} />
      </div>

      <Card>
        <h3 className="mb-4 font-display text-base font-bold text-ink">Stay history</h3>
        {!stays.data?.length ? (
          <EmptyState title="No stays" description="No stay records for this tenant yet." />
        ) : (
          <ul className="divide-y divide-line text-sm">
            {stays.data.map((s) => (
              <li key={s.stay_id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-semibold text-ink">
                    {s.property_name} · Room {s.room_number}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Check-in {new Date(s.checkin_at).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={s.status === 'ACTIVE' ? 'success' : 'neutral'}>{s.status}</Badge>
                  {(s.status === 'ACTIVE' || s.status === 'CHECKOUT_PENDING') && (
                    <Link to={`/owner/checkout?stayId=${s.stay_id}`}>
                      <Button size="sm" variant="outline">
                        Check out
                      </Button>
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {activeStay && (
        <div className="flex justify-end">
          <Link to={`/owner/checkout?stayId=${activeStay.stay_id}`}>
            <Button>Start checkout</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
