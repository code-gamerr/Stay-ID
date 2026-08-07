import { motion, useReducedMotion } from 'framer-motion';
import { forwardRef, HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { scrollRevealSoft } from '../motion/motion';

type Props = HTMLAttributes<HTMLDivElement> & {
  hover?: boolean;
  glass?: boolean;
  /** Animate into view on scroll (default false for dense ops UIs). */
  reveal?: boolean;
};

export const Card = forwardRef<HTMLDivElement, Props>(function Card(
  { className, hover = false, glass = false, reveal = false, children, style, id, role, tabIndex, ...props },
  ref,
) {
  const reduced = useReducedMotion();
  const baseClass = cn(
    'rounded-2xl border border-line/80 bg-surface p-5 shadow-card',
    glass && 'glass',
    hover && 'transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-cardHover',
    className,
  );

  if (!reveal || reduced) {
    return (
      <div ref={ref} className={baseClass} style={style} id={id} role={role} tabIndex={tabIndex} {...props}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      ref={ref}
      className={baseClass}
      style={style}
      id={id}
      role={role}
      tabIndex={tabIndex}
      initial={scrollRevealSoft.initial}
      whileInView={scrollRevealSoft.whileInView}
      viewport={scrollRevealSoft.viewport}
      transition={scrollRevealSoft.transition}
    >
      {children}
    </motion.div>
  );
});
