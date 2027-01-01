import type { ReactNode } from 'react';
import {
  LayoutDashboard, Users, DoorOpen, Wallet, Building2, UserPlus, Clock3, LogIn, BedDouble,
  ChartPie, LampDesk, Receipt, Banknote, ChartColumn, Settings, History, Shield, Bell,
  MessagesSquare, Wrench, MessageCircleWarning, Zap, ShieldAlert, UserCog, Hotel, ArrowUpRight,
  type LucideIcon,
} from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../brand/BrandLockup';
import { fetchAuthMe, fetchOpenComplaintsCount, fetchOwnerDeviceVerifications, fetchProperties } from '../../api/queries';
import { OwnerNotificationBell } from '../../components/owner/OwnerNotificationBell';
import { PropertySelectModal } from '../../components/owner/PropertySelectModal';
import { logoutSession } from '../../lib/logout';
import { ownerPageTitle } from '../../lib/page-title';
import {
  filterOwnerNavSections,
  firstAllowedOwnerPath,
  isOwnerPathAllowed,
} from '../../lib/owner-nav-access';
import { useOwnerThemeStore } from '../../store/owner-theme';
import { useSessionStore } from '../../store/session';
import { cn } from '../../lib/cn';
import { isOwnerNavItemActive, ownerNavSections } from '../../features/owner/config/navigation';
import { OwnerMobileNav } from './OwnerMobileNav';
import { AnimatedOutlet } from '../motion/AnimatedOutlet';
import { ease, slideSidebar } from '../motion/motion';

function PageTitle() {
  const { pathname } = useLocation();
  const title = ownerPageTitle(pathname);

  return (
    <div className="min-w-0">
      <p className="truncate font-display text-sm font-bold text-ink sm:text-base">{title}</p>
      <p className="truncate text-xs text-ink-muted lg:hidden">nexStayIn Owner</p>
    </div>
  );
}

const navigationIcons: Record<string, LucideIcon> = {
  '': LayoutDashboard, tenants: Users, 'check-in': LogIn, payments: Wallet, properties: Building2,
  'tenants/register': UserPlus, 'pending-checkins': Clock3, checkout: DoorOpen, rooms: Hotel,
  beds: BedDouble, occupancy: ChartPie, amenities: LampDesk, 'payment-summary': ChartColumn,
  'tokens-deposits': Banknote, receipts: Receipt, complaints: MessageCircleWarning, maintenance: Wrench,
  automation: Zap, notifications: Bell, communication: MessagesSquare, 'stay-history': History,
  reports: ChartColumn, 'fraud-report': ShieldAlert, 'account/profile': Settings,
  'account/security': Shield, 'account/sub-owners': UserCog,
};

function NavItemLink({
  item,
  onNavigate,
  pathname,
}: {
  item: (typeof ownerNavSections)[number]['items'][number];
  onNavigate?: () => void;
  pathname: string;
}) {
  const active = isOwnerNavItemActive(item, pathname === '/dashboard-preview' ? '/owner' : pathname);
  const Icon = navigationIcons[item.to.slice(7)] ?? LayoutDashboard;
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={cn(
          'group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-all duration-200',
          active
            ? 'font-semibold text-teal-50'
            : 'text-slate-300 hover:bg-white/[0.06] hover:text-slate-100',
        )}
      >
        {() => (
          <>
            {active && (
              <motion.span
                layoutId="owner-nav-indicator"
                className="absolute inset-0 rounded-xl bg-[#147968]"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative flex items-center gap-3"><Icon size={17} strokeWidth={1.8} />{item.label}</span>
            {item.badge != null && (
              <span className="relative rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white shadow-glow shadow-brand-glow">
                {item.badge}
              </span>
            )}
          </>
        )}
      </NavLink>
    </li>
  );
}

function SidebarNav({
  onNavigate,
  sections,
}: {
  onNavigate?: () => void;
  sections: typeof ownerNavSections;
}) {
  const { pathname } = useLocation();
  const primaryItems = sections.filter((s) => s.primary).flatMap((s) => s.items);
  const hubSections = sections.filter((s) => !s.primary);

  return (
    <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4">
      {primaryItems.length > 0 && (
        <motion.div
          className="mb-5"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ease }}
        >
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Main</p>
          <ul className="space-y-0.5">
            {primaryItems.map((item) => (
              <NavItemLink key={item.to} item={item} onNavigate={onNavigate} pathname={pathname} />
            ))}
          </ul>
          <div className="mx-3 mt-4 border-t border-white/10" />
        </motion.div>
      )}
      {hubSections.map((section, si) => (
        <motion.div
          key={section.title ?? `hub-${si}`}
          className="mb-5"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: si * 0.04, ease }}
        >
          {section.title && (
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {section.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => (
              <NavItemLink key={item.to} item={item} onNavigate={onNavigate} pathname={pathname} />
            ))}
          </ul>
        </motion.div>
      ))}
    </nav>
  );
}

function OwnerThemeToggle() {
  const theme = useOwnerThemeStore((s) => s.theme);
  const toggleTheme = useOwnerThemeStore((s) => s.toggleTheme);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="touch-btn rounded-xl border border-line bg-surface p-2.5 text-ink-muted transition-colors hover:border-brand/30 hover:bg-brand-soft hover:text-brand-dark"
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Light theme' : 'Dark theme'}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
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
        'flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white',
        className,
      )}
    >
      <LogOut size={16} />
      {loading ? 'Signing out…' : 'Log out'}
    </button>
  );
}

export function OwnerShellLayout() {
  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname, state: locationState } = useLocation();
  const email = useSessionStore((s) => s.email);
  const isSubOwner = useSessionStore((s) => s.isSubOwner);
  const navAccess = useSessionStore((s) => s.navAccess);
  const selectedPropertyId = useSessionStore((s) => s.selectedPropertyId);
  const rememberProperty = useSessionStore((s) => s.rememberProperty);
  const setSelectedProperty = useSessionStore((s) => s.setSelectedProperty);
  const me = useQuery({ queryKey: ['auth-me'], queryFn: fetchAuthMe });
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const effectiveIsSubOwner = isSubOwner || Boolean(me.data?.is_sub_owner);
  const effectiveNavAccess = navAccess.length ? navAccess : (me.data?.nav_keys ?? []);
  const openComplaints = useQuery({
    queryKey: ['complaints-open-count'],
    queryFn: fetchOpenComplaintsCount,
    enabled: Boolean(me.data) && (effectiveIsSubOwner ? effectiveNavAccess.includes('operations') : true),
    refetchInterval: 60_000,
  });
  const deviceApprovals = useQuery({
    queryKey: ['owner-device-verifications'],
    queryFn: fetchOwnerDeviceVerifications,
    enabled: Boolean(me.data) && !effectiveIsSubOwner,
    refetchInterval: 30_000,
  });
  const activeProperty =
    properties.data?.find((p) => p.propertyId === selectedPropertyId) ?? properties.data?.[0];
  const propertyLabel = activeProperty?.propertyName ?? 'Property owner';

  useEffect(() => {
    if (effectiveIsSubOwner || !properties.data?.length) return;
    const pickFromLogin = (locationState as { pickProperty?: boolean } | null)?.pickProperty;
    const needsPick =
      pickFromLogin ||
      (properties.data.length > 1 && !rememberProperty && !selectedPropertyId) ||
      (properties.data.length > 1 && rememberProperty && selectedPropertyId && !properties.data.some((p) => p.propertyId === selectedPropertyId));
    if (needsPick && properties.data.length > 1) {
      setPropertyModalOpen(true);
      if (pickFromLogin) {
        navigate(pathname, { replace: true, state: {} });
      }
    } else if (!selectedPropertyId && properties.data.length === 1) {
      setSelectedProperty(properties.data[0].propertyId, rememberProperty);
    }
  }, [
    properties.data,
    effectiveIsSubOwner,
    locationState,
    rememberProperty,
    selectedPropertyId,
    pathname,
    navigate,
    setSelectedProperty,
  ]);

  const visibleSections = useMemo(
    () => filterOwnerNavSections(ownerNavSections, effectiveNavAccess, effectiveIsSubOwner),
    [effectiveNavAccess, effectiveIsSubOwner],
  );

  const sectionsWithBadges = useMemo(() => {
    const openCount = openComplaints.data?.count ?? 0;
    const approvalCount = deviceApprovals.data?.length ?? 0;
    if (!openCount && !approvalCount) return visibleSections;
    return visibleSections.map((section) => ({
      ...section,
      items: section.items.map((item) => {
        if (item.to === '/owner/complaints' && openCount) {
          return { ...item, badge: openCount };
        }
        if (item.to === '/owner/tenants' && approvalCount) {
          return { ...item, badge: approvalCount };
        }
        return item;
      }),
    }));
  }, [visibleSections, openComplaints.data?.count, deviceApprovals.data?.length]);

  useEffect(() => {
    if (!me.data?.is_sub_owner) return;
    const state = useSessionStore.getState();
    if (!state.accessToken) return;
    state.setSession({
      accessToken: state.accessToken,
      role: state.role,
      roles: me.data.roles.length ? me.data.roles : state.roles,
      email: state.email ?? me.data.email ?? undefined,
      ownerId: me.data.owner_id ?? state.ownerId,
      ownerFullName: state.ownerFullName,
      ownerBusinessName: state.ownerBusinessName,
      ownerPinSet: state.ownerPinSet,
      isSubOwner: true,
      navAccess: me.data.nav_keys ?? state.navAccess,
    });
  }, [me.data]);

  useEffect(() => {
    if (!effectiveIsSubOwner) return;
    if (!isOwnerPathAllowed(pathname, effectiveNavAccess, true)) {
      navigate(firstAllowedOwnerPath(effectiveNavAccess), { replace: true });
    }
  }, [pathname, effectiveIsSubOwner, effectiveNavAccess, navigate]);

  return (
    <>
      <OwnerFrame
        sectionsWithBadges={sectionsWithBadges}
        effectiveNavAccess={effectiveNavAccess}
        effectiveIsSubOwner={effectiveIsSubOwner}
        account={
          <>
              <OwnerNotificationBell />
              <div className="hidden max-w-[180px] text-right md:block">
                {properties.data && properties.data.length > 1 && !effectiveIsSubOwner ? (
                  <select
                    value={selectedPropertyId ?? activeProperty?.propertyId ?? ''}
                    onChange={(e) => setSelectedProperty(e.target.value, rememberProperty)}
                    className="max-w-full truncate rounded-lg border border-line bg-surface px-2 py-1 text-sm font-semibold text-ink"
                  >
                    {properties.data.map((p) => (
                      <option key={p.propertyId} value={p.propertyId}>
                        {p.propertyName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="truncate text-sm font-semibold text-ink">{propertyLabel}</p>
                )}
                <p className="truncate text-xs text-ink-muted">{email ?? me.data?.email ?? 'Signed in'}</p>
              </div>
              <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-brand-soft font-bold uppercase text-brand-dark sm:flex">
                {(email || propertyLabel).slice(0, 1)}
              </span>
          </>
        }
      >
        <AnimatedOutlet />
      </OwnerFrame>
      <PropertySelectModal
        open={propertyModalOpen}
        properties={(properties.data ?? []).map((p) => ({
          propertyId: p.propertyId,
          propertyName: p.propertyName,
        }))}
        onConfirm={(propertyId, remember) => {
          setSelectedProperty(propertyId, remember);
          setPropertyModalOpen(false);
        }}
      />
    </>
  );
}

function PreviewLogin() {
  return <NavLink className="flex items-center justify-center gap-2 py-2 text-sm text-white" to="/login">Owner sign in <ArrowUpRight size={16} /></NavLink>;
}

export function OwnerFrame({
  sectionsWithBadges = ownerNavSections,
  effectiveNavAccess,
  effectiveIsSubOwner = false,
  account,
  children,
  preview = false,
}: {
  sectionsWithBadges?: typeof ownerNavSections;
  effectiveNavAccess?: string[];
  effectiveIsSubOwner?: boolean;
  account: ReactNode;
  children: ReactNode;
  preview?: boolean;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useOwnerThemeStore((s) => s.theme);
  return (
    <div className="owner-app flex h-screen overflow-hidden bg-paper" data-theme={theme}>
      <motion.aside
        className="hidden w-[240px] shrink-0 flex-col overflow-hidden bg-[#102e2c] lg:flex"
        {...slideSidebar}
      >
        <div className="shrink-0 border-b border-white/10 px-5 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f4f7fb] p-1.5 shadow-sm ring-1 ring-white/15">
              <BrandLogo className="h-full w-full object-contain" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold tracking-tight text-slate-100">nexStayIn</p>
              <p className="text-[11px] text-slate-400">Owner workspace</p>
            </div>
          </div>
        </div>
        <SidebarNav sections={sectionsWithBadges} />
        <div className="shrink-0 border-t border-white/10 p-4">
          {preview ? <PreviewLogin /> : <OwnerLogoutButton />}
        </div>
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-[#122022] lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.35, ease }}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f4f7fb] p-1 shadow-sm ring-1 ring-white/15">
                    <BrandLogo className="h-full w-full object-contain" />
                  </div>
                  <p className="truncate font-display text-base font-bold tracking-tight text-slate-100">
                    nexStayIn
                  </p>
                </div>
                <button
                  aria-label="Close menu"
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-slate-100"
                >
                  <X size={20} />
                </button>
              </div>
              <SidebarNav sections={sectionsWithBadges} onNavigate={() => setMobileOpen(false)} />
              <div className="shrink-0 border-t border-white/10 p-4">
                {preview ? <PreviewLogin /> : <OwnerLogoutButton onDone={() => setMobileOpen(false)} />}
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
              <OwnerThemeToggle />
              {account}
            </div>
          </div>
        </header>

        <main className="dashboard-main-pad scroll-container flex-1 overflow-y-auto overflow-x-hidden">
          {children}
        </main>

        <OwnerMobileNav onOpenMenu={() => setMobileOpen(true)} navAccess={effectiveNavAccess} isSubOwner={effectiveIsSubOwner} />
      </div>

    </div>
  );
}
