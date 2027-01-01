import {
  BadRequestException,
  ConflictException,
  GoneException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SignupBillingCycle, SignupPlan, SignupStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../database/prisma.service';
import { decryptField, encryptField } from '../../../shared/utils/field-crypto';
import { generateSecurePassword } from '../../../shared/utils/secure-password';
import { generateDeliveryToken, hashDeliveryToken } from '../../../shared/utils/secure-token';
import { AdminOwnersRepository } from '../../admin/repositories/admin-owners.repository';
import { ContactSalesDto } from '../dto/contact-sales.dto';
import { CreateSignupDto } from '../dto/create-signup.dto';
import { planLabel } from '../signup-pricing';
import { GoogleSheetsService } from './google-sheets.service';
import { PaymentService } from './payment.service';
import { SubscriptionPlanService } from './subscription-plan.service';
import type { RazorpayWebhookPayload } from '../types/razorpay-webhook';
import { addSubscriptionPeriod } from '../../../shared/rent-due-date';

const DELIVERY_TTL_HOURS = 24;

@Injectable()
export class SignupService {
  private readonly logger = new Logger(SignupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ownersRepo: AdminOwnersRepository,
    private readonly sheets: GoogleSheetsService,
    private readonly payment: PaymentService,
    private readonly config: ConfigService,
    private readonly subscriptionPlans: SubscriptionPlanService,
  ) {}

  async getPublicConfig() {
    const mode = this.payment.mode();
    const { catalog, plans } = await this.subscriptionPlans.getPublicSignupConfig();
    const maxAnnualDiscount = catalog.reduce(
      (max, plan) => Math.max(max, plan.annual_discount_percent),
      0,
    );

    return {
      payment_mode: mode,
      razorpay_key_id: mode === 'razorpay' ? this.payment.razorpayKeyId() : null,
      razorpay_configured: this.payment.hasRazorpayKeys(),
      plans,
      catalog,
      max_annual_discount_percent: maxAnnualDiscount,
      credential_ttl_hours: DELIVERY_TTL_HOURS,
    };
  }

  async contactSales(dto: ContactSalesDto) {
    const lead = await this.prisma.salesLead.create({
      data: {
        fullName: dto.fullName.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone?.trim(),
        company: dto.company?.trim(),
        message: dto.message?.trim(),
        planInterest: dto.planInterest ?? 'enterprise',
        source: 'landing',
      },
    });

    const synced = await this.sheets.appendRow('sales', {
      type: 'contact_sales',
      lead_id: lead.leadId,
      full_name: lead.fullName,
      email: lead.email,
      phone: lead.phone ?? '',
      company: lead.company ?? '',
      message: lead.message ?? '',
      plan: lead.planInterest ?? '',
      created_at: lead.createdAt.toISOString(),
    });

    if (synced) {
      await this.prisma.salesLead.update({
        where: { leadId: lead.leadId },
        data: { sheetsSynced: true },
      });
    }

    return { lead_id: lead.leadId, message: 'Thank you — our team will contact you shortly.' };
  }

  async createSignup(dto: CreateSignupDto) {
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone.trim();

    const existingAuth = await this.ownersRepo.findAuthByEmail(email);
    if (existingAuth) {
      throw new ConflictException('An account with this email already exists. Sign in instead.');
    }

    const existingPhone = await this.prisma.owner.findFirst({ where: { phone } });
    if (existingPhone) {
      throw new ConflictException('This phone number is already registered.');
    }

    const amountPaise = await this.subscriptionPlans.planAmountPaise(dto.plan, dto.billingCycle);

    const pending = await this.prisma.ownerSignup.findFirst({
      where: { email },
      orderBy: { createdAt: 'desc' },
    });

    if (pending) {
      if (pending.status === SignupStatus.PROVISIONED || pending.ownerId) {
        throw new ConflictException('An account with this email already exists. Sign in instead.');
      }
      if (
        pending.status === SignupStatus.PENDING_PAYMENT ||
        pending.status === SignupStatus.PAYMENT_PROCESSING ||
        pending.status === SignupStatus.PAID
      ) {
        const resumed = await this.prisma.ownerSignup.update({
          where: { signupId: pending.signupId },
          data: {
            plan: dto.plan,
            billingCycle: dto.billingCycle,
            amountPaise,
            fullName: dto.fullName.trim(),
            phone,
            businessName: dto.businessName?.trim(),
            status:
              pending.status === SignupStatus.PAID
                ? SignupStatus.PAID
                : SignupStatus.PENDING_PAYMENT,
          },
        });
        return this.signupResponse(resumed, { resumed: true });
      }
    }

    const signup = await this.prisma.ownerSignup.create({
      data: {
        plan: dto.plan,
        billingCycle: dto.billingCycle,
        amountPaise,
        fullName: dto.fullName.trim(),
        phone,
        email,
        businessName: dto.businessName?.trim(),
        status: SignupStatus.PENDING_PAYMENT,
      },
    });

    await this.sheets.appendRow('signup', {
      type: 'signup_started',
      signup_id: signup.signupId,
      plan: planLabel(dto.plan),
      billing: dto.billingCycle,
      amount_inr: amountPaise / 100,
      full_name: signup.fullName,
      email: signup.email,
      phone: signup.phone,
      status: signup.status,
      created_at: signup.createdAt.toISOString(),
    });

    return this.signupResponse(signup);
  }

  private signupResponse(
    signup: {
      signupId: string;
      plan: SignupPlan;
      billingCycle: SignupBillingCycle;
      amountPaise: number;
      status: SignupStatus;
    },
    meta?: { resumed?: boolean },
  ) {
    return {
      signup_id: signup.signupId,
      plan: signup.plan,
      billing_cycle: signup.billingCycle,
      amount_paise: signup.amountPaise,
      amount_inr: signup.amountPaise / 100,
      status: signup.status,
      resumed: meta?.resumed ?? false,
    };
  }

  async startPayment(signupId: string) {
    const signup = await this.requireSignup(signupId);
    if (signup.status === SignupStatus.PROVISIONED) {
      return this.issueCredentialLink(signup.signupId);
    }
    if (signup.status === SignupStatus.PAID) {
      return this.completeProvisioning(signupId);
    }

    if (this.payment.mode() === 'razorpay') {
      this.payment.assertRazorpayReady();
    }

    const { orderId, amountPaise } = await this.payment.createOrder(signupId, signup.amountPaise, {
      plan: signup.plan,
      email: signup.email,
    });

    await this.prisma.ownerSignup.update({
      where: { signupId },
      data: {
        razorpayOrderId: orderId,
        status: SignupStatus.PAYMENT_PROCESSING,
      },
    });

    const contact = signup.phone.replace(/\D/g, '').slice(-10);

    return {
      signup_id: signupId,
      order_id: orderId,
      amount_paise: amountPaise,
      payment_mode: this.payment.mode(),
      razorpay_key_id: this.payment.razorpayKeyId(),
      prefill: {
        name: signup.fullName,
        email: signup.email,
        contact,
      },
      description: `nexStayIn ${planLabel(signup.plan)} · ${signup.billingCycle === 'ANNUAL' ? 'Annual' : 'Monthly'}`,
    };
  }

  async confirmMockPayment(signupId: string, secret?: string) {
    this.payment.assertMockAllowed();
    const expected = this.config.get<string>('SIGNUP_MOCK_PAYMENT_SECRET');
    if (expected && secret !== expected) {
      throw new BadRequestException('Invalid mock payment secret');
    }

    const signup = await this.requireSignup(signupId);
    if (signup.status === SignupStatus.PROVISIONED) {
      return this.issueCredentialLink(signupId);
    }

    await this.prisma.ownerSignup.update({
      where: { signupId },
      data: {
        status: SignupStatus.PAID,
        razorpayOrderId: signup.razorpayOrderId ?? `mock_${signupId}`,
        razorpayPaymentId: `mock_pay_${signupId}`,
        paymentCompletedAt: new Date(),
      },
    });

    return this.completeProvisioning(signupId);
  }

  async verifyPayment(
    signupId: string,
    orderId: string,
    paymentId: string,
    signature: string,
  ) {
    if (this.payment.mode() !== 'razorpay') {
      throw new BadRequestException('Razorpay verification is not active');
    }

    if (!this.payment.verifyCheckoutSignature(orderId, paymentId, signature)) {
      throw new BadRequestException('Payment verification failed');
    }

    return this.finalizeRazorpayPayment(signupId, orderId, paymentId);
  }

  async handleRazorpayWebhook(rawBody: string, signature: string | undefined) {
    if (!signature) {
      throw new BadRequestException('Missing X-Razorpay-Signature header');
    }

    if (!this.payment.verifyWebhookSignature(rawBody, signature)) {
      throw new BadRequestException('Invalid webhook signature');
    }

    let event: RazorpayWebhookPayload;
    try {
      event = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
      throw new BadRequestException('Invalid webhook payload');
    }

    if (event.event !== 'payment.captured') {
      return { received: true, event: event.event };
    }

    const entity = event.payload?.payment?.entity;
    if (!entity?.order_id || !entity.id) {
      return { received: true, skipped: 'no_payment_entity' };
    }

    const signup = await this.prisma.ownerSignup.findFirst({
      where: { razorpayOrderId: entity.order_id },
    });

    if (!signup) {
      this.logger.warn(`Webhook: unknown order ${entity.order_id}`);
      return { received: true, skipped: 'unknown_order' };
    }

    if (entity.amount !== signup.amountPaise) {
      this.logger.error(
        `Webhook amount mismatch signup=${signup.signupId} expected=${signup.amountPaise} got=${entity.amount}`,
      );
      throw new BadRequestException('Payment amount mismatch');
    }

    await this.finalizeRazorpayPayment(signup.signupId, entity.order_id, entity.id);
    return { received: true, event: event.event, signup_id: signup.signupId };
  }

  private async finalizeRazorpayPayment(signupId: string, orderId: string, paymentId: string) {
    const signup = await this.requireSignup(signupId);

    if (signup.status === SignupStatus.PROVISIONED) {
      return this.issueCredentialLink(signupId);
    }

    if (signup.razorpayOrderId && signup.razorpayOrderId !== orderId) {
      throw new BadRequestException('Order mismatch');
    }

    const duplicate = await this.prisma.ownerSignup.findFirst({
      where: { razorpayPaymentId: paymentId, NOT: { signupId } },
    });
    if (duplicate) {
      throw new ConflictException('Payment already used');
    }

    if (signup.status !== SignupStatus.PAID) {
      await this.prisma.ownerSignup.update({
        where: { signupId },
        data: {
          status: SignupStatus.PAID,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          paymentCompletedAt: new Date(),
        },
      });
    }

    return this.completeProvisioning(signupId);
  }

  async revealCredentials(token: string) {
    const tokenHash = hashDeliveryToken(token);
    const delivery = await this.prisma.ownerCredentialDelivery.findUnique({
      where: { tokenHash },
      include: { signup: true },
    });

    if (!delivery || delivery.revokedAt) {
      throw new NotFoundException('Invalid or expired link');
    }
    if (delivery.viewedAt) {
      throw new GoneException('Credentials were already retrieved. Use sign in or contact support.');
    }
    if (delivery.expiresAt < new Date()) {
      throw new GoneException('This link has expired');
    }

    const signup = delivery.signup;
    if (signup.status !== SignupStatus.PROVISIONED || !signup.generatedLoginEmail) {
      throw new BadRequestException('Account is not ready yet');
    }

    const plaintextPassword = this.decryptDeliveryPassword(signup.deliveryPasswordEnc);
    if (!plaintextPassword) {
      throw new GoneException('Credentials are no longer available on this link');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.ownerCredentialDelivery.update({
        where: { deliveryId: delivery.deliveryId },
        data: { viewedAt: new Date() },
      });
      await tx.ownerSignup.update({
        where: { signupId: signup.signupId },
        data: { deliveryPasswordEnc: null },
      });
    });

    return {
      login_email: signup.generatedLoginEmail,
      password: plaintextPassword,
      owner_id: signup.ownerId,
      sign_in_url: '/login',
    };
  }

  async listSalesLeads() {
    const rows = await this.prisma.salesLead.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return rows.map((r) => ({
      lead_id: r.leadId,
      full_name: r.fullName,
      email: r.email,
      phone: r.phone,
      company: r.company,
      message: r.message,
      plan_interest: r.planInterest,
      sheets_synced: r.sheetsSynced,
      created_at: r.createdAt,
    }));
  }

  async listSignups() {
    const rows = await this.prisma.ownerSignup.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { credentialDelivery: true },
    });
    return rows.map((s) => ({
      signup_id: s.signupId,
      plan: s.plan,
      billing_cycle: s.billingCycle,
      amount_inr: s.amountPaise / 100,
      full_name: s.fullName,
      email: s.email,
      phone: s.phone,
      business_name: s.businessName,
      status: s.status,
      owner_id: s.ownerId,
      payment_completed_at: s.paymentCompletedAt,
      provisioned_at: s.provisionedAt,
      credentials_viewed: !!s.credentialDelivery?.viewedAt,
      created_at: s.createdAt,
    }));
  }

  private async completeProvisioning(signupId: string) {
    const signup = await this.prisma.ownerSignup.findUnique({ where: { signupId } });
    if (!signup) throw new NotFoundException('Signup not found');

    if (signup.status === SignupStatus.PROVISIONED && signup.ownerId) {
      return this.issueCredentialLink(signupId);
    }

    const ownerRole = await this.ownersRepo.findOwnerRoleId();
    if (!ownerRole) throw new NotFoundException('OWNER role is not configured');

    const loginEmail = signup.email.trim().toLowerCase();
    const password = await this.generateUniquePassword();
    const passwordHash = await bcrypt.hash(password, 12);

    const result = await this.prisma.$transaction(async (tx) => {
      const periodStart = new Date();
      const cycle = signup.billingCycle === SignupBillingCycle.ANNUAL ? 'ANNUAL' : 'MONTHLY';
      const periodEnd = addSubscriptionPeriod(periodStart, cycle);

      const owner = await tx.owner.create({
        data: {
          fullName: signup.fullName,
          phone: signup.phone,
          email: loginEmail,
          businessName: signup.businessName,
          isVerified: true,
          subscriptionPlan: signup.plan,
          subscriptionBillingCycle: cycle,
          subscriptionPeriodStart: periodStart,
          subscriptionPeriodEnd: periodEnd,
        },
      });

      const auth = await tx.usersAuth.create({
        data: {
          email: loginEmail,
          phone: signup.phone,
          passwordHash,
          ownerId: owner.ownerId,
          isActive: true,
        },
      });

      await tx.userRole.create({
        data: { authUserId: auth.authUserId, roleId: ownerRole.roleId },
      });

      await tx.ownerSettings.create({ data: { ownerId: owner.ownerId } });

      const updated = await tx.ownerSignup.update({
        where: { signupId },
        data: {
          status: SignupStatus.PROVISIONED,
          ownerId: owner.ownerId,
          authUserId: auth.authUserId,
          generatedLoginEmail: loginEmail,
          provisionedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'signup.owner_provisioned',
          resourceType: 'owner_signup',
          resourceId: signupId,
          afterState: { ownerId: owner.ownerId, email: loginEmail },
        },
      });

      return { owner, auth, updated };
    });

    const enc = this.encryptDeliveryPassword(password);
    await this.prisma.ownerSignup.update({
      where: { signupId },
      data: { deliveryPasswordEnc: enc },
    });

    await this.sheets.appendRow('signup', {
      type: 'signup_provisioned',
      signup_id: signupId,
      owner_id: result.owner.ownerId,
      email: loginEmail,
      plan: signup.plan,
      amount_inr: signup.amountPaise / 100,
      provisioned_at: new Date().toISOString(),
    });

    return this.issueCredentialLink(signupId);
  }

  private async issueCredentialLink(signupId: string) {
    const existing = await this.prisma.ownerCredentialDelivery.findUnique({
      where: { signupId },
    });

    if (existing && !existing.revokedAt) {
      await this.prisma.ownerCredentialDelivery.update({
        where: { signupId },
        data: { revokedAt: new Date() },
      });
    }

    const token = generateDeliveryToken();
    const tokenHash = hashDeliveryToken(token);
    const expiresAt = new Date(Date.now() + DELIVERY_TTL_HOURS * 60 * 60 * 1000);

    await this.prisma.ownerCredentialDelivery.create({
      data: { signupId, tokenHash, expiresAt },
    });

    const appOrigin = this.config.get<string>('APP_PUBLIC_URL', 'http://localhost:5173');

    return {
      signup_id: signupId,
      credentials_url: `${appOrigin}/signup/credentials/${token}`,
      expires_at: expiresAt.toISOString(),
      one_time: true,
    };
  }

  private async generateUniquePassword(): Promise<string> {
    for (let i = 0; i < 8; i++) {
      const password = generateSecurePassword(16);
      return password;
    }
    return generateSecurePassword(20);
  }

  private credentialSecret(): string {
    const secret =
      this.config.get<string>('SIGNUP_CREDENTIAL_SECRET') ??
      this.config.get<string>('JWT_SECRET');
    if (!secret || secret.length < 16) {
      throw new BadRequestException('SIGNUP_CREDENTIAL_SECRET is not configured');
    }
    return secret;
  }

  private encryptDeliveryPassword(password: string): string {
    return encryptField(password, this.credentialSecret());
  }

  private decryptDeliveryPassword(enc: string | null): string | null {
    if (!enc) return null;
    try {
      return decryptField(enc, this.credentialSecret());
    } catch {
      return null;
    }
  }

  private async requireSignup(signupId: string) {
    const signup = await this.prisma.ownerSignup.findUnique({ where: { signupId } });
    if (!signup) throw new NotFoundException('Signup not found');
    return signup;
  }
}
