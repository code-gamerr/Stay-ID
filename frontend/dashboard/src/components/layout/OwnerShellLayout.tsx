import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Home, LogOut, Menu, X, Sparkles } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { fetchAuthMe, fetchProperties } from '../../api/queries';
import { logoutSession } from '../../lib/logout';
import { ownerPageTitle } from '../../lib/page-title';
import { useSessionStore } from '../../store/session';
import { cn } from '../../lib/cn';
import { ownerNavSections } from '../../features/owner/config/navigation';
import { OwnerMobileNav } from './OwnerMobileNav';
import { AnimatedOutlet } from '../motion/AnimatedOutlet';
import { ease, slideSidebar } from '../motion/motion';

function PageTitle() {
  const { pathname } = useLocation();
  const title = ownerPageTitle(pathname);

  return (
    <div className="min-w-0">
      <p className="truncate font-display text-sm font-bold text-ink sm:text-base">{title}</p>
      <p className="truncate text-xs text-ink-muted lg:hidden">StayID Owner</p>
    </div>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
      {ownerNavSections.map((section, si) => (
        <motion.div
          key={section.title ?? 'root'}
          className="mb-5"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: si * 0.05, ease }}
        >
          {section.title && (
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {section.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-all duration-200',
                      isActive
                        ? 'bg-white/10 font-semibold text-white shadow-inner'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="owner-nav-indicator"
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand/40 to-teal-500/20 ring-1 ring-white/10"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                      <span className="relative flex items-center gap-2">
                        {item.label}
                        {'planned' in item && item.planned && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-400">
                            Soon
                          </span>
                        )}
                      </span>
                      {item.badge != null && (
                        <span className="relative rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white shadow-glow shadow-brand-glow">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </nav>
  );
}

function OwnerLogoutButton({ onDone, className }: { onDone?: () => void; className?: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  return (
    <button
      type="button"
      disabled={loading}
      onClick={() => {
        setLoading(true);
        void logoutSession().then(() => {
          onDone?.();
          navigate('/login?logout=1', { replace: true });
        });
      }}
      className={cn(
        'flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white',
        className,
      )}
    >
      <LogOut size={16} />
      {loading ? 'Signing out…' : 'Log out'}
    </button>
  );
}

export function OwnerShellLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const email = useSessionStore((s) => s.email);
  const me = useQuery({ queryKey: ['auth-me'], queryFn: fetchAuthMe });
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const propertyLabel = properties.data?.[0]?.propertyName ?? 'Property owner';

  return (
    <div className="flex h-screen overflow-hidden bg-mesh-owner">
      {/* Desktop sidebar */}
      <motion.aside
        className="hidden w-[272px] shrink-0 flex-col overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 lg:flex"
        {...slideSidebar}
      >
        <div className="shrink-0 border-b border-white/10 px-5 py-6">
          <div className="flex items-center gap-3">
            <motion.div
              whileHover={{ rotate: [0, -8, 8, 0] }}
              transition={{ duration: 0.5 }}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-teal-400 text-white shadow-lg shadow-brand/30"
            >
              <Home size={20} />
            </motion.div>
            <div>
              <p className="font-display text-lg font-bold text-white">StayID</p>
              <p className="text-[11px] text-slate-400">Safe stays · Trusted tenants</p>
            </div>
          </div>
        </div>
        <SidebarNav />
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="m-4 shrink-0 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
        >
          <div className="flex items-center gap-2 text-brand-light">
            <Sparkles size={14} />
            <p className="text-xs font-semibold text-white">Pro tip</p>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Search by Aadhaar to pull verified identity in seconds.
          </p>
        </motion.div>
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-slate-900 lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.35, ease }}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <span className="font-display font-bold text-white">StayID</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/10"
                >
                  <X size={20} />
                </button>
              </div>
              <SidebarNav onNavigate={() => setMobileOpen(false)} />
              <div className="shrink-0 border-t border-white/10 p-4">
                <OwnerLogoutButton onDone={() => setMobileOpen(false)} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="safe-top shrink-0 z-30 glass border-b border-line/60 px-4 py-3 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <button
                type="button"
                className="touch-btn shrink-0 rounded-xl border border-line p-2.5 lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={20} />
              </button>
              <PageTitle />
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="touch-btn relative rounded-xl border border-line bg-white p-2.5 shadow-sm"
                aria-label="Notifications"
              >
                <Bell size={18} className="text-ink-muted" />
              </motion.button>
              <div className="hidden max-w-[140px] text-right md:block">
                <p className="truncate text-sm font-semibold text-ink">{propertyLabel}</p>
                <p className="truncate text-xs text-ink-muted">{email ?? me.data?.email ?? 'Signed in'}</p>
              </div>
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="hidden h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-brand to-teal-400 ring-2 ring-white shadow-md sm:block"
              />
            </div>
          </div>
        </header>

        <main className="dashboard-main-pad flex-1 overflow-y-auto overflow-x-hidden">
          <AnimatedOutlet />
        </main>

        <OwnerMobileNav onOpenMenu={() => setMobileOpen(true)} />
      </div>
    </div>
  );
}
