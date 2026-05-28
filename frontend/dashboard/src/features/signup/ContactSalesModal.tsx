import { FormEvent, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { submitContactSales } from '../../api/signup';
import { landingEase } from '../marketing/landing-motion';

type Props = {
  open: boolean;
  onClose: () => void;
  planInterest?: string;
};

export function ContactSalesModal({ open, onClose, planInterest = 'enterprise' }: Props) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [error, setError] = useState<string>();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setError(undefined);
    try {
      await submitContactSales({
        fullName,
        email,
        phone: phone || undefined,
        company: company || undefined,
        message: message || undefined,
        planInterest,
      });
      setStatus('done');
    } catch {
      setStatus('error');
      setError('Could not submit. Please try again or email support.');
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-stone-900/50 backdrop-blur-sm"
            aria-label="Close"
            onClick={onClose}
          />
          <motion.div
            className="relative z-10 w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-8 shadow-2xl"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.35, ease: landingEase }}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full p-2 text-stone-500 hover:bg-stone-100"
            >
              <X size={18} />
            </button>

            {status === 'done' ? (
              <div className="py-4 text-center">
                <h2 className="font-landing-display text-2xl font-bold text-stone-900">We received your request</h2>
                <p className="mt-3 text-sm font-medium text-stone-600">
                  Our sales team will reach out at <strong>{email}</strong> shortly.
                </p>
                <Button type="button" className="mt-6" onClick={onClose}>
                  Close
                </Button>
              </div>
            ) : (
              <>
                <h2 className="font-landing-display text-2xl font-bold text-stone-900">Contact sales</h2>
                <p className="mt-2 text-sm font-medium text-stone-600">
                  Enterprise & custom plans — tell us about your properties.
                </p>
                <form onSubmit={onSubmit} className="mt-6 space-y-3">
                  <Input label="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  <Input label="Work email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  <Input label="Company / brand" value={company} onChange={(e) => setCompany(e.target.value)} />
                  <label className="block text-sm font-semibold text-stone-700">
                    Message
                    <textarea
                      className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                  </label>
                  {error && <p className="text-sm text-rose-600">{error}</p>}
                  <Button type="submit" className="w-full" disabled={status === 'loading'}>
                    {status === 'loading' ? 'Sending…' : 'Submit'}
                  </Button>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
