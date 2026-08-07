import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { BrandLockup } from '../../components/brand/BrandLockup';
import {
  completeTenantDeviceVerificationLogin,
  exchangeCheckinAccess,
  fetchDeviceVerificationStatus,
  isTenantDeviceVerificationResponse,
  requestTenantOtp,
  tenantPinLogin,
  verifyTenantOtp,
} from '../../api/queries';
import { getApiErrorMessage } from '../../lib/api';
import { useSessionStore } from '../../store/session';
import { ease, scrollRevealSoft } from '../../components/motion/motion';

type Step = 'phone' | 'otp' | 'pin-login';

export function TenantLoginPage() {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const setSession = useSessionStore((s) => s.setSession);
  const savedPhone = useSessionStore((s) => s.phone);
  const savedName = useSessionStore((s) => s.fullName);
  const pinSet = useSessionStore((s) => s.pinSet);

  const [step, setStep] = useState<Step>(savedPhone && pinSet ? 'pin-login' : 'phone');
  const [phone, setPhone] = useState(savedPhone ?? '');
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [devCode, setDevCode] = useState<string>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [accessLoggingIn, setAccessLoggingIn] = useState(false);
  const [deviceVerification, setDeviceVerification] = useState<{
    verificationId: string;
    expiresAt: string;
    message: string;
  } | null>(null);
  const [devicePolling, setDevicePolling] = useState(false);

  const completeLogin = (data: {
    accessToken: string;
    phone?: string;
    fullName?: string;
    identityUserId?: string | null;
    pinSet?: boolean;
  }) => {
    setSession({
      accessToken: data.accessToken,
      phone: data.phone ?? phone,
      fullName: data.fullName,
      identityUserId: data.identityUserId,
      pinSet: data.pinSet ?? true,
    });
    const from = (location.state as { from?: string } | null)?.from;
    const target =
      typeof from === 'string' && from.startsWith('/') && !from.startsWith('/login')
        ? from
        : '/';
    navigate(target, { replace: true });
  };

  useEffect(() => {
    const accessToken = searchParams.get('access');
    if (!accessToken) return;

    let cancelled = false;
    setAccessLoggingIn(true);
    setError(undefined);

    void exchangeCheckinAccess(accessToken)
      .then((data) => {
        if (cancelled) return;
        completeLogin(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, 'Check-in sign-in link expired. Use your PIN instead.'));
        setStep(savedPhone && pinSet ? 'pin-login' : 'phone');
      })
      .finally(() => {
        if (!cancelled) setAccessLoggingIn(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  useEffect(() => {
    if (!deviceVerification) return;

    let cancelled = false;
    setDevicePolling(true);

    const poll = async () => {
      try {
        const status = await fetchDeviceVerificationStatus(deviceVerification.verificationId);
        if (cancelled) return;

        if (status.status === 'APPROVED') {
          setDevicePolling(false);
          setLoading(true);
          try {
            const data = await completeTenantDeviceVerificationLogin({
              phone,
              ...(pin.length === 4 ? { pin } : {}),
              verificationId: deviceVerification.verificationId,
            });
            setDeviceVerification(null);
            completeLogin(data);
          } catch (err) {
            setError(getApiErrorMessage(err, 'Could not complete sign-in after approval.'));
          } finally {
            setLoading(false);
          }
          return;
        }

        if (status.status === 'REJECTED') {
          setDevicePolling(false);
          setDeviceVerification(null);
          setError(
            'This device was rejected. Ask your PG owner to approve again under Account → Security.',
          );
          return;
        }

        if (status.status === 'EXPIRED') {
          setDevicePolling(false);
          setDeviceVerification(null);
          setError('Device approval expired. Sign in again to request a new approval.');
          return;
        }
      } catch {
        if (!cancelled) {
          /* keep polling */
        }
      }
    };

    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      setDevicePolling(false);
    };
  }, [deviceVerification, phone, pin]);

  const handleAuthResponse = (data: Awaited<ReturnType<typeof tenantPinLogin>>) => {
    if (isTenantDeviceVerificationResponse(data)) {
      setDeviceVerification({
        verificationId: data.verificationId,
        expiresAt: data.expiresAt,
        message: data.message,
      });
      return;
    }
    completeLogin(data);
  };

  const onRequestOtp = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const res = await requestTenantOtp(phone);
      if (res.dev_code) setDevCode(res.dev_code);
      setStep('otp');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not send OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const onVerifyOtp = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const data = await verifyTenantOtp({ phone, code });
      handleAuthResponse(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const onPinLogin = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const data = await tenantPinLogin(phone, pin);
      handleAuthResponse(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid phone or PIN.'));
    } finally {
      setLoading(false);
    }
  };

  if (accessLoggingIn) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-brand-soft to-paper px-4">
        <p className="text-sm text-ink-muted">Signing you in after check-in…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-brand-soft to-paper px-4 py-8">
      <motion.div
        className="w-full max-w-sm space-y-4"
        initial={reduced ? false : scrollRevealSoft.initial}
        animate={reduced ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease }}
      >
        <div className="text-center">
          <div className="mb-2 flex justify-center">
            <BrandLockup
              logoClassName="h-12 w-12 object-contain"
              wordmarkClassName="h-7 w-auto max-w-[10rem] object-contain object-left"
            />
          </div>
          <h1 className="mt-3 font-display text-xl font-bold text-ink">
            {savedName ? `Welcome back, ${savedName.split(' ')[0]}` : 'Sign in to your stay'}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {savedName
              ? 'Sign in with your PIN to view history and payments.'
              : 'Use the phone number registered by your PG owner.'}
          </p>
        </div>

        {deviceVerification ? (
          <Card className="space-y-4">
            <p className="text-sm font-semibold text-brand">Waiting for device approval</p>
            <p className="text-sm text-ink-muted">{deviceVerification.message}</p>
            <p className="text-xs text-ink-faint">
              Expires {new Date(deviceVerification.expiresAt).toLocaleString('en-IN')}
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-brand/20 bg-brand-soft px-4 py-3 text-sm text-ink">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-brand" />
              {devicePolling || loading
                ? 'Checking approval status…'
                : 'Ask your PG owner to approve under Account → Security.'}
            </div>
            {error ? <p className="text-sm text-rust">{error}</p> : null}
            <button
              type="button"
              className="w-full text-center text-sm font-semibold text-brand"
              onClick={() => {
                setDeviceVerification(null);
                setError(undefined);
              }}
            >
              Cancel and try again
            </button>
          </Card>
        ) : (
          <Card className="space-y-4">
            {step === 'phone' && (
              <>
                <label className="block text-xs font-semibold text-ink-muted">
                  Mobile number
                  <input
                    className="mt-1 w-full rounded-xl border border-line px-3 py-3 text-sm outline-none focus:border-brand"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </label>
                <Button className="w-full" disabled={loading || phone.length < 10} onClick={onRequestOtp}>
                  {loading ? 'Sending…' : 'Send OTP'}
                </Button>
                <button
                  type="button"
                  className="w-full text-center text-xs font-semibold text-brand"
                  onClick={() => setStep('pin-login')}
                >
                  Sign in with 4-digit PIN instead
                </button>
              </>
            )}

            {step === 'otp' && (
              <>
                <p className="text-sm text-ink-muted">
                  Enter the 6-digit code sent to <strong>{phone}</strong>
                  {devCode ? (
                    <>
                      {' '}
                      (dev: <code>{devCode}</code>)
                    </>
                  ) : null}
                </p>
                <input
                  className="w-full rounded-xl border border-line px-3 py-3 text-center text-lg tracking-[0.4em] outline-none focus:border-brand"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <Button className="w-full" disabled={loading || code.length !== 6} onClick={onVerifyOtp}>
                  Verify & sign in
                </Button>
              </>
            )}

            {step === 'pin-login' && (
              <>
                <label className="block text-xs font-semibold text-ink-muted">
                  Mobile number
                  <input
                    className="mt-1 w-full rounded-xl border border-line px-3 py-3 text-sm outline-none focus:border-brand"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </label>
                <input
                  className="w-full rounded-xl border border-line px-3 py-3 text-center text-lg tracking-[0.5em] outline-none focus:border-brand"
                  placeholder="4-digit PIN"
                  maxLength={4}
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                />
                <Button className="w-full" disabled={loading || pin.length !== 4} onClick={onPinLogin}>
                  Sign in
                </Button>
                <button
                  type="button"
                  className="w-full text-center text-xs font-semibold text-brand"
                  onClick={() => setStep('phone')}
                >
                  Use OTP instead
                </button>
              </>
            )}

            {error ? <p className="text-sm text-rust">{error}</p> : null}
          </Card>
        )}
      </motion.div>
    </div>
  );
}
