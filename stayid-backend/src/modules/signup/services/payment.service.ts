import { BadRequestException, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import Razorpay from 'razorpay';

@Injectable()
export class PaymentService implements OnModuleInit {
  private readonly logger = new Logger(PaymentService.name);
  private client: Razorpay | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    if (this.mode() === 'razorpay' && !this.hasRazorpayKeys()) {
      this.logger.error(
        'SIGNUP_PAYMENT_MODE=razorpay but RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are missing',
      );
    }
  }

  /** razorpay when keys exist or mode forced; mock only when explicitly set or dev fallback */
  mode(): 'mock' | 'razorpay' {
    const forced = this.config.get<string>('SIGNUP_PAYMENT_MODE')?.toLowerCase();
    if (forced === 'mock') return 'mock';
    if (forced === 'razorpay') return 'razorpay';
    return this.hasRazorpayKeys() ? 'razorpay' : 'mock';
  }

  razorpayKeyId(): string | null {
    return this.config.get<string>('RAZORPAY_KEY_ID') ?? null;
  }

  hasRazorpayKeys(): boolean {
    return !!(this.config.get<string>('RAZORPAY_KEY_ID') && this.config.get<string>('RAZORPAY_KEY_SECRET'));
  }

  assertRazorpayReady(): void {
    if (this.mode() !== 'razorpay') return;
    if (!this.hasRazorpayKeys()) {
      throw new BadRequestException(
        'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env',
      );
    }
  }

  async createOrder(
    signupId: string,
    amountPaise: number,
    notes?: Record<string, string>,
  ): Promise<{ orderId: string; amountPaise: number }> {
    if (this.mode() === 'mock') {
      return { orderId: `mock_${signupId}`, amountPaise };
    }

    this.assertRazorpayReady();

    const receipt = signupId.replace(/-/g, '').slice(0, 40);
    const order = await this.getClient().orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: { signupId, ...notes },
    });

    return { orderId: order.id, amountPaise: Number(order.amount) };
  }

  /** Checkout signature (order_id|payment_id) */
  verifyCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
    const secret = this.config.get<string>('RAZORPAY_KEY_SECRET');
    if (!secret) return false;
    const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    return this.safeEqual(expected, signature);
  }

  /** Webhook body signature (raw JSON string) */
  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const secret = this.config.get<string>('RAZORPAY_WEBHOOK_SECRET');
    if (!secret) {
      this.logger.warn('RAZORPAY_WEBHOOK_SECRET not set — webhook verification disabled');
      return process.env.NODE_ENV !== 'production';
    }
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    return this.safeEqual(expected, signature);
  }

  assertMockAllowed(): void {
    if (this.mode() !== 'mock') {
      throw new BadRequestException('Mock payment is disabled. Use Razorpay checkout.');
    }
    const secret = this.config.get<string>('SIGNUP_MOCK_PAYMENT_SECRET');
    if (process.env.NODE_ENV === 'production' && !secret) {
      throw new BadRequestException('Mock payment is not available in production');
    }
  }

  async createUpiQr(params: {
    amountPaise: number;
    description: string;
    notes?: Record<string, string>;
  }): Promise<{ qrCodeId: string; imageUrl: string | null; mock: boolean }> {
    if (params.amountPaise < 100) {
      throw new BadRequestException('Payment amount must be at least ₹1');
    }

    if (this.mode() === 'mock') {
      return {
        qrCodeId: `mock_qr_${Date.now()}`,
        imageUrl: null,
        mock: true,
      };
    }

    this.assertRazorpayReady();
    try {
      const qr = await this.getClient().qrCode.create({
        type: 'upi_qr',
        name: params.description.slice(0, 50) || 'nexStayIn Check-in',
        usage: 'single_use',
        fixed_amount: true,
        payment_amount: params.amountPaise,
        description: params.description.slice(0, 255),
        notes: params.notes,
      });

      return {
        qrCodeId: qr.id,
        imageUrl: qr.image_url ?? null,
        mock: false,
      };
    } catch (err) {
      this.logger.warn(
        `Razorpay UPI QR failed — falling back to mock QR: ${err instanceof Error ? err.message : String(err)}`,
      );
      return {
        qrCodeId: `mock_qr_${Date.now()}`,
        imageUrl: null,
        mock: true,
      };
    }
  }

  async fetchUpiQr(qrCodeId: string) {
    if (qrCodeId.startsWith('mock_qr_')) {
      return {
        id: qrCodeId,
        status: 'active' as const,
        payment_amount: 0,
        payments_amount_received: 0,
        payments_count_received: 0,
        mock: true,
      };
    }

    this.assertRazorpayReady();
    const qr = await this.getClient().qrCode.fetch(qrCodeId);
    return {
      id: qr.id,
      status: qr.status as 'active' | 'closed',
      payment_amount: Number(qr.payment_amount ?? 0),
      payments_amount_received: Number(qr.payments_amount_received ?? 0),
      payments_count_received: Number(qr.payments_count_received ?? 0),
      mock: false,
    };
  }

  getPublicPaymentConfig() {
    const mode = this.mode();
    return {
      payment_mode: mode,
      razorpay_key_id: mode === 'razorpay' ? this.razorpayKeyId() : null,
      razorpay_configured: this.hasRazorpayKeys(),
    };
  }

  private getClient(): Razorpay {
    if (!this.client) {
      const key_id = this.config.get<string>('RAZORPAY_KEY_ID')!;
      const key_secret = this.config.get<string>('RAZORPAY_KEY_SECRET')!;
      this.client = new Razorpay({ key_id, key_secret });
    }
    return this.client;
  }

  private safeEqual(a: string, b: string): boolean {
    try {
      const ba = Buffer.from(a);
      const bb = Buffer.from(b);
      if (ba.length !== bb.length) return false;
      return timingSafeEqual(ba, bb);
    } catch {
      return false;
    }
  }
}
