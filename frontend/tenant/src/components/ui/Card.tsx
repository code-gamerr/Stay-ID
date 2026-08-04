import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../../lib/cn';
import { scrollRevealSoft } from '../motion/motion';

export function Card({
  className,
  children,
  reveal = false,
}: {
  className?: string;
  children: React.ReactNode;
  reveal?: boolean;
}) {
  const reduced = useReducedMotion();
  const baseClass = cn('rounded-2xl border border-line bg-surface p-4 shadow-card', className);

  if (!reveal || reduced) {
    return <div className={baseClass}>{children}</div>;
  }

  return (
    <motion.div
      className={baseClass}
      initial={scrollRevealSoft.initial}
      whileInView={scrollRevealSoft.whileInView}
      viewport={scrollRevealSoft.viewport}
      transition={scrollRevealSoft.transition}
    >
      {children}
    </motion.div>
  );
}
