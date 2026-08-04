import { useQuery } from '@tanstack/react-query';
import {
  fetchAdminPropertyCheckoutFeedback,
  fetchAdminPropertyHouseFeedback,
  fetchAdminOwnerQuality,
} from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { DataTable } from '../../../components/ui/DataTable';
import { Badge } from '../../../components/ui/Badge';

export function AdminModerationPage() {
  const complaintFeedback = useQuery({
    queryKey: ['admin-property-house-feedback'],
    queryFn: fetchAdminPropertyHouseFeedback,
  });
  const checkoutFeedback = useQuery({
    queryKey: ['admin-property-checkout-feedback'],
    queryFn: fetchAdminPropertyCheckoutFeedback,
  });
  const ownerQuality = useQuery({
    queryKey: ['admin-owner-quality'],
    queryFn: fetchAdminOwnerQuality,
  });

  return (
    <>
      <PageHeader
        title="Moderation"
        description="Tenant feedback on PG quality — after check-out and resolved complaints."
      />

      <Card className="mb-6 space-y-4">
        <div>
          <h2 className="font-semibold text-ink">Owner quality scores</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Combined from check-out ratings (out of 10) and resolved-complaint house feedback (out of 5).
          </p>
        </div>
        {ownerQuality.isLoading ? (
          <p className="text-sm text-ink-muted">Loading scores…</p>
        ) : (
          <DataTable
            columns={[
              { key: 'owner_name', header: 'Owner' },
              {
                key: 'quality_score',
                header: 'Score',
                render: (row) => (
                  <Badge tone={(Number(row.quality_score) ?? 0) >= 70 ? 'success' : 'warn'}>
                    {row.quality_score != null ? `${String(row.quality_score)}/100` : '—'}
                  </Badge>
                ),
              },
              {
                key: 'checkout_avg_overall',
                header: 'Check-out avg',
                render: (row) =>
                  row.checkout_avg_overall != null ? `${Number(row.checkout_avg_overall).toFixed(1)}/10` : '—',
              },
              {
                key: 'open_complaints',
                header: 'Open issues',
                render: (row) => String(row.open_complaints),
              },
            ]}
            rows={(ownerQuality.data as Record<string, unknown>[]) ?? []}
            emptyMessage="No owner feedback yet"
          />
        )}
      </Card>

      <Card className="mb-6 space-y-4">
        <div>
          <h2 className="font-semibold text-ink">Check-out stay feedback</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Tenants rate their stay out of 10 after owner completes check-out. Stored per property for admin review.
          </p>
        </div>

        {checkoutFeedback.isLoading ? (
          <p className="text-sm text-ink-muted">Loading check-out feedback…</p>
        ) : checkoutFeedback.isError ? (
          <p className="text-sm text-rust">Could not load check-out feedback.</p>
        ) : (
          <DataTable
            columns={[
              {
                key: 'created_at',
                header: 'Date',
                render: (row) => (
                  <span className="whitespace-nowrap text-xs text-ink-muted">
                    {new Date(String(row.created_at)).toLocaleString('en-IN')}
                  </span>
                ),
              },
              {
                key: 'property_name',
                header: 'Property',
                render: (row) => (
                  <div>
                    <p className="font-medium text-ink">{String(row.property_name)}</p>
                    <p className="text-xs text-ink-muted">
                      {String(row.owner_name ?? '—')}
                      {row.room_number ? ` · Room ${String(row.room_number)}` : ''}
                    </p>
                  </div>
                ),
              },
              {
                key: 'tenant_name',
                header: 'Tenant',
                render: (row) => (
                  <div>
                    <p className="font-medium text-ink">{String(row.tenant_name ?? '—')}</p>
                    <p className="text-xs text-ink-muted">{String(row.tenant_phone ?? '')}</p>
                  </div>
                ),
              },
              {
                key: 'overall_rating',
                header: 'Overall',
                render: (row) => (
                  <Badge tone="brand">{String(row.overall_rating)}/10</Badge>
                ),
              },
              {
                key: 'cleanliness_rating',
                header: 'Cleanliness',
                render: (row) => <span>{String(row.cleanliness_rating)}/10</span>,
              },
              {
                key: 'management_rating',
                header: 'Management',
                render: (row) => <span>{String(row.management_rating)}/10</span>,
              },
              {
                key: 'would_recommend_rating',
                header: 'Recommend',
                render: (row) => <span>{String(row.would_recommend_rating)}/10</span>,
              },
              {
                key: 'comments',
                header: 'Comments',
                render: (row) => (
                  <p className="max-w-sm whitespace-pre-wrap text-sm text-ink-muted">
                    {String(row.comments ?? '—')}
                  </p>
                ),
              },
            ]}
            rows={(checkoutFeedback.data ?? []) as Record<string, unknown>[]}
            emptyMessage="No check-out feedback yet."
          />
        )}
      </Card>

      <Card className="space-y-4">
        <div>
          <h2 className="font-semibold text-ink">PG house feedback (complaints)</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Submitted when owners mark complaints as resolved.
          </p>
        </div>

        {complaintFeedback.isLoading ? (
          <p className="text-sm text-ink-muted">Loading feedback…</p>
        ) : complaintFeedback.isError ? (
          <p className="text-sm text-rust">Could not load PG house feedback.</p>
        ) : (
          <DataTable
            columns={[
              {
                key: 'created_at',
                header: 'Date',
                render: (row) => (
                  <span className="whitespace-nowrap text-xs text-ink-muted">
                    {new Date(String(row.created_at)).toLocaleString('en-IN')}
                  </span>
                ),
              },
              {
                key: 'property_name',
                header: 'Property',
                render: (row) => (
                  <div>
                    <p className="font-medium text-ink">{String(row.property_name)}</p>
                    <p className="text-xs text-ink-muted">{String(row.owner_name ?? '—')}</p>
                  </div>
                ),
              },
              {
                key: 'tenant_name',
                header: 'Tenant',
                render: (row) => (
                  <div>
                    <p className="font-medium text-ink">{String(row.tenant_name ?? '—')}</p>
                    <p className="text-xs text-ink-muted">{String(row.tenant_phone ?? '')}</p>
                  </div>
                ),
              },
              {
                key: 'complaint_title',
                header: 'Complaint',
                render: (row) => (
                  <div className="max-w-xs">
                    <p className="font-medium text-ink">{String(row.complaint_title)}</p>
                    <Badge tone="neutral">{String(row.complaint_status)}</Badge>
                  </div>
                ),
              },
              {
                key: 'rating',
                header: 'Rating',
                render: (row) => <span className="font-semibold text-ink">{String(row.rating)}/5</span>,
              },
              {
                key: 'comments',
                header: 'Feedback',
                render: (row) => (
                  <p className="max-w-sm whitespace-pre-wrap text-sm text-ink-muted">{String(row.comments)}</p>
                ),
              },
            ]}
            rows={(complaintFeedback.data ?? []) as Record<string, unknown>[]}
            emptyMessage="No PG house feedback yet."
          />
        )}
      </Card>
    </>
  );
}
