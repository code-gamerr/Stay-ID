import { FormEvent, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, CreditCard, Lock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../../components/ui/Button';
import { getApiErrorMessage } from '../../lib/api-errors';
import { Input } from '../../components/ui/Input';
import {
  createOwnerSignup,
  fetchSignupConfig,
  loadRazorpayScript,
  mockSignupPayment,
  startSignupPayment,
  verifySignupPayment,
} from '../../api/signup';
import { heroItem, heroStagger, landingEase } from '../marketing/landing-motion';

const PLAN_MAP = {
  starter: 'STARTER' as const,
  growth: 'GROWTH' as const,
};

export function OwnerSignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const planKey = (params.get('plan') ?? 'growth').toLowerCase();
  const plan = planKey === 'starter' ? PLAN_MAP.starter : PLAN_MAP.growth;

  const config = useQuery({ queryKey: ['signup-config'], queryFn: fetchSignupConfig });

  const [step, setStep] = useState<1 | 2>(1);
  const [billingAnnual, setBillingAnnual] = useState(
    () => params.get('billing') === 'annual' || params.get('billing') === 'yearly',
  );
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [signupId, setSignupId] = useState<string | null>(null);
  const [amountInr, setAmountInr] = useState(0);
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [paying, setPaying] = useState(false);
  const [acceptedLegal, setAcceptedLegal] = useState(false);

  const useRazorpay = config.data?.payment_mode === 'razorpay';
  const razorpayReady = !useRazorpay || (config.data?.razorpay_configured && !!config.data?.razorpay_key_id);

  const priceInr = useMemo(() => {
    if (!config.data) return 0;
    const p = plan === 'STARTER' ? config.data.plans.starter : config.data.plans.growth;
    return billingAnnual ? p.annual_inr : p.monthly_inr;
  }, [config.data, plan, billingAnnual]);

  async function onDetailsSubmit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    setInfo(undefined);
    if (!acceptedLegal) {
      setError('Please confirm you agree to the Terms of Service and Privacy Policy.');
      return;
    }
    if (useRazorpay && !razorpayReady) {
      setError('Razorpay is not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env');
      return;
    }
    try {
      const res = await createOwnerSignup({
        plan,
        billingCycle: billingAnnual ? 'ANNUAL' : 'MONTHLY',
        fullName,
        phone,
        email,
        businessName: businessName || undefined,
        acceptTermsAndPrivacy: true,
      });
      setSignupId(res.signup_id);
      setAmountInr(res.amount_inr);
      if ('resumed' in res && res.resumed) {
        setInfo('You already started signup with this email — continue to payment to finish registration.');
      }
      setStep(2);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not start signup.'));
    }
  }

  async function openRazorpayCheckout(
    payment: Awaited<ReturnType<typeof startSignupPayment>>,
    id: string,
  ) {
    await loadRazorpayScript();

    if (!payment.razorpay_key_id) {
      setError('Razorpay key is missing. Check server configuration.');
      setPaying(false);
      return;
    }

    const rzp = new window.Razorpay!({
      key: payment.razorpay_key_id,
      amount: payment.amount_paise,
      currency: 'INR',
      name: 'nexStayIn',
      description: payment.description ?? 'Owner subscription',
      order_id: payment.order_id,
      prefill: payment.prefill ?? { name: fullName, email, contact: phone.replace(/\D/g, '').slice(-10) },
      notes: { signup_id: id },
      theme: { color: '#1c1917' },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const result = await verifySignupPayment({
            signupId: id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          navigate(result.credentials_url.replace(window.location.origin, ''));
        } catch (err: unknown) {
          setError(
            getApiErrorMessage(
              err,
              'Payment succeeded but verification failed. Save your Razorpay payment ID and contact support.',
            ),
          );
        } finally {
          setPaying(false);
        }
      },
      modal: {
        ondismiss: () => setPaying(false),
      },
    });

    rzp.on('payment.failed', (response: { error?: { description?: string } }) => {
      setError(response.error?.description ?? 'Payment failed. Please try again.');
      setPaying(false);
    });

    rzp.open();
  }

  async function handlePay() {
    if (!signupId) return;
    setPaying(true);
    setError(undefined);
    try {
      const payment = await startSignupPayment(signupId);

      if (payment.payment_mode === 'mock') {
        const result = await mockSignupPayment(signupId);
        navigate(result.credentials_url.replace(window.location.origin, ''));
        return;
      }

      await openRazorpayCheckout(payment, signupId);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Payment could not be started.'));
      setPaying(false);
    }
  }

  return (
    <div className="landing-page min-h-screen bg-[#f8f6f3] font-landing text-stone-900">
      <div className="mx-auto max-w-lg px-5 py-10">
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-violet-700">
          <ArrowLeft size={16} />
          Back
        </Link>

        <motion.div variants={heroStagger} initial="hidden" animate="visible" className="mt-6">
          <motion.p variants={heroItem} className="text-xs font-bold uppercase tracking-wider text-violet-600">
            Step {step} of 2
          </motion.p>
          <motion.h1 variants={heroItem} className="mt-2 font-landing-display text-3xl font-extrabold">
            {step === 1 ? 'Create your owner account' : 'Pay with Razorpay'}
          </motion.h1>

          {step === 1 && (
            <motion.form variants={heroItem} onSubmit={onDetailsSubmit} className="mt-8 space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-lg">
              <div className="flex gap-2 rounded-xl bg-stone-100 p-1">
                <button
                  type="button"
                  onClick={() => setBillingAnnual(false)}
                  className={`flex-1 rounded-lg py-2 text-sm font-semibold ${!billingAnnual ? 'bg-white shadow' : 'text-stone-600'}`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingAnnual(true)}
                  className={`flex-1 rounded-lg py-2 text-sm font-semibold ${billingAnnual ? 'bg-white shadow' : 'text-stone-600'}`}
                >
                  Annual (−20%)
                </button>
              </div>
              <p className="text-sm font-medium text-stone-600">
                Plan: <strong>{plan === 'STARTER' ? 'Starter' : 'Growth'}</strong> · ₹{priceInr.toLocaleString('en-IN')}
                {billingAnnual ? '/year' : '/month'}
              </p>
              <p className="rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-xs text-violet-900">
                Your login account is created <strong>only after successful payment</strong>. Step 1 saves your
                signup; step 2 completes registration and shows your one-time password.
              </p>
              {!razorpayReady && config.isFetched && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  Razorpay keys are not set on the API. Add them to <code className="text-xs">.env</code> or use{' '}
                  <code className="text-xs">SIGNUP_PAYMENT_MODE=mock</code> for local testing.
                </p>
              )}
              <Input label="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input label="Business name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              <Input label="Phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Input label="Login email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 shrink-0 rounded border-stone-300 text-violet-700 focus:ring-violet-600"
                  checked={acceptedLegal}
                  onChange={(e) => {
                    setAcceptedLegal(e.target.checked);
                    if (e.target.checked) setError(undefined);
                  }}
                />
                <span>
                  I agree to nexStayIn’s{' '}
                  <Link to="/terms" target="_blank" rel="noreferrer" className="font-semibold text-violet-700 underline-offset-2 hover:underline">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" target="_blank" rel="noreferrer" className="font-semibold text-violet-700 underline-offset-2 hover:underline">
                    Privacy Policy
                  </Link>
                  . I understand my owner account is created only after successful payment.
                </span>
              </label>
              {info && <p className="text-sm text-violet-800">{info}</p>}
              {error && <p className="text-sm text-rose-600">{error}</p>}
              <Button
                type="submit"
                className="w-full gap-2"
                disabled={(!razorpayReady && useRazorpay) || !acceptedLegal}
              >
                Continue to payment
                <ArrowRight size={18} />
              </Button>
            </motion.form>
          )}

          {step === 2 && (
            <motion.div variants={heroItem} className="mt-8 space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-lg">
              <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
                <CreditCard className="shrink-0 text-stone-700" />
                <div>
                  <p className="font-semibold text-stone-900">₹{amountInr.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-stone-500">
                    {useRazorpay
                      ? 'Card, UPI, netbanking & wallets via Razorpay'
                      : 'Development mock checkout (no real charge)'}
                  </p>
                </div>
              </div>
              <ul className="space-y-2 text-sm text-stone-600">
                <li className="flex gap-2">
                  <Check size={16} className="shrink-0 text-emerald-600" />
                  Login credentials shown once after successful payment
                </li>
                <li className="flex gap-2">
                  <Lock size={16} className="shrink-0 text-stone-500" />
                  Secured by Razorpay; we do not store card details
                </li>
              </ul>
              {error && <p className="text-sm text-rose-600">{error}</p>}
              <Button type="button" className="w-full" disabled={paying} onClick={handlePay}>
                {paying ? 'Opening checkout…' : useRazorpay ? `Pay ₹${amountInr.toLocaleString('en-IN')} with Razorpay` : `Complete test payment`}
              </Button>
              <button
                type="button"
                className="w-full text-sm font-semibold text-stone-500"
                onClick={() => setStep(1)}
              >
                Edit details
              </button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
