import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShieldCheck,
  BarChart3,
  AlertOctagon,
  UserCheck,
  Key,
  FileText,
  Menu,
  X,
  Shield,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { AnimatedOutlet } from '../motion/AnimatedOutlet';
import { ease, slideSidebar } from '../motion/motion';

type NavItem = { to: string; label: string };

const iconMap: Record<string, typeof ShieldCheck> = {
  overview: ShieldCheck,
  fraud: AlertOctagon,
  threat: AlertOctagon,
  verification: UserCheck,
  properties: FileText,
  analytics: BarChart3,
  audit: Key,
  risk: Shield,
  moderation: FileText,
};

function getIcon(label: string) {
  const key = Object.keys(iconMap).find((k) => label.toLowerCase().includes(k));
  return key ? iconMap[key] : FileText;
}

export function AdminShellLayout({ nav }: { nav: NavItem[] }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebar = (onNavigate?: () => void) => (
    <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
      {nav.map((item, i) => {
        const Icon = getIcon(item.label);
        return (
          <motion.div
            key={item.to}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04, ease }}
          >
            <NavLink
              to={item.to}
              end={item.to === '/admin'}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'group relative mb-0.5 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-all',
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
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-admin/50 to-violet-500/20 ring-1 ring-white/10"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <Icon size={16} className="relative shrink-0" />
                  <span className="relative">{item.label}</span>
                </>
              )}
            </NavLink>
          </motion.div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-100">
      <motion.aside
        className="hidden w-[272px] shrink-0 flex-col overflow-hidden bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950 lg:flex"
        {...slideSidebar}
      >
        <div className="shrink-0 border-b border-white/10 px-5 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-admin to-violet-500 text-white shadow-lg shadow-indigo-500/30">
              <Shield size={20} />
            </div>
            <div>
              <p className="font-display text-lg font-bold text-white">StayID</p>
              <p className="text-[11px] text-indigo-300/80">Admin console</p>
            </div>
          </div>
        </div>
        {sidebar()}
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
              <div className="flex justify-between border-b border-white/10 px-5 py-4">
                <span className="font-display font-bold text-white">Admin</span>
                <button type="button" onClick={() => setMobileOpen(false)} className="p-2 text-slate-400">
                  <X size={20} />
                </button>
              </div>
              {sidebar(() => setMobileOpen(false))}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="shrink-0 z-30 glass border-b border-line/60 px-4 py-3 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="rounded-xl border border-line p-2.5 lg:hidden"
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={20} />
              </button>
              <p className="font-display text-sm font-bold text-ink">Platform administration</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-admin to-violet-500 ring-2 ring-white shadow-md" />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <AnimatedOutlet />
        </main>
      </div>
    </div>
  );
}
