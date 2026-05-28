import { api } from '../lib/api';

export type SignupConfig = {
  payment_mode: 'mock' | 'razorpay';
  razorpay_key_id: string | null;
  razorpay_configured: boolean;
  plans: {
    starter: { monthly_inr: number; annual_inr: number };
    growth: { monthly_inr: number; annual_inr: number };
  };
  credential_ttl_hours: number;
};

export type CreateSignupBody = {
  plan: 'STARTER' | 'GROWTH';
  billingCycle: 'MONTHLY' | 'ANNUAL';
  fullName: string;
  phone: string;
  email: string;
  businessName?: string;
};

export async function fetchSignupConfig() {
  const { data } = await api.get<SignupConfig>('/public/signup/config');
  return data;
}

export async function submitContactSales(body: {
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
  message?: string;
  planInterest?: string;
}) {
  const { data } = await api.post<{ lead_id: string; message: string }>('/public/sales/contact', body);
  return data;
}

export async function createOwnerSignup(body: CreateSignupBody) {
  const { data } = await api.post<{
    signup_id: string;
    amount_inr: number;
    status: string;
    resumed?: boolean;
  }>('/public/signup', {
    plan: body.plan,
    billingCycle: body.billingCycle,
    fullName: body.fullName,
    phone: body.phone,
    email: body.email,
    businessName: body.businessName,
  });
  return data;
}

export async function startSignupPayment(signupId: string) {
  const { data } = await api.post<{
    signup_id: string;
    order_id: string;
    amount_paise: number;
    payment_mode: 'mock' | 'razorpay';
    razorpay_key_id: string | null;
    prefill?: { name: string; email: string; contact: string };
    description?: string;
  }>(`/public/signup/${signupId}/payment`);
  return data;
}

export async function verifySignupPayment(body: {
  signupId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  const { data } = await api.post<{
    credentials_url: string;
    expires_at: string;
    one_time: boolean;
  }>('/public/signup/payment/verify', {
    signupId: body.signupId,
    razorpayOrderId: body.razorpayOrderId,
    razorpayPaymentId: body.razorpayPaymentId,
    razorpaySignature: body.razorpaySignature,
  });
  return data;
}

export async function mockSignupPayment(signupId: string, secret?: string) {
  const { data } = await api.post<{
    credentials_url: string;
    expires_at: string;
    one_time: boolean;
  }>('/public/signup/payment/mock', { signupId, secret });
  return data;
}

export async function fetchSignupCredentials(token: string) {
  const { data } = await api.get<{
    login_email: string;
    password: string;
    owner_id: string;
    sign_in_url: string;
  }>(`/public/signup/credentials/${encodeURIComponent(token)}`);
  return data;
}

export async function fetchAdminSignups() {
  const { data } = await api.get('/admin/signups');
  return data;
}

export async function fetchAdminSalesLeads() {
  const { data } = await api.get('/admin/signups/sales-leads');
  return data;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
    };
  }
}

export function loadRazorpayScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Razorpay'));
    document.body.appendChild(script);
  });
}
