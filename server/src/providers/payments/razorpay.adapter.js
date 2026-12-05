import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/appError.js';

export const razorpayAdapter = {
  name: 'RAZORPAY',

  async createGatewayOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new AppError('Razorpay credentials are not configured on the server.', 503);
    }

    const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency,
        receipt,
        notes,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new AppError(`Razorpay order creation failed: ${text}`, 502);
    }

    const data = await response.json();
    return {
      providerOrderId: data.id,
      raw: data,
    };
  },

  verifyWebhookSignature({ rawBody, headers }) {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      throw new AppError('Razorpay webhook secret is not configured.', 503);
    }

    const signature = headers['x-razorpay-signature'];
    if (!signature || typeof signature !== 'string' || !rawBody) {
      return false;
    }

    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(sigBuf, expBuf);
  },
};

