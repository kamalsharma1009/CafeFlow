import { AppError } from '../../utils/appError.js';
import { cashfreeAdapter } from './cashfree.adapter.js';
import { razorpayAdapter } from './razorpay.adapter.js';

const adapters = {
  RAZORPAY: razorpayAdapter,
  CASHFREE: cashfreeAdapter,
};

export function getPaymentProviderAdapter(providerName) {
  const key = String(providerName || '').toUpperCase();
  const adapter = adapters[key];
  if (!adapter) {
    throw new AppError(`Unsupported payment provider: ${providerName}`, 400);
  }
  return adapter;
}

