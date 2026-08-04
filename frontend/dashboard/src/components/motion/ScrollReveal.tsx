import { motion, useReducedMotion } from 'framer-motion';
import { scrollReveal, scrollRevealSoft } from './motion';

type ScrollRevealProps = {
  children: React.ReactNode;
  className?: string;
  soft?: boolean;
};

export function ScrollReveal({ children, className, soft = false }: ScrollRevealProps) {
  const reduced = useReducedMotion();
  const preset = soft ? scrollRevealSoft : scrollReveal;

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div className={className} {...preset}>
      {children}
    </motion.div>
  );
}
