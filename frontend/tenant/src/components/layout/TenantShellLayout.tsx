import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, BedDouble, CreditCard, Home, User } from 'lucide-react';
import { BrandLockup } from '../brand/BrandLockup';
import { cn } from '../../lib/cn';
import { useSessionStore } from '../../store/session';
import { AnimatedOutlet } from '../motion/AnimatedOutlet';
import { ease } from '../motion/motion';
import { TenantNotificationToast } from '../notifications/TenantNotificationToast';
import { useTenantNotificationAlerts } from '../../hooks/useTenantNotificationAlerts';

const tabs = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/stays', label: 'Stays', icon: BedDouble },
  { to: '/payments', label: 'Pay', icon: CreditCard },
  { to: '/profile', label: 'Profile', icon: User },
] as const;

function isProfileTabActive(pathname: string) {
  return (
    pathname === '/profile' ||
    pathname.startsWith('/help') ||
    pathname.startsWith('/more') ||
    pathname.startsWith('/maintenance') ||
    pathname.startsWith('/support') ||
    pathname.startsWith('/complaints')
  );
}

export function TenantShellLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const fullName = useSessionStore((s) => s.fullName);
  const { toast, unreadCount, dismissToast, openToast } = useTenantNotificationAlerts();

  return (
    <div className="flex h-full min-h-dvh flex-col bg-paper">
      <header className="safe-top sticky top-0 z-10 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div>
            <BrandLockup
              logoClassName="h-8 w-8 shrink-0 object-contain"
              wordmarkClassName="h-5 w-auto max-w-[7.5rem] object-contain object-left"
            />
            <p className="mt-0.5 text-xs text-ink-muted">{fullName ?? 'Tenant'}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/notifications')}
            className="relative rounded-xl border border-line bg-white p-2.5 text-ink-muted hover:text-brand"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      {toast ? (
        <div className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-50 px-4">
          <TenantNotificationToast
            notification={toast}
            onDismiss={dismissToast}
            onOpen={openToast}
          />
        </div>
      ) : null}

      <main className="scroll-container mx-auto w-full max-w-lg flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 pb-24">
        <AnimatedOutlet />
      </main>

      <nav className="safe-bottom fixed bottom-0 left-0 right-0 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-2">
          {tabs.map((tab) => {
            const { to, label, icon: Icon } = tab;
            const end = 'end' in tab ? tab.end : undefined;
            const forceActive = to === '/profile' ? isProfileTabActive(pathname) : undefined;
            return (
              <NavLink key={to} to={to} end={end} className="block">
                {({ isActive }) => (
                  <motion.span
                    className={cn(
                      'flex flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-semibold',
                      (forceActive ?? isActive) ? 'bg-brand-soft text-brand' : 'text-ink-muted',
                    )}
                    whileTap={{ scale: 0.94 }}
                    transition={{ duration: 0.15, ease }}
                  >
                    <Icon size={18} />
                    {label}
                  </motion.span>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
