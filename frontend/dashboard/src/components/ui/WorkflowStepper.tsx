import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '../../lib/cn';
import { ease } from '../motion/motion';

export function WorkflowStepper({ steps, currentIndex }: { steps: string[]; currentIndex: number }) {
  return (
    <ol className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li key={step} className="flex flex-1 items-center gap-2 min-w-[140px]">
            <motion.div
              initial={false}
              animate={{
                scale: active ? 1.08 : 1,
                backgroundColor: done ? '#059669' : active ? '#0d9488' : '#f1f5f9',
              }}
              transition={{ duration: 0.3, ease }}
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                done || active ? 'text-white shadow-md' : 'text-ink-faint border border-line',
              )}
            >
              {done ? <Check size={14} strokeWidth={3} /> : index + 1}
            </motion.div>
            <motion.span
              animate={{ color: active ? '#0f172a' : done ? '#059669' : '#94a3b8' }}
              className={cn('text-xs font-semibold leading-tight', active && 'font-bold')}
            >
              {step}
            </motion.span>
            {index < steps.length - 1 && (
              <div className="hidden sm:block flex-1 h-px bg-line mx-2 max-w-[40px]" aria-hidden />
            )}
          </li>
        );
      })}
    </ol>
  );
}
