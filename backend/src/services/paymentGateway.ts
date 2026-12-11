import { PaymentMethod } from '../types/entities';

export interface CardChargeResult {
  brand: PaymentMethod;
  last4: string;
  expiryDate: string;
  chargeId: string;
}

export class InvalidPaymentTokenError extends Error {
  constructor(message = 'Invalid or expired payment token') {
    super(message);
    this.name = 'InvalidPaymentTokenError';
  }
}

export class PaymentDeclinedError extends Error {
  constructor(message = 'Payment was declined') {
    super(message);
    this.name = 'PaymentDeclinedError';
  }
}

/**
 * Server-side counterpart to the frontend's card tokenizer. The backend
 * never receives a PAN or CVC — only this opaque token, which already
 * encodes non-sensitive display data (brand/last4/expiry). Swap this
 * implementation for a real Stripe server SDK call
 * (stripe.paymentIntents.create/confirm using the payment method id) once
 * Stripe is wired up; keep the PaymentGateway interface so callers
 * (orderService) don't change.
 */
export interface PaymentGateway {
  chargeCardToken(token: string): Promise<CardChargeResult>;
}

const TOKEN_PREFIX = 'tok_stub_';
const TOKEN_MAX_AGE_MS = 15 * 60 * 1000;

interface StubTokenPayload {
  brand: PaymentMethod;
  last4: string;
  expiryDate: string;
  ts: number;
  nonce: string;
}

function isValidPayload(value: unknown): value is StubTokenPayload {
  if (!value || typeof value !== 'object') return false;
  const payload = value as Record<string, unknown>;
  return (
    (payload.brand === 'visa' || payload.brand === 'mastercard') &&
    typeof payload.last4 === 'string' && /^\d{4}$/.test(payload.last4) &&
    typeof payload.expiryDate === 'string' && /^\d{2}\/\d{2}$/.test(payload.expiryDate) &&
    typeof payload.ts === 'number' &&
    typeof payload.nonce === 'string' && payload.nonce.length > 0
  );
}

class StubPaymentGateway implements PaymentGateway {
  // Prevents the same token from being charged twice (replay protection),
  // mirroring how a real processor would reject reuse of a spent token.
  private usedTokens = new Set<string>();

  async chargeCardToken(token: string): Promise<CardChargeResult> {
    if (!token.startsWith(TOKEN_PREFIX)) {
      throw new InvalidPaymentTokenError();
    }

    let payload: unknown;
    try {
      payload = JSON.parse(Buffer.from(token.slice(TOKEN_PREFIX.length), 'base64').toString('utf8'));
    } catch {
      throw new InvalidPaymentTokenError();
    }

    if (!isValidPayload(payload)) {
      throw new InvalidPaymentTokenError();
    }

    if (Date.now() - payload.ts > TOKEN_MAX_AGE_MS) {
      throw new InvalidPaymentTokenError('Payment token has expired, please re-enter card details');
    }

    if (this.usedTokens.has(token)) {
      throw new InvalidPaymentTokenError('Payment token has already been used');
    }
    this.usedTokens.add(token);

    return {
      brand: payload.brand,
      last4: payload.last4,
      expiryDate: payload.expiryDate,
      chargeId: `ch_stub_${payload.nonce}`,
    };
  }
}

export const paymentGateway: PaymentGateway = new StubPaymentGateway();
