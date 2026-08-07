import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { staggerItem } from '../motion/motion';

const iconTones = {
  brand: 'bg-gradient-to-br from-brand/15 to-teal-400/10 text-brand',
  success: 'bg-gradient-to-br from-emerald-100 to-emerald-50 text-success',
  gold: 'bg-gradient-to-br from-amber-100 to-amber-50 text-gold',
  rust: 'bg-gradient-to-br from-rose-100 to-rose-50 text-rust',
  admin: 'bg-gradient-to-br from-admin-soft to-admin-soft/60 text-admin',
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'brand',
  suffix,
  to,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: keyof typeof iconTones;
  suffix?: string;
  to?: string;
}) {
  const card = (
    <motion.div
      variants={staggerItem}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-line/70 bg-surface p-5 shadow-card transition-shadow hover:shadow-cardHover',
        to && 'cursor-pointer',
      )}
    >
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-brand/5 transition-transform group-hover:scale-110" />
      <div className="relative flex items-center gap-4">
        <div
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-xl shadow-sm',
            iconTones[tone],
          )}
        >
          <Icon size={22} strokeWidth={2.25} />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
          <p className="font-display text-2xl font-bold text-ink">
            {value}
            {suffix && <span className="ml-1 text-sm font-medium text-ink-faint">{suffix}</span>}
          </p>
        </div>
      </div>
    </motion.div>
  );

  if (to) {
    return (
      <Link to={to} className="block no-underline">
        {card}
      </Link>
    );
  }

  return card;
}
