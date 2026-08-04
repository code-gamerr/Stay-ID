import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  fetchVerificationQueue,
  patchTenantVerification,
} from '../../../api/queries';
import { TenantVerificationApplication } from '../../../components/admin/TenantVerificationApplication';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { getApiErrorMessage } from '../../../lib/api-errors';
import { tenantPhotoUrl } from '../../../lib/tenant-photo-url';
import type {
  PatchVerificationBody,
  VerificationQueueItem,
} from '../../../types/adminVerification';

const FIELD_LABELS: Record<string, string> = {
  aadhaar: 'Aadhaar',
  phone: 'Phone',
  email: 'Email',
  documents: 'Documents',
};

function patchForField(
  field: 'aadhaar' | 'phone' | 'email' | 'documents',
): PatchVerificationBody {
  switch (field) {
    case 'aadhaar':
      return { aadhaarVerified: true };
    case 'phone':
      return { phoneVerified: true };
    case 'email':
      return { emailVerified: true };
    case 'documents':
      return { documentVerified: true };
  }
}

function VerificationRow({
  item,
  onPatched,
}: {
  item: VerificationQueueItem;
  onPatched: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState<string>();
  const [pendingField, setPendingField] = useState<string | null>(null);

  const verify = useMutation({
    mutationFn: (body: PatchVerificationBody) => patchTenantVerification(item.user_id, body),
    onSuccess: (updated) => {
      setError(undefined);
      setPendingField(null);
      onPatched();
      if (updated.pending_items.length === 0) setExpanded(false);
    },
    onError: (err) => {
      setPendingField(null);
      setError(getApiErrorMessage(err, 'Could not update verification.'));
    },
  });

  function verifyOne(field: 'aadhaar' | 'phone' | 'email' | 'documents') {
    setPendingField(field);
    verify.mutate(patchForField(field));
  }

  function verifyAll() {
    const body: PatchVerificationBody = {};
    if (!item.verification.aadhaar_verified) body.aadhaarVerified = true;
    if (!item.verification.phone_verified) body.phoneVerified = true;
    if (!item.verification.email_verified) body.emailVerified = true;
    if (!item.verification.document_verified) body.documentVerified = true;
    setPendingField('all');
    verify.mutate(body);
  }

  const photoSrc = tenantPhotoUrl(item.profile_photo_url);
  const app = item.application;

  return (
    <div className="border-b border-line last:border-b-0">
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-brand-soft text-sm font-semibold text-brand">
            {photoSrc ? (
              <img src={photoSrc} alt="" className="h-full w-full object-cover" />
            ) : (
              item.full_name.charAt(0)
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{item.full_name}</p>
            <p className="truncate text-xs text-ink-muted">
              {item.phone}
              {app.occupation ? ` · ${app.occupation}` : ''}
            </p>
          </div>
        </div>

        <div className="hidden text-sm text-ink-muted md:block md:w-28">
          {app.age != null ? `${app.age} yrs` : '—'}
        </div>
        <div className="hidden truncate text-sm text-ink-muted lg:block lg:max-w-[180px]">
          {item.email ?? '—'}
        </div>
        <div className="flex flex-1 flex-wrap gap-1.5 sm:justify-center">
          {item.pending_items.map((f) => (
            <Badge key={f} tone="warn">
              {FIELD_LABELS[f]}
            </Badge>
          ))}
        </div>
        <div className="hidden shrink-0 text-sm text-ink-muted sm:block sm:w-28">
          {new Date(item.created_at).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </div>
        <div className="flex shrink-0 gap-2 sm:w-44 sm:justify-end">
          <Button variant="secondary" size="sm" onClick={() => setExpanded((v) => !v)}>
            {expanded ? 'Hide' : 'Review'}
          </Button>
          <Button size="sm" disabled={verify.isPending} onClick={() => verifyAll()}>
            {pendingField === 'all' && verify.isPending ? (
              <Loader2 className="animate-spin" size={14} />
            ) : (
              'Verify all'
            )}
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-line bg-paper/30 px-4 py-4">
          <TenantVerificationApplication
            item={item}
            error={error}
            pendingField={pendingField}
            verifyPending={verify.isPending}
            onVerifyField={verifyOne}
            onVerifyAll={verifyAll}
          />
        </div>
      )}
    </div>
  );
}

export function AdminVerificationPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const queue = useQuery({
    queryKey: ['admin-verification-queue'],
    queryFn: fetchVerificationQueue,
  });

  const items = useMemo(() => {
    const all = queue.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.full_name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        (item.email?.toLowerCase().includes(q) ?? false),
    );
  }, [queue.data, search]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title="User verification"
        description="Review registration applications, tenant details, and uploaded documents before marking checks verified."
      />

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, phone, or email…"
        className="w-full max-w-md rounded-xl border border-line bg-white px-3 py-2 text-sm"
      />

      {queue.isLoading && <p className="text-sm text-ink-muted">Loading verification queue…</p>}
      {queue.isError && (
        <EmptyState
          title="Could not load queue"
          description={getApiErrorMessage(queue.error, 'Check that you are signed in as admin.')}
        />
      )}

      {!queue.isLoading && !queue.isError && items.length === 0 && (
        <EmptyState
          title="All caught up"
          description="Every active tenant has Aadhaar, phone, email, and documents marked verified."
        />
      )}

      {items.length > 0 && (
        <Card className="overflow-hidden p-0">
          <div className="border-b border-line px-4 py-3 text-sm text-ink-muted">
            <span className="font-semibold text-ink">{items.length}</span> registration
            {items.length === 1 ? '' : 's'} awaiting verification
          </div>
          <div className="hidden border-b border-line bg-paper/80 px-4 py-2 text-xs font-bold uppercase tracking-wide text-ink-muted sm:flex sm:items-center">
            <span className="flex-1">Applicant</span>
            <span className="hidden w-28 md:block">Age</span>
            <span className="hidden max-w-[180px] flex-1 truncate lg:block">Email</span>
            <span className="flex flex-1 justify-center">Pending</span>
            <span className="hidden w-28 sm:block">Registered</span>
            <span className="w-44 text-right">Actions</span>
          </div>
          <div>
            {items.map((item) => (
              <VerificationRow
                key={item.user_id}
                item={item}
                onPatched={() =>
                  void queryClient.invalidateQueries({ queryKey: ['admin-verification-queue'] })
                }
              />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
