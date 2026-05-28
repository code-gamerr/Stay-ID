import { CheckCircle2 } from 'lucide-react';
import type { TenantProfileView } from '../../types/tenantProfile';
import { Card } from '../ui/Card';

export function VerificationChecklist({ items }: { items: TenantProfileView['verifications'] }) {
  return (
    <Card>
      <h3 className="font-semibold text-ink">Verification & Documents</h3>
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li key={item.label} className="flex items-center justify-between text-sm">
            <span className="text-ink/80">{item.label}</span>
            {item.verified ? (
              <span className="inline-flex items-center gap-1 text-success">
                <CheckCircle2 size={16} />
                Verified
              </span>
            ) : (
              <span className="text-ink/45">Pending</span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
