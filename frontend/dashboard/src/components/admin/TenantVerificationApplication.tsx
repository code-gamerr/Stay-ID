import { CheckCircle2, ExternalLink } from 'lucide-react';
import { tenantPhotoUrl } from '../../lib/tenant-photo-url';
import type { VerificationQueueItem } from '../../types/adminVerification';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

const FIELD_LABELS: Record<string, string> = {
  aadhaar: 'Aadhaar',
  phone: 'Phone',
  email: 'Email',
  documents: 'Documents',
};

const DOC_LABELS: Record<string, string> = {
  PROFILE_PHOTO: 'Profile photo',
  AADHAAR: 'Aadhaar',
  PAN: 'PAN',
  OTHER: 'Other',
};

function formatDate(value: string | null) {
  if (!value) return '—';
  const d = new Date(value.includes('T') ? value : `${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatGender(gender: string | null) {
  if (!gender) return '—';
  return gender.charAt(0) + gender.slice(1).toLowerCase();
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-ink">{value || '—'}</dd>
    </div>
  );
}

export function TenantVerificationApplication({
  item,
  error,
  pendingField,
  verifyPending,
  onVerifyField,
  onVerifyAll,
}: {
  item: VerificationQueueItem;
  error?: string;
  pendingField: string | null;
  verifyPending: boolean;
  onVerifyField: (field: 'aadhaar' | 'phone' | 'email' | 'documents') => void;
  onVerifyAll: () => void;
}) {
  const app = item.application;
  const photoSrc = tenantPhotoUrl(item.profile_photo_url);
  const address = [
    app.address_line_1,
    app.address_line_2,
    [app.city, app.state, app.pincode].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div className="rounded-2xl border border-line bg-white shadow-panel overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-line bg-gradient-to-r from-brand/5 to-transparent p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-line bg-brand-soft shadow-sm">
            {photoSrc ? (
              <img src={photoSrc} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-brand">
                {item.full_name.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">Registration application</p>
            <h4 className="text-lg font-bold text-ink">{item.full_name}</h4>
            <p className="text-sm text-ink-muted">
              Submitted {formatDate(item.created_at)}
              {app.occupation ? ` · ${app.occupation}` : ''}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.pending_items.map((f) => (
                <Badge key={f} tone="warn">
                  {FIELD_LABELS[f]} pending
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <Button disabled={verifyPending} onClick={onVerifyAll}>
          {pendingField === 'all' && verifyPending ? 'Verifying…' : 'Verify all checks'}
        </Button>
      </div>

      <div className="grid gap-0 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6 p-5">
          <section>
            <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Personal details
            </h5>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Detail label="Full name" value={item.full_name} />
              <Detail label="Father's name" value={app.father_name ?? '—'} />
              <Detail label="Date of birth" value={formatDate(app.dob)} />
              <Detail label="Age" value={app.age != null ? `${app.age} years` : '—'} />
              <Detail label="Gender" value={formatGender(app.gender)} />
              <Detail label="Occupation" value={app.occupation ?? '—'} />
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                  Aadhaar number
                </dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold tracking-wide text-ink">
                  {app.aadhaar ?? '—'}
                </dd>
              </div>
            </dl>
          </section>

          <section>
            <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Contact
            </h5>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Email" value={item.email ?? '—'} />
              <Detail label="Phone" value={item.phone} />
            </dl>
          </section>

          <section>
            <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Address
            </h5>
            <p className="whitespace-pre-line text-sm font-medium text-ink">{address || '—'}</p>
          </section>

          {(app.emergency_name || app.emergency_phone) && (
            <section>
              <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Emergency contact
              </h5>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Detail label="Name" value={app.emergency_name ?? '—'} />
                <Detail label="Phone" value={app.emergency_phone ?? '—'} />
              </dl>
            </section>
          )}

          <section>
            <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Uploaded documents ({item.documents.length})
            </h5>
            {item.documents.length === 0 ? (
              <p className="text-sm text-ink-muted">No documents uploaded.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {item.documents.map((doc) => {
                  const href = tenantPhotoUrl(doc.storage_url);
                  const isImage = doc.mime_type?.startsWith('image/');
                  const label = DOC_LABELS[doc.document_type] ?? doc.document_type;
                  return (
                    <div
                      key={doc.document_id}
                      className="overflow-hidden rounded-xl border border-line bg-paper/50"
                    >
                      {isImage && href ? (
                        <a href={href} target="_blank" rel="noreferrer" className="block">
                          <img src={href} alt={label} className="h-36 w-full object-cover" />
                        </a>
                      ) : (
                        <div className="flex h-24 items-center justify-center bg-slate-100 text-xs text-ink-muted">
                          {doc.mime_type?.includes('pdf') ? 'PDF document' : 'File'}
                        </div>
                      )}
                      <div className="flex items-center justify-between px-3 py-2">
                        <div>
                          <p className="text-sm font-semibold text-ink">{label}</p>
                          <p className="text-[11px] text-ink-muted">
                            {formatDate(doc.created_at)}
                          </p>
                        </div>
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                          >
                            Open
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="border-t border-line bg-paper/40 p-5 lg:border-l lg:border-t-0">
          <h5 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Verification checklist
          </h5>
          <ul className="space-y-2">
            {(['aadhaar', 'phone', 'email', 'documents'] as const).map((field) => {
              const verified =
                field === 'aadhaar'
                  ? item.verification.aadhaar_verified
                  : field === 'phone'
                    ? item.verification.phone_verified
                    : field === 'email'
                      ? item.verification.email_verified
                      : item.verification.document_verified;
              return (
                <li
                  key={field}
                  className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2.5 text-sm"
                >
                  <span className="font-medium text-ink">{FIELD_LABELS[field]}</span>
                  {verified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                      <CheckCircle2 size={14} />
                      Verified
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={verifyPending}
                      onClick={() => onVerifyField(field)}
                    >
                      {pendingField === field && verifyPending ? '…' : 'Verify'}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
          {error && <p className="mt-3 text-sm text-rust">{error}</p>}
        </aside>
      </div>
    </div>
  );
}
