import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ease } from './motion';

function scrollMainToTop() {
  const main = document.querySelector('main');
  if (main) {
    main.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Dashboard-only route transition (owner/admin shells). Never wrap public auth pages. */
export function AnimatedOutlet() {
  const { pathname } = useLocation();
  const reduced = useReducedMotion();

  useEffect(() => {
    scrollMainToTop();
  }, [pathname]);

  if (reduced) {
    return <Outlet />;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.32, ease }}
        className="min-h-0"
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  );
}

/** @deprecated Public routes must not use animated outlets — use plain Outlet in AppShell. */
export function AnimatedPublicOutlet() {
  return <Outlet />;
}
