import { RazorpayProvider } from './razorpay.provider.js';
import { StripeProvider } from './stripe.provider.js';
import type { PaymentProvider } from './payment.provider.js';
import { AppError } from '../../common/errors/app-error.js';
import { ERROR_CODES } from '../../common/errors/error-codes.js';

const providers: Record<string, PaymentProvider> = {
  razorpay: new RazorpayProvider(),
  stripe: new StripeProvider(),
};

export function getPaymentProvider(name: string): PaymentProvider {
  const provider = providers[name];
  if (!provider) {
    throw AppError.badRequest(ERROR_CODES.VALIDATION_ERROR, `Unknown payment provider: ${name}`);
  }
  return provider;
}

export function getDefaultPaymentProvider(): PaymentProvider {
  return providers.razorpay!;
}
