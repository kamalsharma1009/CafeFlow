import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/appError.js';

export const cashfreeAdapter = {
  name: 'CASHFREE',

  async createGatewayOrder({ amountPaise, currency = 'INR', receipt, customerPhone, customerName }) {
    if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
      throw new AppError('Cashfree credentials are not configured on the server.', 503);
    }

    const baseUrl =
      env.CASHFREE_ENV === 'production'
        ? 'https://api.cashfree.com/pg/orders'
        : 'https://sandbox.cashfree.com/pg/orders';

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'x-client-id': env.CASHFREE_APP_ID,
        'x-client-secret': env.CASHFREE_SECRET_KEY,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order_id: receipt,
        order_amount: Number((amountPaise / 100).toFixed(2)),
        order_currency: currency,
        customer_details: {
          customer_id: receipt,
          customer_phone: customerPhone || '9999999999',
          customer_name: customerName || 'CafeFlow Guest',
        },
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new AppError(`Cashfree order creation failed: ${text}`, 502);
    }

    const data = await response.json();
    return {
      providerOrderId: data.cf_order_id ? String(data.cf_order_id) : data.order_id,
      paymentSessionId: data.payment_session_id,
      raw: data,
    };
  },

  verifyWebhookSignature({ rawBody, headers }) {
    if (!env.CASHFREE_WEBHOOK_SECRET) {
      throw new AppError('Cashfree webhook secret is not configured.', 503);
    }

    const signature = headers['x-webhook-signature'];
    const timestamp = headers['x-webhook-timestamp'];
    if (!signature || !timestamp || typeof signature !== 'string' || !rawBody) {
      return false;
    }

    const payload = `${timestamp}${rawBody.toString('utf8')}`;
    const expected = crypto
      .createHmac('sha256', env.CASHFREE_WEBHOOK_SECRET)
      .update(payload)
      .digest('base64');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(sigBuf, expBuf);
  },
};

