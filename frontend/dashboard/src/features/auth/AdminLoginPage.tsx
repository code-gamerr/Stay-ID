import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import axios from 'axios';
import { BrandLogo } from '../../components/brand/BrandLockup';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { api } from '../../lib/api';
import { logoutSession } from '../../lib/logout';
import { useSessionStore } from '../../store/session';
import { ease } from '../../components/motion/motion';

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  email?: string;
  roles?: string[];
  ownerId?: string | null;
};

/** Not linked from the public site — bookmark this URL for platform admins only. */
export function AdminLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setSession = useSessionStore((s) => s.setSession);
  const clearSession = useSessionStore((s) => s.clearSession);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get('logout') === '1') {
      void logoutSession();
    }
  }, [searchParams]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    setLoading(true);
    clearSession();
    try {
      const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
      const roles = data.roles ?? [];
      if (!roles.includes('ADMIN')) {
        setError('This account does not have administrator access.');
        setLoading(false);
        return;
      }
      setSession({
        accessToken: data.accessToken,
        role: 'ADMIN',
        roles,
        email: data.email,
        ownerId: data.ownerId,
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setError('Invalid credentials.');
      } else {
        setError('Sign-in failed. Check the API is running.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6">
      <motion.div
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900 p-8 text-white shadow-2xl"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ease }}
      >
        <div className="mb-6 flex items-center gap-2 text-violet-300">
          <BrandLogo className="h-8 w-8 object-contain" />
          <span className="text-sm font-bold uppercase tracking-wider">Platform console</span>
        </div>
        <h1 className="font-display text-2xl font-bold">Admin sign in</h1>
        <p className="mt-2 text-sm text-slate-400">Restricted access. Not for PG owners.</p>
        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <Input
            label="Email"
            type="email"
            required
            autoComplete="username"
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
            <p className="rounded-xl border border-rose-500/30 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
            {!loading && <ArrowRight size={18} />}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
