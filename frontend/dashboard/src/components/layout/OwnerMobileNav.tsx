import { LayoutDashboard, LogIn, Menu, UserPlus, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/cn';

const tabs = [
  { to: '/owner', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/owner/tenants', label: 'Tenants', icon: Users },
  { to: '/owner/check-in', label: 'Check-in', icon: LogIn },
  { to: '/owner/tenants/register', label: 'Add', icon: UserPlus },
] as const;

export function OwnerMobileNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label="Quick navigation"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex min-h-[3.25rem] min-w-[4rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors',
                isActive ? 'text-brand' : 'text-ink-muted',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex min-h-[3.25rem] min-w-[4rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold text-ink-muted"
          aria-label="Open full menu"
        >
          <Menu size={20} />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
