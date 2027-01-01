import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from './cn';

type ToastTone = 'info' | 'success' | 'warn' | 'danger';

type ToastItem = {
  id: string;
  message: string;
  tone: ToastTone;
};

type ToastApi = {
  push: (message: string, tone?: ToastTone) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const toneClass: Record<ToastTone, string> = {
  info: 'border-brand/30 bg-brand-soft text-brand-dark',
  success: 'border-success/30 bg-emerald-50 text-success',
  warn: 'border-warn/30 bg-orange-50 text-warn',
  danger: 'border-danger/30 bg-rose-50 text-danger',
};

export function ToastProvider({ children, top = false }: { children: ReactNode; top?: boolean }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setItems((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const api = useMemo(() => ({ push }), [push]);

  const notifications = items.map((item) => (
      <div
        key={item.id}
        className={cn(
          'pointer-events-auto animate-toast-in flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-card',
          toneClass[item.tone],
        )}
        role="status"
      >
        <span className="flex-1">{item.message}</span>
        <button
          type="button"
          className={cn("shrink-0 opacity-70", !top && "hover:opacity-100")}
          aria-label="Dismiss"
          onClick={() => setItems((prev) => prev.filter((t) => t.id !== item.id))}
        >
          <X size={16} />
        </button>
      </div>
    ));

  return (
    <ToastContext.Provider value={api}>
      {children}
      {typeof document !== 'undefined'
        ? createPortal(
            top ? (
              <div className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex justify-center px-4 safe-top">
                <div className="flex w-full max-w-lg flex-col gap-2">{notifications}</div>
              </div>
            ) : (
              <div className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[min(100%-2rem,22rem)] flex-col gap-2">
                {notifications}
              </div>
            ),
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      push: (message: string) => {
        if (typeof window !== 'undefined') window.alert(message);
      },
    };
  }
  return ctx;
}
