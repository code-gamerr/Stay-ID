import { AnimatePresence, motion } from 'framer-motion';
import { Copy, QrCode, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { qrDataUrl } from '../../lib/qr-data-url';
import { Button } from '../ui/Button';
import { ease } from '../motion/motion';

export type TenantAppInviteData = {
  tenant_name: string;
  phone: string;
  pin: string;
  login_url: string;
  qr_data: string;
  expires_at: string;
};

type Props = {
  open: boolean;
  invite: TenantAppInviteData | null;
  onClose: () => void;
};

export function TenantAppInviteModal({ open, invite, onClose }: Props) {
  const [qrSrc, setQrSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !invite?.qr_data) {
      setQrSrc(null);
      return;
    }
    let cancelled = false;
    void qrDataUrl(invite.qr_data, { size: 240, margin: 2 }).then((url) => {
      if (!cancelled) setQrSrc(url);
    });
    return () => {
      cancelled = true;
    };
  }, [open, invite?.qr_data]);

  async function copyPin() {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.pin);
    } catch {
      /* ignore */
    }
  }

  return (
    <AnimatePresence>
      {open && invite && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22, ease }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <QrCode size={20} className="mt-0.5 text-brand" />
                <div>
                  <h3 className="font-display font-bold text-ink">Tenant app access</h3>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    Scan the QR or share the PIN with {invite.tenant_name.split(' ')[0]}.
                  </p>
                </div>
              </div>
              <button type="button" className="text-ink-muted hover:text-ink" onClick={onClose}>
                <X size={20} />
              </button>
            </div>

            <div className="flex flex-col items-center gap-4">
              {qrSrc ? (
                <img
                  src={qrSrc}
                  alt="Tenant app login QR code"
                  className="h-60 w-60 rounded-xl border border-line bg-white"
                />
              ) : (
                <div className="flex h-60 w-60 items-center justify-center rounded-xl border border-line bg-surface text-sm text-ink-muted">
                  Generating QR…
                </div>
              )}

              <div className="w-full rounded-xl border border-brand/20 bg-brand-soft/30 px-4 py-3 text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-ink-muted">4-digit PIN</p>
                <p className="font-display mt-1 text-4xl font-bold tracking-[0.35em] text-ink">
                  {invite.pin}
                </p>
                <button
                  type="button"
                  onClick={() => void copyPin()}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Copy size={12} />
                  Copy PIN
                </button>
              </div>

              <dl className="w-full space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Phone</dt>
                  <dd className="font-semibold text-ink">{invite.phone}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-muted">Link expires</dt>
                  <dd className="text-ink">
                    {new Date(invite.expires_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </dd>
                </div>
              </dl>

              <Button type="button" className="w-full" onClick={onClose}>
                Done
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
