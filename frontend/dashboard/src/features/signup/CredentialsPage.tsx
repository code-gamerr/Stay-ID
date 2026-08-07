import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Copy, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { fetchSignupCredentials } from '../../api/signup';
import { Button } from '../../components/ui/Button';
import { landingEase } from '../marketing/landing-motion';

export function CredentialsPage() {
  const { token } = useParams<{ token: string }>();
  const [creds, setCreds] = useState<{ login_email: string; password: string } | null>(null);
  const [error, setError] = useState<string>();
  const [showPass, setShowPass] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetchSignupCredentials(token)
      .then((data) => setCreds({ login_email: data.login_email, password: data.password }))
      .catch((err: { response?: { data?: { message?: string } } }) => {
        setError(err.response?.data?.message ?? 'This link is invalid or has expired.');
      });
  }, [token]);

  async function copyAll() {
    if (!creds) return;
    await navigator.clipboard.writeText(
      `nexStayIn owner login\nEmail: ${creds.login_email}\nPassword: ${creds.password}\nSign in: ${window.location.origin}/login`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="landing-page flex min-h-screen items-center justify-center bg-[#f8f6f3] px-5 font-landing">
      <motion.div
        className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: landingEase }}
      >
        {error && (
          <>
            <ShieldAlert className="mx-auto text-amber-500" size={40} />
            <h1 className="mt-4 text-center font-landing-display text-xl font-bold text-stone-900">
              Link unavailable
            </h1>
            <p className="mt-2 text-center text-sm text-stone-600">{error}</p>
            <Link to="/login" className="mt-6 block text-center text-sm font-semibold text-violet-700">
              Go to sign in
            </Link>
          </>
        )}

        {creds && (
          <>
            <div className="flex justify-center">
              <div className="rounded-full bg-emerald-100 p-3">
                <Check className="text-emerald-600" size={28} />
              </div>
            </div>
            <h1 className="mt-4 text-center font-landing-display text-2xl font-extrabold text-stone-900">
              Payment successful
            </h1>
            <p className="mt-2 text-center text-sm font-medium text-stone-600">
              Save these credentials now. This page can only be viewed <strong>once</strong> and is not sent by email.
            </p>

            <div className="mt-6 space-y-3 rounded-2xl border border-violet-200 bg-violet-50/50 p-4">
              <div>
                <p className="text-xs font-bold uppercase text-stone-500">Login email</p>
                <p className="font-mono text-sm font-semibold text-stone-900">{creds.login_email}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-stone-500">Password</p>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-sm font-semibold text-stone-900">
                    {showPass ? creds.password : '••••••••••••••••'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="rounded-lg p-1.5 text-stone-500 hover:bg-white"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            <Button type="button" className="mt-4 w-full gap-2" onClick={copyAll}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Copied' : 'Copy credentials'}
            </Button>

            <Link
              to="/login"
              className="mt-4 block w-full rounded-full bg-stone-900 py-3 text-center text-sm font-bold text-white"
            >
              Sign in to dashboard
            </Link>
          </>
        )}

        {!error && !creds && (
          <p className="text-center text-sm text-stone-500">Loading secure credentials…</p>
        )}
      </motion.div>
    </div>
  );
}
