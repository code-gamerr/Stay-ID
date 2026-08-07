import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, KeyRound } from 'lucide-react';
import axios from 'axios';
import { BrandLogo } from '../../components/brand/BrandLockup';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { api } from '../../lib/api';
import { ensureAccessToken } from '../../lib/auth-session';
import { getApiErrorMessage } from '../../lib/register-tenant';
import { logoutSession } from '../../lib/logout';
import { useSessionStore } from '../../store/session';
import { floatOrb, heroItem, heroStagger, landingEase } from '../marketing/landing-motion';

type AuthResponse = {
  accessToken: string;
  refreshToken?: string;
  email?: string;
  roles?: string[];
  ownerId?: string | null;
  pinSet?: boolean;
};

function applyOwnerSession(data: AuthResponse) {
  const roles = data.roles ?? [];
  useSessionStore.getState().setSession({
    accessToken: data.accessToken,
    role: 'OWNER',
    roles,
    email: data.email,
    ownerId: data.ownerId,
    ownerPinSet: Boolean(data.pinSet),
  });
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const persistedEmail = useSessionStore((s) => s.email);
  const ownerPinSet = useSessionStore((s) => s.ownerPinSet);
  const clearSession = useSessionStore((s) => s.clearSession);
  const setOwnerPinSet = useSessionStore((s) => s.setOwnerPinSet);

  const [mode, setMode] = useState<'pin' | 'password'>('password');
  const [email, setEmail] = useState(persistedEmail ?? '');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);

  const [showSetPin, setShowSetPin] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pendingAuth, setPendingAuth] = useState<AuthResponse | null>(null);

  useEffect(() => {
    if (searchParams.get('logout') === '1') {
      void logoutSession().finally(() => {
        clearSession();
        setBooting(false);
        setMode('password');
      });
      return;
    }

    void (async () => {
      const ok = await ensureAccessToken();
      if (ok && useSessionStore.getState().canAccessOwner()) {
        navigate('/owner', { replace: true });
        return;
      }
      if (persistedEmail && ownerPinSet) {
        setMode('pin');
        setEmail(persistedEmail);
      }
      setBooting(false);
    })();
  }, [searchParams, clearSession, navigate, persistedEmail, ownerPinSet]);

  async function finishLogin(data: AuthResponse) {
    const roles = data.roles ?? [];
    if (!roles.includes('OWNER')) {
      setError('This account is not registered as a PG owner.');
      return;
    }
    if (!data.pinSet) {
      setPendingAuth(data);
      setShowSetPin(true);
      return;
    }
    applyOwnerSession(data);
    navigate('/owner', { replace: true });
  }

  async function onPasswordSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    setLoading(true);
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
      await finishLogin(data);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          axios.isAxiosError(err) && !err.response
            ? 'Cannot reach the API. Start the backend with npm run dev.'
            : 'Invalid email or password.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  async function onPinSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    setLoading(true);
    try {
      const { data } = await api.post<AuthResponse>('/auth/owner-pin-login', { email, pin });
      applyOwnerSession(data);
      navigate('/owner', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or PIN.'));
    } finally {
      setLoading(false);
    }
  }

  async function onSetPinSubmit(event: FormEvent) {
    event.preventDefault();
    if (!pendingAuth) return;
    if (newPin !== confirmPin) {
      setError('PINs do not match');
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      setError('PIN must be exactly 6 digits');
      return;
    }
    setLoading(true);
    setError(undefined);
    try {
      applyOwnerSession(pendingAuth);
      await api.post('/auth/owner-pin', { pin: newPin, confirmPin });
      setOwnerPinSet(true);
      setShowSetPin(false);
      navigate('/owner', { replace: true });
    } catch (err) {
      useSessionStore.getState().clearSession();
      setError(getApiErrorMessage(err, 'Could not save PIN. Sign in again.'));
      setShowSetPin(false);
    } finally {
      setLoading(false);
    }
  }

  if (booting) {
    return (
      <div className="landing-page flex min-h-screen items-center justify-center bg-[#f8f6f3] font-landing text-stone-600">
        Loading…
      </div>
    );
  }

  return (
    <div className="landing-page relative min-h-screen overflow-hidden bg-[#f8f6f3] font-landing text-stone-900 antialiased">
      <motion.div
        className="pointer-events-none absolute -left-20 top-20 h-72 w-72 rounded-full bg-violet-400/40 blur-[90px]"
        animate={floatOrb(14, 0)}
      />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-violet-700"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <motion.div initial="hidden" animate="visible" variants={heroStagger}>
          <motion.div variants={heroItem} className="mb-6 flex items-center gap-3">
            <BrandLogo className="h-14 w-14 shrink-0 object-contain sm:h-16 sm:w-16" />
            <span className="font-landing-display text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              nexStayIn
            </span>
          </motion.div>
          <motion.p variants={heroItem} className="mb-4 font-landing-display text-xl font-bold text-stone-900">
            Owner sign in
          </motion.p>

          {showSetPin ? (
            <motion.form
              variants={heroItem}
              className="space-y-4 rounded-3xl border border-stone-200 bg-white/90 p-8 shadow-xl backdrop-blur"
              onSubmit={onSetPinSubmit}
            >
              <div className="flex items-center gap-2 text-violet-800">
                <KeyRound size={20} />
                <p className="text-sm font-semibold">Create your quick sign-in PIN</p>
              </div>
              <p className="text-sm text-stone-600">
                Use a 6-digit PIN that is not a repeat or sequence (e.g. avoid 000000 or 123456). You
                stay signed in until you log out.
              </p>
              <Input
                label="PIN"
                inputMode="numeric"
                maxLength={6}
                minLength={6}
                required
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
              <Input
                label="Confirm PIN"
                inputMode="numeric"
                maxLength={6}
                minLength={6}
                required
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? 'Saving…' : 'Save PIN & continue'}
              </Button>
            </motion.form>
          ) : mode === 'pin' ? (
            <motion.form
              variants={heroItem}
              className="space-y-4 rounded-3xl border border-stone-200 bg-white/90 p-8 shadow-xl backdrop-blur"
              onSubmit={onPinSubmit}
            >
              <p className="text-sm text-stone-600">Welcome back. Enter your PIN to continue.</p>
              <Input
                label="Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="PIN"
                inputMode="numeric"
                maxLength={6}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              />
              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in with PIN'}
              </Button>
              <button
                type="button"
                className="w-full text-center text-sm font-semibold text-violet-700 hover:underline"
                onClick={() => setMode('password')}
              >
                Use password instead
              </button>
            </motion.form>
          ) : (
            <motion.form
              variants={heroItem}
              className="space-y-4 rounded-3xl border border-stone-200 bg-white/90 p-8 shadow-xl backdrop-blur"
              onSubmit={onPasswordSubmit}
            >
              <Input
                label="Email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in'}
                {!loading && <ArrowRight size={18} />}
              </Button>
              {ownerPinSet && persistedEmail && (
                <button
                  type="button"
                  className="w-full text-center text-sm font-semibold text-violet-700 hover:underline"
                  onClick={() => {
                    setEmail(persistedEmail);
                    setMode('pin');
                  }}
                >
                  Sign in with PIN
                </button>
              )}
            </motion.form>
          )}

          <motion.p variants={heroItem} className="mt-6 text-center text-sm text-stone-600">
            New operator?{' '}
            <Link to="/signup?plan=growth" className="font-semibold text-violet-700 hover:underline">
              Subscribe & get started
            </Link>
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}
