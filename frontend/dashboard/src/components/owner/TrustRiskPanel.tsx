import type { TenantProfileView } from '../../types/tenantProfile';
import { Card } from '../ui/Card';
import { RadialTrustGauge } from './RadialTrustGauge';

export function TrustRiskPanel({ profile, showTrend }: { profile: TenantProfileView; showTrend?: boolean }) {
  return (
    <Card>
      <h3 className="font-semibold text-ink">Trust & Risk Summary</h3>
      <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
        <RadialTrustGauge score={profile.trustScore} />
        <dl className="grid flex-1 gap-2 text-sm sm:grid-cols-2">
          <Row label="Risk Level" value={profile.riskLevel} highlight={profile.riskLevel === 'LOW' ? 'good' : 'warn'} />
          <Row label="Fraud Status" value={profile.fraudStatus ?? 'NULL'} highlight="good" />
          <Row label="Active Case Count" value={String(profile.activeCaseCount)} />
          <Row label="Last Updated" value={profile.trustUpdatedAt ?? profile.memberSince} />
        </dl>
      </div>
      {profile.riskLevel === 'LOW' && !profile.fraudStatus && (
        <p className="mt-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
          This tenant looks safe to accommodate. No active or past fraud cases found.
        </p>
      )}
      {showTrend && profile.trustTrend && profile.trustTrend.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-xs font-semibold uppercase text-ink/45">Trust score trend</p>
          <div className="flex h-24 items-end gap-2">
            {profile.trustTrend.map((point) => (
              <div key={point.month} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-t bg-brand" style={{ height: `${point.score}%` }} />
                <span className="text-[10px] text-ink/50">{point.month}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 rounded-lg border border-line bg-paper p-3 text-xs text-ink/60">
        <p className="font-semibold text-ink/80">Risk level guide</p>
        <p>Low: 75–100 · Medium: 40–74 · High: 0–39</p>
      </div>
    </Card>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: 'good' | 'warn' }) {
  return (
    <div>
      <dt className="text-ink/50">{label}</dt>
      <dd className={highlight === 'good' ? 'font-medium text-success' : highlight === 'warn' ? 'font-medium text-warn' : 'font-medium'}>
        {value}
      </dd>
    </div>
  );
}
