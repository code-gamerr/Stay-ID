import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { TenantProfileView } from '../../types/tenantProfile';
import { tenantPhotoUrl } from '../../lib/tenant-photo-url';
import { Badge } from '../ui/Badge';

export function TenantIdentityHeader({ profile, compact }: { profile: TenantProfileView; compact?: boolean }) {
  const [showAadhaar, setShowAadhaar] = useState(false);
  const photoSrc = tenantPhotoUrl(profile.profilePhotoUrl);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 shadow-panel md:flex-row md:items-start">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-2xl font-semibold text-brand">
        {photoSrc ? (
          <img src={photoSrc} alt="" className="h-full w-full object-cover" />
        ) : (
          profile.fullName.charAt(0)
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold text-ink">{profile.fullName}</h2>
          {profile.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
              <CheckCircle2 size={14} />
              VERIFIED
            </span>
          )}
        </div>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <span className="text-ink/50">Aadhaar Number</span>
            <p className="flex items-center gap-2 font-medium">
              {showAadhaar ? profile.aadhaarMasked.replace('XXXX', '1234') : profile.aadhaarMasked}
              <button type="button" onClick={() => setShowAadhaar((v) => !v)} className="text-brand">
                {showAadhaar ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </p>
          </div>
          <div>
            <span className="text-ink/50">Phone Number</span>
            <p className="font-medium">{profile.phone}</p>
          </div>
          <div>
            <span className="text-ink/50">Email</span>
            <p className="font-medium">{profile.email}</p>
          </div>
          <div>
            <span className="text-ink/50">Date of Birth</span>
            <p className="font-medium">
              {profile.dob}
            </p>
          </div>
          <div>
            <span className="text-ink/50">Gender</span>
            <p className="font-medium">{profile.gender}</p>
          </div>
        </div>
        {(profile.currentProperty !== '—' || profile.stayStatus === 'ACTIVE') && (
          <div className="mt-4 rounded-xl border border-brand/20 bg-brand-soft/40 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand">Current accommodation</p>
            <p className="mt-1 text-base font-semibold text-ink">{profile.currentProperty}</p>
            <p className="text-sm text-ink-muted">
              {[
                profile.currentPropertyType,
                profile.currentRoom !== '—' ? profile.currentRoom : null,
                profile.currentPropertyLocation,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {profile.checkInDate !== '—' && (
              <p className="mt-1 text-xs text-ink-muted">Check-in {profile.checkInDate}</p>
            )}
          </div>
        )}
        {!compact && (
          <div className="mt-4 flex flex-wrap gap-3">
            <MetricPill label="Trust Score" value={`${profile.trustScore} / 100`} />
            <MetricPill label="Risk Level" value={profile.riskLevel} tone={profile.riskLevel === 'LOW' ? 'good' : 'warn'} />
            <MetricPill label="Fraud Status" value={profile.fraudStatus ?? 'NULL'} tone="good" />
            <MetricPill label="Active Case Count" value={String(profile.activeCaseCount)} />
          </div>
        )}
      </div>
    </div>
  );
}

function MetricPill({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'good' | 'warn';
}) {
  return (
    <div className="rounded-lg border border-line bg-paper px-3 py-2 text-center">
      <p className="text-[10px] uppercase text-ink/45">{label}</p>
      <p className="text-sm font-semibold">
        {tone === 'good' ? (
          <Badge tone="good">{value}</Badge>
        ) : tone === 'warn' ? (
          <Badge tone="warn">{value}</Badge>
        ) : (
          value
        )}
      </p>
    </div>
  );
}
