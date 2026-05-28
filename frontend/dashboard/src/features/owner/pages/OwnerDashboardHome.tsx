import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { fetchOwnerDashboard, formatRelativeTime } from '../../../api/queries';
import { Card } from '../../../components/ui/Card';
import { PageHeader } from '../../../components/layout/PageHeader';
import { StatCard } from '../../../components/ui/StatCard';
import { StaggerGrid, StaggerItem } from '../../../components/motion/StaggerGrid';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Users, Home, AlertCircle, ArrowUpRight, Clock } from 'lucide-react';
import { ease } from '../../../components/motion/motion';

export function OwnerDashboardHome() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['owner-dashboard'],
    queryFn: () => fetchOwnerDashboard(),
  });

  if (isLoading) {
    return <p className="text-sm text-ink-muted">Loading dashboard…</p>;
  }

  if (isError || !data) {
    return (
      <EmptyState
        title="Could not load dashboard"
        description="Ensure the API is running and you are signed in with a valid token."
      />
    );
  }

  const circumference = 251.2;
  const offset = circumference - (circumference * data.occupancyRate) / 100;

  return (
    <div className="mx-auto w-full max-w-6xl min-w-0">
      <PageHeader
        title="Dashboard"
        description="Live metrics from your properties and stays."
        action={
          <Link
            to="/owner/tenants/register"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/25"
          >
            Register tenant
            <ArrowUpRight size={16} />
          </Link>
        }
      />

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Tenants" value={data.totalTenants} icon={Users} tone="brand" />
        <StatCard label="Active Tenants" value={data.activeTenants} icon={Users} tone="success" />
        <StatCard label="Vacant Beds" value={data.vacantRooms} icon={Home} tone="gold" />
        <StatCard label="Pending Check-ins" value={data.pendingCheckins} icon={AlertCircle} tone="rust" />
      </StaggerGrid>

      <StaggerGrid className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <StaggerItem>
          <Card hover className="flex h-full flex-col">
            <h3 className="font-display text-base font-bold text-ink">Occupancy</h3>
            <div className="flex flex-1 flex-col items-center justify-center py-6">
              <div className="relative flex h-36 w-36 items-center justify-center">
                <svg className="absolute h-full w-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="10" />
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    className="stroke-brand"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: offset }}
                    transition={{ duration: 1.2, ease }}
                  />
                </svg>
                <span className="font-display text-3xl font-extrabold text-ink">{data.occupancyRate}%</span>
              </div>
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card hover className="flex h-full flex-col">
            <h3 className="font-display text-base font-bold text-ink">Alerts</h3>
            <div className="flex-1 space-y-3 py-4">
              {data.alerts.length === 0 ? (
                <p className="text-sm text-ink-muted">No alerts right now.</p>
              ) : (
                data.alerts.map((a) => (
                  <div
                    key={a.text}
                    className="flex items-center justify-between rounded-xl border border-line/80 bg-paper/50 px-4 py-3 text-sm font-semibold"
                  >
                    <Badge tone={a.tone === 'danger' ? 'danger' : a.tone === 'warn' ? 'warn' : 'brand'}>
                      {a.text}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card hover className="flex h-full flex-col">
            <h3 className="font-display text-base font-bold text-ink">Recent activity</h3>
            {data.recentActivity.length === 0 ? (
              <p className="py-6 text-sm text-ink-muted">No recent stay activity.</p>
            ) : (
              <ul className="relative space-y-4 border-l-2 border-brand/20 py-4 pl-5">
                {data.recentActivity.map((act) => (
                  <li key={`${act.text}-${act.time}`} className="relative text-sm">
                    <span className="absolute -left-[23px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand" />
                    <p className="font-semibold text-ink">{act.text}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-faint">
                      <Clock size={10} />
                      {formatRelativeTime(act.time)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </StaggerItem>

        <StaggerItem className="lg:col-span-3">
          <Card>
            <h3 className="mb-4 font-display text-base font-bold text-ink">Recent payments</h3>
            {data.recentPayments.length === 0 ? (
              <EmptyState title="No payments" description="Payment records will appear here once logged in the system." />
            ) : (
              <div className="table-scroll rounded-xl border border-line/60">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-paper/80 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      <th className="px-5 py-3">Tenant</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {data.recentPayments.map((p) => (
                      <tr key={`${p.tenant}-${p.amount}`}>
                        <td className="px-5 py-3.5 font-semibold">{p.tenant}</td>
                        <td className="px-5 py-3.5 font-bold">{p.amount}</td>
                        <td className="px-5 py-3.5">
                          <Badge tone={p.status === 'PAID' || p.status === 'Paid' ? 'success' : 'warn'}>
                            {p.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </StaggerItem>
      </StaggerGrid>
    </div>
  );
}
