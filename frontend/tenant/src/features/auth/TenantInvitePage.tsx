import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { acceptTenantInvite } from '../../api/queries';
import { BrandLockup } from '../../components/brand/BrandLockup';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { getApiErrorMessage } from '../../lib/api';
import { useSessionStore } from '../../store/session';

export function TenantInvitePage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const setSession = useSessionStore((s) => s.setSession);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const onAccept = async () => {
    if (!token) {
      setError('Invite link is missing a token.');
      return;
    }
    if (pin !== confirmPin) {
      setError('PINs do not match');
      return;
    }
    setLoading(true);
    setError(undefined);
    try {
      const data = await acceptTenantInvite({ token, pin, confirmPin });
      setSession({
        accessToken: data.accessToken,
        fullName: data.fullName,
        phone: data.phone,
        identityUserId: data.identityUserId,
        pinSet: true,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invite link is invalid or expired.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-brand-soft px-4 py-8">
      <div className="w-full max-w-sm space-y-4">
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <BrandLockup
              logoClassName="h-12 w-12 object-contain"
              wordmarkClassName="h-7 w-auto max-w-[10rem] object-contain object-left"
            />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">Welcome to nexStayIn</h1>
          <p className="mt-1 text-sm text-ink-muted">Set a 4-digit PIN to access your tenant app.</p>
        </div>
        <Card className="space-y-3">
          <input
            className="w-full rounded-xl border border-line px-3 py-3 text-center text-lg tracking-[0.5em] outline-none focus:border-brand"
            placeholder="PIN"
            maxLength={4}
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
          <input
            className="w-full rounded-xl border border-line px-3 py-3 text-center text-lg tracking-[0.5em] outline-none focus:border-brand"
            placeholder="Confirm PIN"
            maxLength={4}
            type="password"
            inputMode="numeric"
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
          <Button className="w-full" disabled={loading || pin.length !== 4} onClick={onAccept}>
            Activate account
          </Button>
          {error ? <p className="text-sm text-rust">{error}</p> : null}
        </Card>
      </div>
    </div>
  );
}
