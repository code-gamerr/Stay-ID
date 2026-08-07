import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Shield, LogOut } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../brand/BrandLockup';
import { cn } from '../../lib/cn';
import { logoutSession } from '../../lib/logout';
import { useSessionStore } from '../../store/session';
import { adminNavSections, type AdminNavSection } from '../../features/admin/config/navigation';
import { AnimatedOutlet } from '../motion/AnimatedOutlet';
import { ease, slideSidebar } from '../motion/motion';

function SidebarLogoutButton({ className, onDone }: { className?: string; onDone?: () => void }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await logoutSession();
    onDone?.();
    navigate('/console/access?logout=1', { replace: true });
  }

  return (
    <button
      type="button"
      onClick={() => void handleLogout()}
      disabled={loading}
      className={cn(
        'flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white disabled:opacity-60',
        className,
      )}
    >
      <LogOut size={16} />
      {loading ? 'Signing out…' : 'Log out'}
    </button>
  );
}

function AdminHeaderBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const navigate = useNavigate();
  const email = useSessionStore((s) => s.email);
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await logoutSession();
    navigate('/console/access?logout=1', { replace: true });
  }

  return (
    <header className="safe-top z-30 shrink-0 border-b border-line/60 bg-white/95 px-4 py-3 shadow-sm backdrop-blur-xl lg:px-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <button
            type="button"
            className="touch-btn shrink-0 rounded-xl border border-line bg-white p-2.5 text-ink lg:hidden"
            onClick={onOpenMenu}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-ink sm:text-base">
              <span className="sm:hidden">Admin</span>
              <span className="hidden sm:inline">Platform administration</span>
            </p>
            <p className="truncate text-xs text-ink-muted lg:hidden">nexStayIn Admin console</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {email ? (
            <div className="hidden max-w-[180px] text-right md:block">
              <p className="truncate text-sm font-semibold text-ink" title={email}>
                {email}
              </p>
              <p className="truncate text-xs text-ink-muted">Administrator</p>
            </div>
          ) : null}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-admin to-indigo-600 text-white shadow-md sm:flex"
          >
            <Shield size={16} />
          </motion.div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loading}
            className="touch-btn flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-paper disabled:opacity-60 sm:px-4"
          >
            <LogOut size={16} className="text-ink-muted" />
            <span className="hidden sm:inline">{loading ? 'Signing out…' : 'Log out'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function AdminSidebarNav({
  sections,
  onNavigate,
}: {
  sections: AdminNavSection[];
  onNavigate?: () => void;
}) {
  return (
    <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
      {sections.map((section, si) => (
        <motion.div
          key={section.title}
          className="mb-5"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: si * 0.04, ease }}
        >
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-indigo-300/70">
            {section.title}
          </p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-all',
                        isActive
                          ? 'font-semibold text-white'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="admin-nav-indicator"
                            className="absolute inset-0 rounded-xl bg-gradient-to-r from-admin/50 to-indigo-500/20 ring-1 ring-white/10"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                        <Icon size={16} className="relative shrink-0" />
                        <span className="relative">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </motion.div>
      ))}
    </nav>
  );
}

export function AdminShellLayout({
  sections = adminNavSections,
}: {
  sections?: AdminNavSection[];
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-indigo-50/25 to-slate-100">
      <motion.aside
        className="hidden w-[272px] shrink-0 flex-col overflow-hidden bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 lg:flex"
        {...slideSidebar}
      >
        <div className="shrink-0 border-b border-white/10 px-5 py-6">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-14 w-14 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold tracking-tight text-slate-100">
                nexStayIn
              </p>
              <p className="text-[11px] text-indigo-300/80">Admin console</p>
            </div>
          </div>
        </div>
        <AdminSidebarNav sections={sections} />
        <div className="shrink-0 border-t border-white/10 p-4">
          <SidebarLogoutButton />
        </div>
      </motion.aside>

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
                <div className="flex min-w-0 items-center gap-2.5">
                  <BrandLogo className="h-8 w-8 shrink-0 object-contain" />
                  <p className="truncate font-display text-base font-bold tracking-tight text-slate-100">
                    nexStayIn
                  </p>
                </div>
                <button type="button" onClick={() => setMobileOpen(false)} className="p-2 text-slate-400">
                  <X size={20} />
                </button>
              </div>
              <AdminSidebarNav sections={sections} onNavigate={() => setMobileOpen(false)} />
              <div className="shrink-0 border-t border-white/10 p-4">
                <SidebarLogoutButton onDone={() => setMobileOpen(false)} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AdminHeaderBar onOpenMenu={() => setMobileOpen(true)} />
        <main className="scroll-container flex-1 overflow-y-auto overflow-x-hidden p-4 lg:p-8">
          <AnimatedOutlet />
        </main>
      </div>
    </div>
  );
}
