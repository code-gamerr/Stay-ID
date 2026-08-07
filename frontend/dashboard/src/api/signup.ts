import { api } from '../lib/api';

export type PublicSubscriptionPlan = {
  id: string;
  plan_key: 'STARTER' | 'GROWTH';
  name: string;
  description: string;
  monthly_inr: number;
  annual_inr: number;
  annual_discount_percent: number;
  max_properties: number | null;
  max_beds: number | null;
  is_active: boolean;
  highlighted: boolean;
  badge: string | null;
  features: string[];
};

export type SignupConfig = {
  payment_mode: 'mock' | 'razorpay';
  razorpay_key_id: string | null;
  razorpay_configured: boolean;
  plans: Record<string, { monthly_inr: number; annual_inr: number }>;
  catalog: PublicSubscriptionPlan[];
  max_annual_discount_percent: number;
  credential_ttl_hours: number;
};

export type CreateSignupBody = {
  plan: 'STARTER' | 'GROWTH';
  billingCycle: 'MONTHLY' | 'ANNUAL';
  fullName: string;
  phone: string;
  email: string;
  businessName?: string;
  acceptTermsAndPrivacy: boolean;
};

export type PlatformPreview = {
  header_label: string;
  platform_stats: {
    active_tenants: number;
    registered_tenants: number;
    properties: number;
    owners: number;
    occupancy_rate: number;
    rent_due_inr: number;
    rent_due_label: string;
    collected_inr: number;
    collected_label: string;
    pending_inr: number;
    pending_label: string;
  };
  overview: {
    stats: { label: string; value: string }[];
    rows: { name: string; room: string; rent: string; status: string }[];
    occupancy_percent: number;
  };
  tenants: { name: string; room: string; phone: string; since: string }[];
  properties: { name: string; city: string; beds: string; occupancy: string }[];
  payments: { tenant: string; type: string; amount: string; status: string }[];
  traction_cards: { title: string; body: string }[];
};

export async function fetchPlatformPreview() {
  const { data } = await api.get<PlatformPreview>('/public/platform-preview');
  return data;
}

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
    acceptTermsAndPrivacy: body.acceptTermsAndPrivacy,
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
