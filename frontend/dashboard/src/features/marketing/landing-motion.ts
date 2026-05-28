import type { Transition, Variants } from 'framer-motion';

export const landingEase = [0.22, 1, 0.36, 1] as const;

export const springSnappy: Transition = { type: 'spring', stiffness: 380, damping: 28 };

export const springSoft: Transition = { type: 'spring', stiffness: 120, damping: 18 };

export const viewport = { once: true, margin: '-80px' as const };

export const fadeUpView: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: landingEase, delay: i * 0.08 },
  }),
};

export const fadeInView: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.5, ease: landingEase } },
};

export const scaleInView: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: landingEase },
  },
};

export const staggerSection: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1, delayChildren: 0.05 },
  },
};

export const staggerFast: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06, delayChildren: 0.02 },
  },
};

export const heroStagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.15 },
  },
};

export const heroItem: Variants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.65, ease: landingEase },
  },
};

export const floatOrb = (duration: number, delay = 0) => ({
  y: [0, -24, 0, 18, 0],
  x: [0, 12, 0, -10, 0],
  scale: [1, 1.05, 1, 1.03, 1],
  transition: {
    duration,
    repeat: Infinity,
    ease: 'easeInOut',
    delay,
  },
});

export const cardHover = {
  rest: { y: 0, scale: 1 },
  hover: {
    y: -8,
    scale: 1.02,
    transition: springSnappy,
  },
};

export const iconWiggle = {
  rest: { rotate: 0 },
  hover: { rotate: [0, -8, 8, 0], transition: { duration: 0.45 } },
};
