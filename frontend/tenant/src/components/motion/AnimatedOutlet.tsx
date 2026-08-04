import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ease, pageEnter, staggerContainer, staggerItem } from './motion';

function scrollMainToTop() {
  const main = document.querySelector('main');
  if (main) {
    main.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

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
        initial={pageEnter.initial}
        animate={pageEnter.animate}
        exit={pageEnter.exit}
        transition={pageEnter.transition}
        className="min-h-0"
      >
        <motion.div variants={staggerContainer} initial="initial" animate="animate">
          <motion.div variants={staggerItem} initial="initial" animate="animate">
            <Outlet />
          </motion.div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function AnimatedAuthOutlet() {
  const { pathname } = useLocation();
  const reduced = useReducedMotion();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  if (reduced) {
    return <Outlet />;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease }}
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  );
}
