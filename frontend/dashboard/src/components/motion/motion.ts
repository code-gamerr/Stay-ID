export const ease = [0.22, 1, 0.36, 1] as const;

export const scrollRevealSoft = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.08, margin: '-32px 0px' },
  transition: { duration: 0.42, ease },
};

export const staggerContainer = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
};

export const staggerItem = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease } },
};

export const slideSidebar = {
  initial: { x: -12, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  transition: { duration: 0.35, ease },
};
