import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  BedDouble,
  Bell,
  Check,
  ChevronDown,
  CreditCard,
  Download,
  Fingerprint,
  Menu,
  MessageSquare,
  Shield,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  fadeUpView,
  floatOrb,
  heroItem,
  heroStagger,
  iconWiggle,
  landingEase,
  scaleInView,
  springSnappy,
  staggerFast,
  staggerSection,
  viewport,
} from './landing-motion';
import { ContactSalesModal } from '../signup/ContactSalesModal';
import { mobileAppDownloadUrl, isDirectAppFileDownload } from '../../lib/mobile-app-download';

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

const stats = [
  { value: '53+', label: 'Data models' },
  { value: '10', label: 'Platform modules' },
  { value: '<2 min', label: 'Aadhaar check-in' },
  { value: '24/7', label: 'Occupancy visibility' },
];

const marqueeItems = [
  'Aadhaar verification',
  'Bed-level occupancy',
  'Rent & deposits',
  'Fraud investigations',
  'Automation rules',
  'Owner dashboard',
  'Razorpay checkout',
  'Complaint tracking',
];

const pgCycle = [
  { label: 'Knock & verify', detail: 'Aadhaar search before keys' },
  { label: 'Assign bed', detail: 'Room + occupancy live' },
  { label: 'Run the month', detail: 'Rent, dues, complaints' },
  { label: 'Checkout clean', detail: 'Deposit + audit trail' },
];

const featureGroups = [
  {
    id: 'move-in',
    title: 'Move-in & inventory',
    blurb: 'Who is staying, and where.',
    items: [
      {
        num: '01',
        icon: Fingerprint,
        title: 'Verified tenant identity',
        description:
          'Aadhaar-backed search, encrypted storage, and reputation scores so you know who is on your property before keys change hands.',
        accent: 'from-violet-500 to-purple-600',
        iconBg: 'bg-violet-100',
        iconColor: 'text-violet-600',
      },
      {
        num: '02',
        icon: BedDouble,
        title: 'Rooms, beds & occupancy',
        description:
          'Allocate beds, track live occupancy per room, and free inventory automatically on checkout — no spreadsheet chaos.',
        accent: 'from-orange-500 to-amber-500',
        iconBg: 'bg-orange-100',
        iconColor: 'text-orange-600',
      },
    ],
  },
  {
    id: 'monthly',
    title: 'Every month on the property',
    blurb: 'Money, issues, and nudges — not three apps.',
    items: [
      {
        num: '03',
        icon: CreditCard,
        title: 'Rent, tokens & deposits',
        description:
          'Ledger-style payments, token amounts, refund workflows, and overdue visibility in one billing layer.',
        accent: 'from-emerald-500 to-teal-500',
        iconBg: 'bg-emerald-100',
        iconColor: 'text-emerald-600',
      },
      {
        num: '04',
        icon: MessageSquare,
        title: 'Complaints & maintenance',
        description:
          'Categorized complaints, maintenance requests, and escalation trails owners can resolve without WhatsApp groups.',
        accent: 'from-sky-500 to-blue-600',
        iconBg: 'bg-sky-100',
        iconColor: 'text-sky-600',
      },
      {
        num: '05',
        icon: Bell,
        title: 'Automation & reminders',
        description:
          'Rent-due rules, scheduled notifications, and a notification center — ready for SMS, email, and WhatsApp delivery.',
        accent: 'from-fuchsia-500 to-pink-500',
        iconBg: 'bg-fuchsia-100',
        iconColor: 'text-fuchsia-600',
      },
    ],
  },
  {
    id: 'trust',
    title: 'When stakes are high',
    blurb: 'Oversight owners and admins both need.',
    items: [
      {
        num: '06',
        icon: Shield,
        title: 'Trust & fraud layer',
        description:
          'Fraud reports, admin investigations, and platform audit logs for operators who need compliance-grade oversight.',
        accent: 'from-indigo-500 to-violet-600',
        iconBg: 'bg-indigo-100',
        iconColor: 'text-indigo-600',
        highlight: true,
      },
    ],
  },
];

const steps = [
  {
    step: '01',
    title: 'Onboard your property',
    text: 'Add PGs or hostels, configure rooms and beds, set rent and deposit defaults.',
  },
  {
    step: '02',
    title: 'Verify & check in tenants',
    text: 'Search by Aadhaar, register identity, assign room/bed, and open the stay in one flow.',
  },
  {
    step: '03',
    title: 'Run operations daily',
    text: 'Track payments, complaints, maintenance, and occupancy from a single owner dashboard.',
  },
  {
    step: '04',
    title: 'Checkout with confidence',
    text: 'Structured checkout, deposit refunds, co-tenant feedback, and freed beds — all audited.',
  },
];

const plans = [
  {
    id: 'starter',
    name: 'Starter',
    price: '999',
    period: 'per month',
    description: 'Single property owners getting off spreadsheets.',
    highlighted: false,
    cta: 'Get started',
    features: [
      '1 property · up to 30 beds',
      'Tenant registry & Aadhaar search',
      'Check-in / check-out workflows',
      'Payments & deposit tracking',
      'Occupancy & room management',
      'Email support',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '2,499',
    period: 'per month',
    description: 'Growing operators with multiple locations.',
    highlighted: true,
    badge: 'Most popular',
    cta: 'Get started',
    features: [
      'Up to 5 properties · unlimited beds',
      'Everything in Starter',
      'Complaints & maintenance module',
      'Billing: tokens, refunds, invoices',
      'Automation rules & notification center',
      'Reports & analytics',
      'Priority support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    period: 'tailored',
    description: 'Chains, franchises, and platform partners.',
    highlighted: false,
    cta: 'Talk to sales',
    features: [
      'Unlimited properties & admins',
      'Custom RBAC & SSO (roadmap)',
      'Dedicated onboarding',
      'API access & data export',
      'SLA & audit compliance pack',
      'White-label options (on request)',
    ],
  },
];

const faqs = [
  {
    q: 'Is StayID only for PGs?',
    a: 'StayID is built for PGs, hostels, co-living, and any shared accommodation where identity, beds, and rent cycles matter.',
  },
  {
    q: 'How does Aadhaar verification work?',
    a: 'Tenants are matched via hashed Aadhaar lookup. Sensitive data is encrypted; owners see verification status and trust signals, not raw ID numbers in the UI.',
  },
  {
    q: 'Can I switch plans later?',
    a: 'Yes. Upgrade or downgrade anytime. Property limits apply on the next billing cycle; your data stays intact.',
  },
  {
    q: 'How does payment work?',
    a: 'Subscribe via Razorpay at signup. After payment succeeds, you receive a one-time secure link with your unique owner login credentials.',
  },
];

const testimonials = [
  {
    quote:
      'We replaced three WhatsApp groups and a rent Excel with StayID. Check-in with Aadhaar alone saved hours every week.',
    name: 'Rajesh K.',
    role: 'Owner, 48-bed PG · Bengaluru',
  },
  {
    quote:
      'Occupancy and bed allocation finally match reality. Our team sees who is in which room without calling the warden.',
    name: 'Priya M.',
    role: 'Operations lead · 3 properties',
  },
];

function scrollTo(id: string) {
  document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
}

function Section({
  children,
  className = '',
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <motion.section
      id={id}
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={viewport}
      variants={staggerSection}
    >
      {children}
    </motion.section>
  );
}

function FloatingBleeds() {
  return (
    <>
      <motion.div
        className="pointer-events-none absolute -left-16 top-10 h-[18rem] w-[18rem] rounded-full bg-violet-400/45 blur-[90px] sm:-left-24 sm:h-[22rem] sm:w-[22rem] sm:blur-[100px]"
        animate={floatOrb(16, 0)}
      />
      <motion.div
        className="pointer-events-none absolute left-1/3 top-1/2 h-52 w-52 -translate-y-1/2 rounded-full bg-pink-400/35 blur-[80px] sm:h-64 sm:w-64 sm:blur-[88px]"
        animate={floatOrb(12, 2)}
      />
      <motion.div
        className="pointer-events-none absolute -right-10 top-24 h-56 w-56 rounded-full bg-orange-400/40 blur-[80px] sm:-right-16 sm:h-72 sm:w-72 sm:blur-[90px]"
        animate={floatOrb(14, 1)}
      />
      <motion.div
        className="pointer-events-none absolute bottom-0 right-1/4 h-44 w-44 rounded-full bg-fuchsia-400/30 blur-[70px] sm:h-56 sm:w-56 sm:blur-[80px]"
        animate={floatOrb(18, 3)}
      />
    </>
  );
}

function MarqueeStrip() {
  const items = [...marqueeItems, ...marqueeItems];
  return (
    <div className="relative max-w-full overflow-x-clip border-y border-stone-200/80 bg-white py-4">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent sm:w-24" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent sm:w-24" />
      <motion.div
        className="flex w-max max-w-none gap-10"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      >
        {items.map((label, i) => (
          <span
            key={`${label}-${i}`}
            className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-stone-500"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
            {label}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function PgCycleTimeline() {
  return (
    <ol className="relative mt-8 space-y-0">
      <div
        aria-hidden
        className="absolute bottom-3 left-[11px] top-3 w-px bg-gradient-to-b from-violet-300 via-pink-300 to-orange-300"
      />
      {pgCycle.map((step, i) => (
        <motion.li
          key={step.label}
          className="relative flex gap-4 pb-7 last:pb-0"
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ delay: i * 0.1, duration: 0.45, ease: landingEase }}
        >
          <motion.span
            className="relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-white bg-stone-900 text-[10px] font-bold text-white shadow-sm"
            whileInView={{ scale: [0.6, 1.1, 1] }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 + i * 0.1, duration: 0.35 }}
          >
            {i + 1}
          </motion.span>
          <div>
            <p className="text-sm font-bold text-stone-900">{step.label}</p>
            <p className="mt-0.5 text-xs font-medium text-stone-500">{step.detail}</p>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

function HeroDashboard() {
  const statStrip = [
    { label: 'Tenants', value: '48' },
    { label: 'Occupancy', value: '87%' },
    { label: 'Rent due', value: '₹1.2L' },
  ];

  const rows = [
    { name: 'Ananya Sharma', room: '204-B', rent: '₹12,000', status: 'Paid' },
    { name: 'Rohit Menon', room: '112-A', rent: '₹9,500', status: 'Due 3 Jun' },
    { name: 'Sneha Patel', room: '305', rent: '₹11,000', status: 'Paid' },
  ];

  return (
    <motion.div
      className="relative w-full min-w-0 lg:mt-2"
      initial="hidden"
      animate="visible"
      variants={scaleInView}
    >
      <motion.div
        className="landing-card-shine origin-top-right lg:rotate-[1deg]"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_20px_50px_-12px_rgba(109,40,217,0.25)]">
          <div className="flex items-center gap-2 border-b border-stone-100 bg-stone-50/90 px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            <span className="ml-2 truncate text-[11px] text-stone-500">stayid.app/owner · GreenView PG</span>
          </div>

          <div className="flex min-h-[280px]">
            <div className="hidden w-[38%] border-r border-stone-100 bg-stone-50/80 p-4 sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-400">Owner</p>
              <p className="mt-1 text-sm font-bold text-stone-900">Dashboard</p>
              <ul className="mt-5 space-y-2.5 text-xs font-medium text-stone-600">
                <li className="text-violet-700">Overview</li>
                <li>Tenants</li>
                <li>Properties</li>
                <li>Payments</li>
              </ul>
            </div>

            <div className="min-w-0 flex-1 p-4 sm:p-5">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-100 pb-3">
                <div>
                  <p className="text-sm font-bold text-stone-900">Today</p>
                  <p className="text-xs text-stone-500">3 properties · Bengaluru</p>
                </div>
                <motion.div
                  className="flex gap-4"
                  variants={staggerFast}
                  initial="hidden"
                  animate="visible"
                >
                  {statStrip.map((s, i) => (
                    <motion.div key={s.label} variants={fadeUpView} custom={i}>
                      <p className="text-[10px] font-medium uppercase text-stone-400">{s.label}</p>
                      <p className="font-landing-display text-lg font-bold tabular-nums text-stone-900">
                        {s.value}
                      </p>
                    </motion.div>
                  ))}
                </motion.div>
              </div>

              <div className="mt-4 overflow-hidden rounded-lg border border-stone-200">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Tenant</th>
                      <th className="hidden px-2 py-2 font-semibold sm:table-cell">Room</th>
                      <th className="px-2 py-2 font-semibold">Rent</th>
                      <th className="px-2 py-2 text-right font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {rows.map((r, i) => (
                      <motion.tr
                        key={r.name}
                        initial={{ opacity: 0, x: 6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 + i * 0.08, ease: landingEase }}
                        className="text-stone-700"
                      >
                        <td className="px-3 py-2.5 font-medium text-stone-900">{r.name}</td>
                        <td className="hidden px-2 py-2.5 sm:table-cell">{r.room}</td>
                        <td className="px-2 py-2.5 tabular-nums">{r.rent}</td>
                        <td className="px-2 py-2.5 text-right">
                          <span
                            className={
                              r.status === 'Paid' ? 'text-emerald-700' : 'font-semibold text-amber-800'
                            }
                          >
                            {r.status}
                          </span>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-100">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 via-pink-500 to-orange-400 bg-[length:200%_100%] animate-gradient-shift"
                  initial={{ width: 0 }}
                  animate={{ width: '87%' }}
                  transition={{ delay: 0.6, duration: 1.2, ease: landingEase }}
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function LandingPage() {
  const [billingAnnual, setBillingAnnual] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [salesOpen, setSalesOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const openSales = useCallback(() => setSalesOpen(true), []);

  const { scrollY } = useScroll();
  const headerBg = useTransform(
    scrollY,
    [0, 72],
    ['rgba(248,246,243,0)', 'rgba(250,249,247,0.78)'],
  );
  const headerBorder = useTransform(
    scrollY,
    [0, 72],
    ['rgba(255,255,255,0)', 'rgba(231,229,228,0.55)'],
  );
  const headerBlur = useTransform(scrollY, [0, 72], ['blur(0px)', 'blur(20px)']);
  const headerBoxShadow = useTransform(
    scrollY,
    [0, 72],
    ['0 0 0 rgba(0,0,0,0)', '0 8px 32px rgba(91,33,182,0.08), 0 1px 0 rgba(255,255,255,0.6) inset'],
  );
  const navPillBg = useTransform(
    scrollY,
    [0, 72],
    ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.88)'],
  );
  const navPillBorder = useTransform(
    scrollY,
    [0, 72],
    ['rgba(255,255,255,0.55)', 'rgba(231,229,228,0.9)'],
  );
  const headerBackdrop = useMotionTemplate`saturate(180%) ${headerBlur}`;

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 80, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 80, damping: 20 });
  const spotlight = useMotionTemplate`radial-gradient(600px circle at ${smoothX}px ${smoothY}px, rgba(244,114,182,0.12), transparent 65%)`;

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [mouseX, mouseY]);

  return (
    <div className="landing-page relative min-h-screen overflow-x-clip bg-[#faf9f7] font-landing text-stone-900 antialiased">
      <motion.div
        className="pointer-events-none fixed inset-0 z-0"
        style={{ background: spotlight }}
      />

      {/* Nav — transparent over hero, glass on scroll */}
      <motion.header
        className="safe-top fixed inset-x-0 top-0 z-50 border-b"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: landingEase }}
        style={{
          backgroundColor: headerBg,
          borderColor: headerBorder,
          boxShadow: headerBoxShadow,
          backdropFilter: headerBackdrop,
          WebkitBackdropFilter: headerBackdrop,
        }}
      >
        <div className="landing-shell flex h-[4.25rem] items-center gap-2 sm:h-[4.5rem] sm:gap-3 lg:gap-4">
          <Link to="/" className="group flex min-w-0 shrink-0 items-center gap-2">
            <motion.div
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-orange-500 shadow-md shadow-violet-500/25 sm:h-10 sm:w-10 sm:rounded-2xl sm:shadow-lg"
              whileHover={{ rotate: [0, -6, 6, 0], scale: 1.05 }}
              transition={{ duration: 0.4 }}
            >
              <span className="font-landing-display text-base font-extrabold text-white sm:text-lg">
                S
              </span>
            </motion.div>
            <span className="font-landing-display text-base font-bold tracking-tight text-stone-900 sm:text-xl">
              StayID
            </span>
          </Link>

          <nav
            className="landing-nav-scroll hidden min-w-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-x-contain md:block"
            aria-label="Page sections"
          >
            <div className="flex min-h-[2.75rem] items-center justify-start px-0.5 md:justify-center">
              <motion.div
                className="flex w-max shrink-0 items-center gap-0.5 rounded-full p-1 shadow-sm"
                style={{
                  backgroundColor: navPillBg,
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: navPillBorder,
                }}
              >
                {navLinks.map((l) => (
                  <motion.button
                    key={l.href}
                    type="button"
                    onClick={() => scrollTo(l.href)}
                    className="shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold text-stone-600 transition-colors hover:bg-white/60 hover:text-violet-800 sm:px-4"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {l.label}
                  </motion.button>
                ))}
              </motion.div>
            </div>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <a
              href={mobileAppDownloadUrl}
              {...(isDirectAppFileDownload
                ? { download: 'stayid.apk' as const }
                : { target: '_blank' as const, rel: 'noopener noreferrer' as const })}
              className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-stone-600 transition hover:bg-white/50 hover:text-violet-700 md:inline-flex"
            >
              <Download size={16} />
              Download app
            </a>
            <Link
              to="/login"
              className="hidden rounded-full px-3 py-2 text-sm font-semibold text-stone-600 transition hover:bg-white/50 hover:text-violet-700 md:inline"
            >
              Sign in
            </Link>
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/signup?plan=growth"
                className="landing-shimmer-btn inline-flex items-center justify-center whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-bold text-white shadow-lg shadow-violet-500/30 sm:px-5 sm:py-2.5 animate-shimmer-btn"
              >
                Get started
              </Link>
            </motion.div>
            <button
              type="button"
              className="touch-btn inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200/80 bg-white/70 text-stone-700 md:hidden"
              aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: landingEase }}
              className="overflow-hidden border-t border-stone-200/60 bg-white/95 backdrop-blur-xl md:hidden"
            >
              <div className="landing-shell space-y-1 py-3">
                {navLinks.map((l) => (
                  <button
                    key={l.href}
                    type="button"
                    onClick={() => {
                      scrollTo(l.href);
                      setMobileNavOpen(false);
                    }}
                    className="touch-btn flex w-full items-center rounded-xl px-3 py-3 text-left text-sm font-semibold text-stone-700 hover:bg-violet-50"
                  >
                    {l.label}
                  </button>
                ))}
                <a
                  href={mobileAppDownloadUrl}
                  {...(isDirectAppFileDownload
                    ? { download: 'stayid.apk' as const }
                    : { target: '_blank' as const, rel: 'noopener noreferrer' as const })}
                  onClick={() => setMobileNavOpen(false)}
                  className="touch-btn flex w-full items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-stone-700 hover:bg-violet-50"
                >
                  <Download size={16} />
                  Download app
                </a>
                <Link
                  to="/login"
                  onClick={() => setMobileNavOpen(false)}
                  className="touch-btn flex w-full items-center rounded-xl px-3 py-3 text-sm font-semibold text-stone-700 hover:bg-violet-50"
                >
                  Sign in
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Hero — full-bleed background, content on shared rail */}
      <section className="landing-grid-pattern relative overflow-x-clip overflow-y-hidden bg-[#f8f6f3] pb-16 pt-[5.5rem] sm:pb-20 lg:pb-28 lg:pt-24">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              'radial-gradient(ellipse 90% 70% at 0% 0%, rgba(167,139,250,0.42) 0%, transparent 55%), radial-gradient(ellipse 65% 55% at 55% 35%, rgba(244,114,182,0.28) 0%, transparent 50%), radial-gradient(ellipse 70% 60% at 100% 10%, rgba(251,146,60,0.32) 0%, transparent 50%)',
          }}
        />
        <FloatingBleeds />

        <div className="landing-shell relative z-10 grid min-w-0 items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.15fr)] lg:items-start lg:gap-12 xl:gap-16">
          <motion.div className="min-w-0" variants={heroStagger} initial="hidden" animate="visible">
            <motion.span
              variants={heroItem}
              className="inline-flex max-w-full items-center gap-2 rounded-full border border-violet-200/80 bg-white/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-800 shadow-sm sm:px-4 sm:text-xs"
            >
              <motion.span
                animate={{ rotate: [0, 15, -15, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Sparkles size={14} className="text-violet-600" />
              </motion.span>
              PG & hostel operating system
            </motion.span>
            <motion.h1
              variants={heroItem}
              className="mt-5 font-landing-display text-[2.15rem] font-extrabold leading-[1.08] tracking-tight text-stone-900 sm:mt-6 sm:text-5xl lg:text-[3.35rem]"
            >
              Run your stays.
              <br />
              <span className="landing-gradient-text">Trust every tenant.</span>
            </motion.h1>
            <motion.p
              variants={heroItem}
              className="mt-5 max-w-xl text-base font-medium leading-relaxed text-stone-700 sm:mt-6 sm:text-lg"
            >
              StayID unifies identity verification, bed-level occupancy, rent collection, and
              operations — the ERP your PG deserved, with a fraud-aware trust layer built in.
            </motion.p>
            <motion.div
              variants={heroItem}
              className="mt-8 flex w-full min-w-0 flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center"
            >
              <motion.div className="w-full sm:w-auto" whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/signup?plan=growth"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-stone-900 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-stone-900/25 sm:w-auto"
                >
                  Get started
                  <motion.span
                    animate={{ x: [0, 4, 0] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                  >
                    <ArrowRight size={18} />
                  </motion.span>
                </Link>
              </motion.div>
              <motion.a
                href={mobileAppDownloadUrl}
                {...(isDirectAppFileDownload
                  ? { download: 'stayid.apk' as const }
                  : { target: '_blank' as const, rel: 'noopener noreferrer' as const })}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-violet-300 bg-white px-7 py-3.5 text-sm font-bold text-violet-900 shadow-sm sm:w-auto"
                whileHover={{ scale: 1.03, borderColor: '#7c3aed', backgroundColor: '#f5f3ff' }}
                whileTap={{ scale: 0.98 }}
              >
                <Download size={18} />
                Download app
              </motion.a>
              <motion.button
                type="button"
                onClick={() => scrollTo('#pricing')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-stone-300 bg-white px-7 py-3.5 text-sm font-bold text-stone-900 shadow-sm sm:w-auto"
                whileHover={{ scale: 1.03, borderColor: '#a78bfa', backgroundColor: '#f5f3ff' }}
                whileTap={{ scale: 0.98 }}
              >
                View pricing
              </motion.button>
            </motion.div>
            <motion.p variants={heroItem} className="mt-4 text-sm font-semibold text-stone-500">
              Razorpay checkout · One-time secure login after payment
            </motion.p>
          </motion.div>

          <HeroDashboard />
        </div>
      </section>

      <MarqueeStrip />

      {/* Stats */}
      <section className="relative border-b border-stone-200 bg-white py-14">
        <motion.div
          className="landing-shell grid grid-cols-2 gap-8 md:grid-cols-4"
          variants={staggerSection}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              variants={fadeUpView}
              custom={i}
              whileHover={{ y: -4, scale: 1.02 }}
              className="text-center md:text-left"
            >
              <motion.p
                className="font-landing-display text-3xl font-extrabold text-stone-900 md:text-4xl"
                initial={{ scale: 0.5, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ type: 'spring', stiffness: 200, damping: 15, delay: i * 0.08 }}
              >
                {s.value}
              </motion.p>
              <p className="mt-1 text-sm font-semibold text-stone-600">{s.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <Section id="features" className="scroll-mt-24 py-20 lg:py-28">
        <div className="landing-shell">
          <div className="lg:grid lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-14 xl:grid-cols-[minmax(0,22rem)_1fr] xl:gap-20">
            <motion.aside
              className="lg:sticky lg:top-28 lg:self-start"
              variants={fadeUpView}
            >
              <motion.p
                className="text-sm font-bold uppercase tracking-widest text-violet-600"
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                Platform
              </motion.p>
              <h2 className="mt-3 font-landing-display text-3xl font-extrabold leading-[1.12] tracking-tight text-stone-900 sm:text-[2.35rem]">
                From first knock to{' '}
                <span className="landing-gradient-text">final refund</span>
              </h2>
              <p className="mt-4 text-base font-medium leading-relaxed text-stone-700">
                Six modules mapped to how owners actually work — not a generic feature grid.
              </p>

              <div className="mt-8 rounded-2xl border border-stone-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Typical PG cycle
                </p>
                <PgCycleTimeline />
              </div>

              <motion.p
                className="mt-6 hidden text-xs font-semibold text-stone-500 lg:block"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.5 }}
              >
                Owner-scoped · audit-ready · one dashboard
              </motion.p>
            </motion.aside>

            <motion.div className="mt-12 space-y-10 lg:mt-0" variants={staggerSection}>
              {featureGroups.map((group, gi) => (
                <motion.div key={group.id} variants={fadeUpView} custom={gi}>
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-stone-200 pb-3">
                    <h3 className="font-landing-display text-lg font-bold text-stone-900">
                      {group.title}
                    </h3>
                    <p className="text-sm font-medium text-stone-500">{group.blurb}</p>
                  </div>

                  <ul className="mt-1 divide-y divide-stone-100">
                    {group.items.map((f, fi) => (
                      <motion.li
                        key={f.num}
                        variants={fadeUpView}
                        custom={fi}
                        whileHover={{ x: 4 }}
                        transition={springSnappy}
                        className={`group flex gap-4 py-6 sm:gap-5 sm:py-7 ${
                          'highlight' in f && f.highlight
                            ? 'relative rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-50/90 via-white to-indigo-50/50 px-3 sm:px-5'
                            : ''
                        }`}
                      >
                        <span className="hidden w-8 shrink-0 pt-1 font-landing-display text-2xl font-extrabold tabular-nums text-stone-200 transition-colors group-hover:text-stone-300 sm:block">
                          {f.num}
                        </span>
                        <motion.div
                          initial="rest"
                          whileHover="hover"
                          variants={iconWiggle}
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${f.iconBg} shadow-sm ring-1 ring-black/[0.04]`}
                        >
                          <f.icon size={20} className={f.iconColor} strokeWidth={1.75} />
                        </motion.div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-stone-400 sm:hidden">
                              {f.num}
                            </span>
                            <h4 className="font-landing-display text-base font-bold text-stone-900 sm:text-lg">
                              {f.title}
                            </h4>
                          </div>
                          <p className="mt-1.5 text-sm font-medium leading-relaxed text-stone-700">
                            {f.description}
                          </p>
                        </div>
                        <div
                          aria-hidden
                          className={`hidden w-1 shrink-0 self-stretch rounded-full bg-gradient-to-b opacity-0 transition-opacity group-hover:opacity-100 lg:block ${f.accent}`}
                        />
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </Section>

      {/* How it works */}
      <Section
        id="how-it-works"
        className="relative scroll-mt-24 overflow-x-clip overflow-y-hidden border-y border-stone-800 bg-stone-900 py-20 text-white lg:py-28"
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-900/20 via-transparent to-pink-900/10" />
        <div className="landing-shell relative">
          <motion.div variants={fadeUpView} className="max-w-xl">
            <p className="text-sm font-bold uppercase tracking-widest text-orange-400">Workflow</p>
            <h2 className="mt-3 font-landing-display text-3xl font-extrabold sm:text-4xl">
              From empty room to closed ledger
            </h2>
          </motion.div>
          <motion.div className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-4" variants={staggerSection}>
            {steps.map((s, i) => (
              <motion.div
                key={s.step}
                variants={fadeUpView}
                custom={i}
                whileHover={{ y: -6, transition: springSnappy }}
                className="relative rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
              >
                <motion.span
                  className="font-landing-display text-5xl font-extrabold text-white/20"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  {s.step}
                </motion.span>
                <h3 className="mt-2 font-landing-display text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm font-medium leading-relaxed text-stone-300">{s.text}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </Section>

      {/* Testimonials */}
      <section className="py-20">
        <div className="landing-shell">
          <motion.div
            className="grid gap-8 md:grid-cols-2"
            variants={staggerSection}
            initial="hidden"
            whileInView="visible"
            viewport={viewport}
          >
            {testimonials.map((t, i) => (
              <motion.blockquote
                key={t.name}
                variants={fadeUpView}
                custom={i}
                whileHover={{ y: -6, rotate: i === 0 ? -0.5 : 0.5 }}
                transition={springSnappy}
                className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm"
              >
                <div className="mb-4 flex gap-1 text-orange-400">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <motion.span
                      key={j}
                      initial={{ opacity: 0, scale: 0 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + j * 0.06 }}
                    >
                      <Star size={16} fill="currentColor" />
                    </motion.span>
                  ))}
                </div>
                <p className="text-lg font-medium leading-relaxed text-stone-800">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <footer className="mt-6">
                  <p className="font-semibold text-stone-900">{t.name}</p>
                  <p className="text-sm text-stone-500">{t.role}</p>
                </footer>
              </motion.blockquote>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Pricing */}
      <Section id="pricing" className="scroll-mt-24 bg-mesh-landing py-20 lg:py-28">
        <div className="landing-shell">
          <motion.div className="mx-auto max-w-2xl text-center" variants={fadeUpView}>
            <p className="text-sm font-bold uppercase tracking-widest text-violet-600">Pricing</p>
            <h2 className="mt-3 font-landing-display text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
              Simple subscription. Serious operations.
            </h2>
            <p className="mt-4 text-lg font-medium text-stone-700">
              Pay per property scale via Razorpay. All plans include hosting, updates, and owner
              dashboard access.
            </p>

            <motion.div
              className="mt-8 inline-flex items-center gap-3 rounded-full border border-stone-200 bg-white p-1 shadow-sm"
              layout
            >
              <motion.button
                type="button"
                onClick={() => setBillingAnnual(false)}
                className={`rounded-full px-5 py-2 text-sm font-semibold ${
                  !billingAnnual ? 'bg-stone-900 text-white' : 'text-stone-600'
                }`}
                whileTap={{ scale: 0.96 }}
                layout
              >
                Monthly
              </motion.button>
              <motion.button
                type="button"
                onClick={() => setBillingAnnual(true)}
                className={`rounded-full px-5 py-2 text-sm font-semibold ${
                  billingAnnual ? 'bg-stone-900 text-white' : 'text-stone-600'
                }`}
                whileTap={{ scale: 0.96 }}
                layout
              >
                Annual
                <span className="ml-1.5 text-xs font-bold text-emerald-500">−20%</span>
              </motion.button>
            </motion.div>
          </motion.div>

          <motion.div className="mt-14 grid gap-8 lg:grid-cols-3" variants={staggerSection} layout>
            <AnimatePresence mode="popLayout">
              {plans.map((plan, i) => {
                const displayPrice =
                  plan.price === 'Custom'
                    ? 'Custom'
                    : billingAnnual
                      ? String(Math.round(Number(plan.price) * 12 * 0.8))
                      : plan.price;
                const displayPeriod =
                  plan.price === 'Custom' ? plan.period : billingAnnual ? 'per year' : plan.period;

                return (
                  <motion.div
                    key={plan.id}
                    layout
                    variants={fadeUpView}
                    custom={i}
                    whileHover={{ y: -10, scale: plan.highlighted ? 1.03 : 1.02 }}
                    transition={springSnappy}
                    className={`relative flex flex-col rounded-3xl border p-8 ${
                      plan.highlighted
                        ? 'border-violet-300 bg-white shadow-xl shadow-violet-500/20 ring-2 ring-violet-500/25'
                        : 'border-stone-200 bg-white shadow-sm'
                    }`}
                  >
                    {'badge' in plan && plan.badge && (
                      <motion.span
                        className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-600 via-pink-500 to-orange-500 px-4 py-1 text-xs font-bold text-white"
                        animate={{ scale: [1, 1.05, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        {plan.badge}
                      </motion.span>
                    )}
                    <h3 className="font-landing-display text-xl font-bold text-stone-900">
                      {plan.name}
                    </h3>
                    <p className="mt-2 text-sm text-stone-500">{plan.description}</p>
                    <div className="mt-6 flex items-baseline gap-1 overflow-hidden">
                      {plan.price !== 'Custom' && (
                        <span className="text-sm font-semibold text-stone-500">₹</span>
                      )}
                      <motion.span
                        key={`${plan.id}-${displayPrice}`}
                        className="font-landing-display text-4xl font-extrabold text-stone-900"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, ease: landingEase }}
                      >
                        {displayPrice}
                      </motion.span>
                      <span className="text-sm text-stone-500">/{displayPeriod}</span>
                    </div>
                    <ul className="mt-8 flex-1 space-y-3">
                      {plan.features.map((feat, fi) => (
                        <motion.li
                          key={feat}
                          className="flex gap-2 text-sm font-medium text-stone-700"
                          initial={{ opacity: 0, x: -8 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: fi * 0.04 }}
                        >
                          <Check size={18} className="shrink-0 text-emerald-500" />
                          {feat}
                        </motion.li>
                      ))}
                    </ul>
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                      {plan.id === 'enterprise' ? (
                        <button
                          type="button"
                          onClick={openSales}
                          className="mt-8 block w-full rounded-full border border-stone-300 bg-stone-50 py-3.5 text-center text-sm font-bold text-stone-900"
                        >
                          {plan.cta}
                        </button>
                      ) : (
                        <Link
                          to={`/signup?plan=${plan.id}&billing=${billingAnnual ? 'annual' : 'monthly'}`}
                          className={`mt-8 block rounded-full py-3.5 text-center text-sm font-bold ${
                            plan.highlighted
                              ? 'bg-gradient-to-r from-violet-600 to-violet-700 text-white shadow-lg shadow-violet-500/30'
                              : 'border border-stone-300 bg-stone-50 text-stone-900'
                          }`}
                        >
                          {plan.cta}
                        </Link>
                      )}
                    </motion.div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>

          <motion.p
            className="mt-10 text-center text-sm text-stone-500"
            variants={fadeUpView}
          >
            GST extra as applicable · UPI / card / netbanking via Razorpay · Cancel anytime
          </motion.p>
        </div>
      </Section>

      {/* FAQ */}
      <Section id="faq" className="scroll-mt-24 py-20">
        <div className="landing-shell">
          <div className="mx-auto max-w-3xl">
          <motion.h2
            className="text-center font-landing-display text-3xl font-extrabold text-stone-900"
            variants={fadeUpView}
          >
            Frequently asked questions
          </motion.h2>
          <motion.div className="mt-10 space-y-3" variants={staggerSection}>
            {faqs.map((item, i) => (
              <motion.div
                key={item.q}
                variants={fadeUpView}
                custom={i}
                layout
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white"
              >
                <motion.button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  whileHover={{ backgroundColor: 'rgba(245,243,255,0.5)' }}
                >
                  <span className="font-semibold text-stone-900">{item.q}</span>
                  <motion.span
                    animate={{ rotate: openFaq === i ? 180 : 0 }}
                    transition={{ duration: 0.3, ease: landingEase }}
                  >
                    <ChevronDown size={20} className="text-stone-400" />
                  </motion.span>
                </motion.button>
                <AnimatePresence initial={false}>
                  {openFaq === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: landingEase }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-stone-100 px-6 pb-4 pt-2 text-sm font-medium leading-relaxed text-stone-700">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </motion.div>
          </div>
        </div>
      </Section>

      {/* CTA */}
      <section className="pb-16 pt-4">
        <div className="landing-shell">
          <motion.div
            className="relative overflow-hidden rounded-3xl border border-stone-200/90 bg-[#f8f6f3] shadow-[0_28px_64px_-28px_rgba(109,40,217,0.22)]"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewport}
            transition={{ duration: 0.55, ease: landingEase }}
          >
          <div
            className="pointer-events-none absolute inset-0 opacity-90"
            aria-hidden
            style={{
              background:
                'radial-gradient(ellipse 70% 80% at 0% 100%, rgba(167,139,250,0.35) 0%, transparent 55%), radial-gradient(ellipse 55% 60% at 100% 0%, rgba(251,146,60,0.28) 0%, transparent 50%), radial-gradient(ellipse 50% 50% at 85% 85%, rgba(244,114,182,0.2) 0%, transparent 45%)',
            }}
          />
          <div className="landing-grid-pattern pointer-events-none absolute inset-0 opacity-40" aria-hidden />

          <div className="relative grid gap-8 p-8 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12 lg:p-12">
            <div className="max-w-xl">
              <motion.p
                className="text-xs font-bold uppercase tracking-widest text-violet-700"
                initial={{ opacity: 0, x: -8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={viewport}
              >
                Start this week
              </motion.p>
              <h2 className="mt-3 font-landing-display text-3xl font-extrabold leading-tight text-stone-900 sm:text-4xl">
                Put your PG on{' '}
                <span className="landing-gradient-text">one operating system</span>
              </h2>
              <p className="mt-4 text-base font-medium leading-relaxed text-stone-700">
                Subscribe via Razorpay, get owner credentials once, then run check-ins, beds, and rent
                from the dashboard above.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch xl:flex-row">
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/signup?plan=growth"
                  className="landing-shimmer-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-500/25 animate-shimmer-btn sm:w-auto lg:min-w-[11rem]"
                >
                  Get started
                  <ArrowRight size={16} />
                </Link>
              </motion.div>
              <motion.a
                href={mobileAppDownloadUrl}
                {...(isDirectAppFileDownload
                  ? { download: 'stayid.apk' as const }
                  : { target: '_blank' as const, rel: 'noopener noreferrer' as const })}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-violet-300/80 bg-white/80 px-8 py-3.5 text-sm font-semibold text-violet-900 backdrop-blur-sm transition hover:border-violet-400 hover:bg-white sm:w-auto lg:min-w-[11rem]"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
              >
                <Download size={16} />
                Download app
              </motion.a>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <button
                  type="button"
                  onClick={openSales}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-violet-300/80 bg-white/80 px-8 py-3.5 text-sm font-semibold text-violet-900 backdrop-blur-sm transition hover:border-violet-400 hover:bg-white sm:w-auto lg:min-w-[11rem]"
                >
                  Contact sales
                </button>
              </motion.div>
            </div>
          </div>

          <div
            className="relative h-1 w-full bg-gradient-to-r from-violet-600 via-pink-500 to-orange-500"
            aria-hidden
          />
        </motion.div>
        </div>
      </section>

      {/* Footer */}
      <motion.footer
        className="relative border-t border-white/10 bg-[#0c0c0c] py-14 text-stone-400 sm:py-16"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={viewport}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          aria-hidden
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.08) 1px, transparent 0)',
            backgroundSize: '28px 28px',
            maskImage: 'linear-gradient(to bottom, black 0%, transparent 70%)',
          }}
        />
        <div className="landing-shell relative">
          <div className="grid gap-12 sm:grid-cols-2 sm:gap-16 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-24">
            <div className="max-w-sm">
              <Link to="/" className="inline-flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-orange-500 text-sm font-bold text-white">
                  S
                </div>
                <span className="font-landing-display text-lg font-bold text-white">StayID</span>
              </Link>
              <p className="mt-4 text-sm font-medium leading-relaxed text-stone-500">
                PG & hostel operating system — identity, beds, rent, and trust in one dashboard.
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-stone-500">
                Product
              </p>
              <ul className="mt-5 space-y-3.5 text-[15px] font-medium text-stone-300">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollTo('#features')}
                    className="transition hover:text-white"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollTo('#pricing')}
                    className="transition hover:text-white"
                  >
                    Pricing
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollTo('#how-it-works')}
                    className="transition hover:text-white"
                  >
                    How it works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollTo('#faq')}
                    className="transition hover:text-white"
                  >
                    FAQ
                  </button>
                </li>
                <li>
                  <a
                    href={mobileAppDownloadUrl}
                    {...(isDirectAppFileDownload
                      ? { download: 'stayid.apk' as const }
                      : { target: '_blank' as const, rel: 'noopener noreferrer' as const })}
                    className="transition hover:text-white"
                  >
                    Download app
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-stone-500">
                Company
              </p>
              <ul className="mt-5 space-y-3.5 text-[15px] font-medium text-stone-300">
                <li>
                  <button type="button" onClick={openSales} className="transition hover:text-white">
                    Contact
                  </button>
                </li>
                <li>
                  <Link to="/login" className="transition hover:text-white">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="transition hover:text-white">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="transition hover:text-white">
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-stone-600">
              © {new Date().getFullYear()} StayID · PG & hostel operations
            </p>
            <div className="flex gap-6 text-sm font-medium text-stone-500">
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-stone-300"
              >
                Twitter
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-stone-300"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      </motion.footer>

      <ContactSalesModal open={salesOpen} onClose={() => setSalesOpen(false)} />
    </div>
  );
}
