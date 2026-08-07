import { Link, Navigate } from 'react-router-dom';
import { Headphones, MessageSquare, Wrench } from 'lucide-react';
import { Card } from '../../components/ui/Card';

const links = [
  {
    to: '/maintenance',
    label: 'Maintenance',
    description: 'Report repairs for your room or PG',
    icon: Wrench,
  },
  {
    to: '/complaints',
    label: 'PG complaints',
    description: 'Raise an issue with your PG owner',
    icon: MessageSquare,
  },
  {
    to: '/support',
    label: 'nexStayIn support',
    description: 'Contact platform support about the app',
    icon: Headphones,
  },
] as const;

/** Help hub — reached from Profile (replaces overloaded More tab). */
export function TenantHelpPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">Help</h1>
        <p className="text-sm text-ink-muted">Repairs, PG issues, and platform support.</p>
      </div>

      <div className="space-y-3">
        {links.map(({ to, label, description, icon: Icon }) => (
          <Link key={to} to={to} className="block no-underline">
            <Card className="flex items-center gap-3 hover:border-brand/40">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{label}</p>
                <p className="text-xs text-ink-muted">{description}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** Legacy /more route → Help */
export function TenantMoreRedirect() {
  return <Navigate to="/help" replace />;
}
