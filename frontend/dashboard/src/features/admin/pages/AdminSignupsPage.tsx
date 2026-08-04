import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchAdminSalesLeads, fetchAdminSignups } from '../../../api/signup';

export function AdminSignupsPage() {
  const [signupStatus, setSignupStatus] = useState('');
  const signups = useQuery({ queryKey: ['admin-signups'], queryFn: fetchAdminSignups });
  const leads = useQuery({ queryKey: ['admin-sales-leads'], queryFn: fetchAdminSalesLeads });

  const filteredSignups = useMemo(() => {
    const rows = (signups.data as SignupRow[] | undefined) ?? [];
    if (!signupStatus) return rows;
    return rows.filter((s) => s.status === signupStatus);
  }, [signups.data, signupStatus]);

  const signupStatuses = useMemo(() => {
    const set = new Set<string>();
    for (const s of (signups.data as SignupRow[] | undefined) ?? []) set.add(s.status);
    return [...set].sort();
  }, [signups.data]);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <PageHeader
        title="Signups & sales"
        description="Self-serve owner subscriptions, payment status, and enterprise contact requests (synced to Google Sheets when configured)."
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className="font-display font-bold text-ink">Owner signups</h3>
          {signupStatuses.length > 0 && (
            <select
              value={signupStatus}
              onChange={(e) => setSignupStatus(e.target.value)}
              className="rounded-xl border border-line bg-white px-3 py-2 text-sm"
            >
              <option value="">All statuses</option>
              {signupStatuses.map((st) => (
                <option key={st} value={st}>
                  {st.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          )}
        </div>
        {signups.isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
        {signups.isError && <EmptyState title="Could not load signups" />}
        {!signups.isLoading && filteredSignups.length === 0 && (
          <EmptyState title="No signups yet" description="Self-serve signups appear here after someone completes checkout." />
        )}
        <div className="space-y-3">
          {filteredSignups.map((s) => (
            <Card key={s.signup_id} className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{s.full_name}</p>
                <p className="text-xs text-ink-muted">
                  {s.email} · {s.phone}
                </p>
                <p className="mt-1 text-xs text-ink-faint">
                  {s.plan} · {s.billing_cycle} · ₹{s.amount_inr}
                  {s.owner_id ? ` · owner ${s.owner_id.slice(0, 8)}…` : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone={statusTone(s.status)}>{s.status}</Badge>
                {s.credentials_viewed && <Badge tone="success">Creds viewed</Badge>}
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="font-display font-bold text-ink">Contact sales leads</h3>
        {leads.isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
        {leads.isError && <EmptyState title="Could not load sales leads" />}
        {!leads.isLoading && leads.data?.length === 0 && (
          <EmptyState title="No leads yet" description="Enterprise contact form submissions appear here." />
        )}
        <div className="space-y-3">
          {(leads.data as LeadRow[] | undefined)?.map((l) => (
            <Card key={l.lead_id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink">{l.full_name}</p>
                  <p className="text-xs text-ink-muted">
                    {l.email}
                    {l.phone ? ` · ${l.phone}` : ''}
                    {l.company ? ` · ${l.company}` : ''}
                  </p>
                  {l.message && <p className="mt-2 text-sm text-ink-muted">{l.message}</p>}
                </div>
                <Badge tone={l.sheets_synced ? 'success' : 'warn'}>
                  {l.sheets_synced ? 'Sheets synced' : 'DB only'}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

type SignupRow = {
  signup_id: string;
  full_name: string;
  email: string;
  phone: string;
  plan: string;
  billing_cycle: string;
  amount_inr: number;
  status: string;
  owner_id: string | null;
  credentials_viewed: boolean;
};

type LeadRow = {
  lead_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string | null;
  sheets_synced: boolean;
};

function statusTone(status: string): 'success' | 'warn' | 'danger' | 'neutral' {
  if (status === 'PROVISIONED' || status === 'PAID') return 'success';
  if (status === 'FAILED' || status === 'CANCELLED') return 'danger';
  if (status === 'PENDING_PAYMENT' || status === 'PAYMENT_PROCESSING') return 'warn';
  return 'neutral';
}
