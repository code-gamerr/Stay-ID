import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Smartphone } from 'lucide-react';
import {
  approveOwnerDeviceVerification,
  fetchOwnerDeviceVerifications,
  rejectOwnerDeviceVerification,
  type OwnerDeviceVerification,
} from '../../api/queries';
import { cn } from '../../lib/cn';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function ApprovalRow({
  row,
  busyId,
  onApprove,
  onReject,
}: {
  row: OwnerDeviceVerification;
  busyId?: string;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <Smartphone size={18} />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-ink">
            {row.tenant_name ?? row.tenant_phone ?? 'Tenant'}
          </p>
          <p className="text-xs text-ink-muted">
            {row.device_label ?? 'Unknown device'}
            {row.tenant_phone ? ` · ${row.tenant_phone}` : ''}
          </p>
          <p className="mt-1 text-xs text-ink-faint">
            Requested {formatWhen(row.requested_at)}
            {row.ip_address ? ` · ${row.ip_address}` : ''}
          </p>
          <p className="text-xs text-ink-faint">Expires {formatWhen(row.expires_at)}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="warn">Pending</Badge>
        <Button
          size="sm"
          disabled={busyId === row.verification_id}
          onClick={() => onApprove(row.verification_id)}
        >
          Approve
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={busyId === row.verification_id}
          onClick={() => onReject(row.verification_id)}
        >
          Reject
        </Button>
      </div>
    </div>
  );
}

type TenantDeviceApprovalsPanelProps = {
  className?: string;
  /** Hide the section entirely when there are no pending approvals */
  hideWhenEmpty?: boolean;
};

export function TenantDeviceApprovalsPanel({
  className,
  hideWhenEmpty = false,
}: TenantDeviceApprovalsPanelProps) {
  const queryClient = useQueryClient();
  const verifications = useQuery({
    queryKey: ['owner-device-verifications'],
    queryFn: fetchOwnerDeviceVerifications,
    refetchInterval: 15_000,
  });

  const approve = useMutation({
    mutationFn: approveOwnerDeviceVerification,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner-device-verifications'] }),
  });

  const reject = useMutation({
    mutationFn: rejectOwnerDeviceVerification,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner-device-verifications'] }),
  });

  const pending = verifications.data ?? [];
  const busyId = approve.isPending
    ? approve.variables
    : reject.isPending
      ? reject.variables
      : undefined;

  if (hideWhenEmpty && !verifications.isLoading && pending.length === 0) {
    return null;
  }

  const hasPending = pending.length > 0;

  return (
    <section
      className={cn(
        'overflow-hidden rounded-2xl border shadow-sm',
        hasPending ? 'border-warn/40 bg-gradient-to-br from-warn/10 via-white to-white' : 'border-line bg-white',
        className,
      )}
    >
      <div
        className={cn(
          'flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4',
          hasPending ? 'border-warn/20 bg-warn/5' : 'border-line bg-paper/60',
        )}
      >
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
              hasPending ? 'bg-warn/15 text-warn' : 'bg-brand-soft text-brand',
            )}
          >
            <ShieldCheck size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-ink">App sign-in approvals</h2>
              {hasPending ? (
                <Badge tone="warn">
                  {pending.length} pending
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 max-w-2xl text-sm text-ink-muted">
              Tenants signing in from a new phone or browser need your approval before they can
              access the nexStayIn tenant app. Approvals expire after 24 hours.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3 px-5 py-4">
        {verifications.isLoading && (
          <p className="text-sm text-ink-muted">Checking for pending approvals…</p>
        )}
        {verifications.isError && (
          <p className="text-sm text-rust">Could not load device approvals. Try refreshing the page.</p>
        )}
        {!verifications.isLoading && !verifications.isError && pending.length === 0 && (
          <p className="text-sm text-ink-muted">No tenants waiting for device approval right now.</p>
        )}
        {pending.map((row) => (
          <ApprovalRow
            key={row.verification_id}
            row={row}
            busyId={busyId}
            onApprove={(id) => approve.mutate(id)}
            onReject={(id) => reject.mutate(id)}
          />
        ))}
      </div>
    </section>
  );
}
