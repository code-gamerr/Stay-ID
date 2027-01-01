import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BedDouble, Bell, Building2, CalendarDays, CheckCircle2,
  ChevronDown, ChevronRight, Clock3, DoorOpen, Plus, Receipt, UserCheck, Users, Wallet,
} from 'lucide-react';
import { fetchOwnerDashboard, fetchProperties, formatRelativeTime } from '../../../api/queries';
import type { OwnerDashboardStats, PropertyRow } from '../../../types/api';
import { useSessionStore } from '../../../store/session';
import { Residence } from './Residence';
import './overview.css';

export function OwnerDashboardHome() {
  const selected = useSessionStore(s => s.selectedPropertyId);
  const [filter, setFilter] = useState<{ selected: typeof selected; id: string }>();
  const id = filter && filter.selected === selected ? filter.id : selected || '';
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const dashboard = useQuery({
    queryKey: ['owner-dashboard', id],
    queryFn: () => fetchOwnerDashboard(id || undefined),
    refetchInterval: 60_000,
  });

  return (
    <Overview
      properties={properties.data ?? []} id={id}
      onChange={value => setFilter({ selected, id: value })}
      data={dashboard.data} error={dashboard.isError}
      retry={() => void dashboard.refetch()}
    />
  );
}

type OverviewProps = {
  properties: Pick<PropertyRow, 'propertyName' | 'propertyId'>[];
  id: string;
  onChange: (id: string) => void;
  data?: OwnerDashboardStats;
  error?: boolean;
  retry?: () => void;
};

export function Overview({ properties, id, onChange, data, error, retry }: OverviewProps) {
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  return (
    <div className="overview">
      <section className="ov-hero">
        <Residence />
        <div className="ov-heading">
          <p><CalendarDays size={15} />{today}</p>
          <h1>Property overview</h1>
          <div className="ov-tools">
            <label>
              <Building2 size={16} />
              <select aria-label="Filter by property" value={id} onChange={e => onChange(e.target.value)}>
                <option value="">All properties</option>
                {properties.map(p => <option key={p.propertyId} value={p.propertyId}>{p.propertyName}</option>)}
              </select>
              <ChevronDown size={15} />
            </label>
            <Link to="/owner/tenants/register"><Plus size={17} /> Add tenant</Link>
          </div>
        </div>
      </section>
      {error && <div className="ov-panel ov-error" role="alert">
        {data ? 'Unable to refresh. Showing the previous figures.' : 'Unable to load this overview.'}
        <button onClick={retry}>Try again</button>
      </div>}
      {!data && !error && <div className="ov-panel ov-empty" role="status">Loading property data…</div>}
      {data && <DashboardPanels data={data} />}
    </div>
  );
}

function PanelTitle({ title, to, action }: { title: string; to: string; action: string }) {
  return <div className="ov-title"><h2>{title}</h2><Link to={to}>{action}<ArrowRight size={15} /></Link></div>;
}

function DashboardPanels({ data }: { data: OwnerDashboardStats }) {
  const [status, setStatus] = useState('All');
  const metrics = [
    { name: 'Total tenants', value: data.totalTenants, icon: Users, color: 'blue', path: 'tenants' },
    { name: 'Active tenants', value: data.activeTenants, icon: UserCheck, color: 'green', path: 'tenants' },
    { name: 'Vacant beds', value: data.vacantRooms, icon: BedDouble, color: 'purple', path: 'occupancy' },
    { name: 'Pending check-ins', value: data.pendingCheckins, icon: Clock3, color: 'gold', path: 'pending-checkins' },
  ];
  const payments = data.recentPayments.filter(p => status === 'All' ||
    (status === 'Paid' ? p.status.toLowerCase() === 'paid' : /pending|partial|overdue|unpaid/i.test(p.status)));
  const noCapacity = !data.occupancyRate && !data.activeTenants && !data.vacantRooms;
  const rate = Math.min(100, Math.max(0, data.occupancyRate));
  return (
    <>
      <div className="ov-metrics">
        {metrics.map(({ name, value, icon: Icon, color, path }) => (
          <Link key={name} to={'/owner/' + path} className="ov-panel ov-metric">
            <span className={'ov-icon ' + color}><Icon size={21} /></span>
            <span>{name}<strong>{value.toLocaleString('en-IN')}</strong></span>
            <ArrowUpRight className="ov-corner" size={16} />
          </Link>
        ))}
      </div>
      <div className="ov-columns">
        <section className="ov-panel ov-payments">
          <PanelTitle title="Recent payments" to="/owner/payments" action="View all" />
          <div className="ov-filters" role="group" aria-label="Filter recent payments">
            {['All', 'Paid', 'Outstanding'].map(label => (
              <button key={label} aria-pressed={status === label} onClick={() => setStatus(label)}>{label}</button>
            ))}
          </div>
          {payments.length ? <table>
            <thead><tr><th>Tenant</th><th>Paid / total</th><th>Status</th></tr></thead>
            <tbody>{payments.slice(0, 5).map((p, i) => {
              const [state, due] = p.status.split(' · ');
              const initials = p.tenant.trim().split(/\s+/).slice(0, 2).map(v => v[0]).join('');
              return <tr key={i}>
                <td><div className="ov-name"><span className={'ov-avatar ' + ['green', 'purple', 'gold', 'blue'][i % 4]}>{initials}</span>
                  <b>{p.tenant}</b></div></td>
                <td>{p.amount}</td>
                <td><span className="ov-state" data-status={state.toLowerCase()}>{state.toLowerCase()}</span>
                  {due && <small>{due}</small>}</td>
              </tr>;
            })}</tbody>
          </table> : <div className="ov-empty"><Receipt />{status === 'All' ? 'No recent payments' : 'No matching recent payments'}</div>}
        </section>
        <section className="ov-panel ov-capacity">
          <PanelTitle title="Occupancy" to="/owner/occupancy" action="Details" />
          {noCapacity ? <div className="ov-empty"><BedDouble />No active bed capacity</div> : <div className="ov-chart">
            <div className="ov-donut">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="50" fill="none" stroke="var(--color-line)" strokeWidth="13" />
                <circle cx="60" cy="60" r="50" fill="none" stroke="var(--ov-accent)" strokeWidth="13"
                  pathLength="100" strokeDasharray={rate + ' 100'} transform="rotate(-90 60 60)" />
              </svg>
              <strong>{data.occupancyRate}%</strong>
            </div>
            <div className="ov-legend">
              <span>Occupied <b>{data.occupancyRate}%</b></span>
              <span>Vacant <b>{100 - rate}%</b></span>
            </div>
          </div>}
        </section>
        <section className="ov-panel ov-alerts">
          <PanelTitle title="Needs attention" to="/owner/notifications" action="Alerts" />
          {data.alerts.length ? data.alerts.map((alert, i) => {
            const billing = /rent|payment/i.test(alert.text);
            const path = billing ? 'payments' : /checkout/i.test(alert.text) ? 'checkout' : /check-in/i.test(alert.text) ? 'pending-checkins' : 'notifications';
            const Icon = billing ? Wallet : path === 'notifications' ? Bell : DoorOpen;
            return <Link key={i} className="ov-alert" to={'/owner/' + path}>
              <span className={'ov-icon ' + (alert.tone === 'danger' ? 'red' : billing ? 'gold' : 'blue')}><Icon size={16} /></span>
              {alert.text}<ChevronRight size={16} />
            </Link>;
          }) : <div className="ov-empty"><CheckCircle2 />You're all caught up</div>}
        </section>
        <section className="ov-panel ov-activity">
          <PanelTitle title="Recent activity" to="/owner/stay-history" action="Stay history" />
          {data.recentActivity.length ? data.recentActivity.slice(0, 5).map((event, i) => (
            <div className="ov-event" key={i}><i />{event.text}<time dateTime={event.time}>{formatRelativeTime(event.time)}</time></div>
          )) : <div className="ov-empty"><Clock3 />No recent stays</div>}
        </section>
      </div>
    </>
  );
}
