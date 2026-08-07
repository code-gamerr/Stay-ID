import { LayoutDashboard, CreditCard, LogIn, Menu, Users } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { isOwnerPathAllowed } from '../../lib/owner-nav-access';
import { isManageTenantsPath, isOwnerNavItemActive } from '../../features/owner/config/navigation';

const tabs = [
  { to: '/owner', label: 'Home', icon: LayoutDashboard, end: true, module: 'dashboard' as const },
  { to: '/owner/tenants', label: 'Tenants', icon: Users, isActive: isManageTenantsPath, module: 'tenants' as const },
  { to: '/owner/check-in', label: 'Check-in', icon: LogIn, module: 'tenants' as const },
  { to: '/owner/payments', label: 'Pay', icon: CreditCard, module: 'payments' as const },
] as const;

export function OwnerMobileNav({
  onOpenMenu,
  navAccess,
  isSubOwner,
}: {
  onOpenMenu: () => void;
  navAccess?: string[];
  isSubOwner?: boolean;
}) {
  const { pathname } = useLocation();
  const visibleTabs = isSubOwner
    ? tabs.filter((tab) => navAccess?.includes(tab.module) && isOwnerPathAllowed(tab.to, navAccess, true))
    : tabs;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label="Quick navigation"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1">
        {visibleTabs.map((tab) => {
          const { to, label, icon: Icon } = tab;
          const end = 'end' in tab ? tab.end : undefined;
          const active = isOwnerNavItemActive(tab, pathname);
          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={cn(
                'flex min-h-[3.25rem] min-w-[4rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors',
                active ? 'text-brand' : 'text-ink-muted',
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 2} />
              <span>{label}</span>
            </NavLink>
          );
        })}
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
