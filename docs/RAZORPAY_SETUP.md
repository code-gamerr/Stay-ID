# Razorpay — owner signup payments

nexStayIn uses **Razorpay** for owner subscription checkout (Starter / Growth plans).

## 1. Create Razorpay account

1. Sign up at [https://dashboard.razorpay.com](https://dashboard.razorpay.com)
2. Complete KYC for live mode (test mode works immediately for development)

## 2. API keys

Dashboard → **Account & Settings → API Keys** → Generate **Key ID** and **Key Secret** (use **Test** keys locally).

Add to your root `.env` (loaded by the API):

```env
SIGNUP_PAYMENT_MODE=razorpay
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=your_secret_here
SIGNUP_CREDENTIAL_SECRET=long-random-string-for-encrypting-temp-passwords
APP_PUBLIC_URL=http://localhost:5173
```

Restart the API after changing `.env`.

**Auto mode:** If `SIGNUP_PAYMENT_MODE` is omitted but both Razorpay keys are set, the API uses Razorpay automatically.

**Mock mode (no Razorpay):** For local UI testing without keys:

```env
SIGNUP_PAYMENT_MODE=mock
SIGNUP_MOCK_PAYMENT_SECRET=dev-mock-secret
```

## 3. Webhook (recommended for production)

Ensures signup completes even if the user closes the browser after paying.

1. Dashboard → **Webhooks → Add New Webhook**
2. URL: `https://your-api-domain.com/api/v1/public/razorpay/webhook`
3. Events: **`payment.captured`**
4. Copy the **Webhook Secret** into `.env`:

```env
RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxx
```

## 4. Test checkout

1. `npm run dev`
2. Open `http://localhost:5173/signup?plan=growth`
3. Fill the form → **Pay with Razorpay**
4. Use Razorpay test card: `4111 1111 1111 1111`, any future expiry, any CVV

After payment, you are redirected to the **one-time credentials** page.

## 5. Flow summary

| Step | What happens |
| --- | --- |
| Signup form | Creates `owner_signups` row |
| Pay | API creates Razorpay **order**, opens Checkout |
| Success | Frontend calls `/public/signup/payment/verify` with signature |
| Webhook | Optional backup: `payment.captured` provisions owner |
| Done | Owner + auth created; one-time login link issued |
