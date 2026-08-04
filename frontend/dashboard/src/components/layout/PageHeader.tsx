import { motion, useReducedMotion } from 'framer-motion';
import { ease, scrollRevealSoft } from '../motion/motion';

/**
 * In-shell pages: shell already shows the route title on desktop.
 * Keep a compact mobile title + description/actions.
 */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.header
      className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between"
      initial={reduced ? false : scrollRevealSoft.initial}
      whileInView={reduced ? undefined : scrollRevealSoft.whileInView}
      viewport={scrollRevealSoft.viewport}
      transition={{ duration: 0.4, ease }}
    >
      <div className="min-w-0">
        <h1 className="font-display text-xl font-bold tracking-tight text-ink lg:sr-only">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-muted lg:mt-0">{description}</p>
        ) : null}
      </div>
      {action ? (
        <div className="w-full shrink-0 sm:w-auto [&_a]:w-full [&_button]:w-full sm:[&_a]:w-auto sm:[&_button]:w-auto">
          {action}
        </div>
      ) : null}
    </motion.header>
  );
}
