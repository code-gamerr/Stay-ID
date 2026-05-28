import { forwardRef, HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Props = HTMLAttributes<HTMLDivElement> & {
  hover?: boolean;
  glass?: boolean;
};

export const Card = forwardRef<HTMLDivElement, Props>(function Card(
  { className, hover = false, glass = false, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl border border-line/80 bg-white p-5 shadow-card',
        glass && 'glass',
        hover && 'transition-all duration-200 hover:-translate-y-1 hover:shadow-cardHover',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
});
