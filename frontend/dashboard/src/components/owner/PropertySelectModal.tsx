import { FormEvent, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { ease } from '../motion/motion';

type PropertyOption = {
  propertyId: string;
  propertyName: string;
};

type Props = {
  open: boolean;
  properties: PropertyOption[];
  onConfirm: (propertyId: string, remember: boolean) => void;
};

export function PropertySelectModal({ open, properties, onConfirm }: Props) {
  const [selected, setSelected] = useState(properties[0]?.propertyId ?? '');
  const [remember, setRemember] = useState(true);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    onConfirm(selected, remember);
  }

  return (
    <AnimatePresence>
      {open && properties.length > 1 && (
        <motion.div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
          <motion.form
            onSubmit={handleSubmit}
            className="relative z-10 w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-2xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.3, ease }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Building2 size={20} />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Select property</h2>
                <p className="text-sm text-ink-muted">Choose which property to manage right now.</p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {properties.map((p) => (
                <label
                  key={p.propertyId}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3 py-3 hover:border-brand/40"
                >
                  <input
                    type="radio"
                    name="property"
                    value={p.propertyId}
                    checked={selected === p.propertyId}
                    onChange={() => setSelected(p.propertyId)}
                  />
                  <span className="text-sm font-medium text-ink">{p.propertyName}</span>
                </label>
              ))}
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember this property on this device
            </label>

            <Button type="submit" className="mt-5 w-full" disabled={!selected}>
              Continue
            </Button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
