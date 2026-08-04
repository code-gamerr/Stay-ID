import { Megaphone } from 'lucide-react';
import type { TenantAnnouncement } from '../../api/queries';
import { Card } from '../ui/Card';

export function TenantAnnouncementsPanel({
  announcements,
}: {
  announcements: TenantAnnouncement[];
}) {
  if (!announcements.length) return null;

  return (
    <Card className="space-y-3 border-brand/20 bg-brand-soft/15">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-brand-soft p-2 text-brand">
          <Megaphone size={18} />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-brand">PG announcements</p>
          <p className="text-sm font-semibold text-ink">Updates from your property</p>
        </div>
      </div>
      <div className="space-y-2">
        {announcements.map((a) => (
          <div key={a.announcement_id} className="rounded-xl border border-line bg-white p-3">
            <p className="font-semibold text-ink">{a.title}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ink-muted">{a.body}</p>
            <p className="mt-2 text-[10px] text-ink-faint">
              {a.property_name ? `${a.property_name} · ` : ''}
              {new Date(a.published_at).toLocaleString('en-IN')}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
