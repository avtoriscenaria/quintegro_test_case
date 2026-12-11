import { CardBrand } from '../types/entities';

export interface CardChargeResult {
  brand: CardBrand;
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

export interface VaultedCard {
  cardRef: string;
  brand: CardBrand;
  last4: string;
  expiryDate: string;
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
  // One-time use: charges a single-use, short-lived tokenize() result.
  chargeCardToken(token: string): Promise<CardChargeResult>;
  // Consumes a one-time token and returns a persistent, reusable reference
  // (mirrors Stripe's paymentMethods.attach to a Customer).
  vaultCardToken(token: string): Promise<VaultedCard>;
  // Charges a previously vaulted card. Reusable across many orders, unlike
  // chargeCardToken.
  chargeSavedCard(cardRef: string): Promise<CardChargeResult>;
}

const TOKEN_PREFIX = 'tok_stub_';
const CARD_REF_PREFIX = 'card_stub_';
const TOKEN_MAX_AGE_MS = 15 * 60 * 1000;

interface StubTokenPayload {
  brand: CardBrand;
  last4: string;
  expiryDate: string;
  ts: number;
  nonce: string;
}

interface CardRefPayload {
  brand: CardBrand;
  last4: string;
  expiryDate: string;
  nonce: string;
}

function isValidTokenPayload(value: unknown): value is StubTokenPayload {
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

function isValidCardRefPayload(value: unknown): value is CardRefPayload {
  if (!value || typeof value !== 'object') return false;
  const payload = value as Record<string, unknown>;
  return (
    (payload.brand === 'visa' || payload.brand === 'mastercard') &&
    typeof payload.last4 === 'string' && /^\d{4}$/.test(payload.last4) &&
    typeof payload.expiryDate === 'string' && /^\d{2}\/\d{2}$/.test(payload.expiryDate) &&
    typeof payload.nonce === 'string' && payload.nonce.length > 0
  );
}

function decodeBase64Json(prefix: string, token: string): unknown {
  if (!token.startsWith(prefix)) {
    throw new InvalidPaymentTokenError();
  }
  try {
    return JSON.parse(Buffer.from(token.slice(prefix.length), 'base64').toString('utf8'));
  } catch {
    throw new InvalidPaymentTokenError();
  }
}

class StubPaymentGateway implements PaymentGateway {
  // Prevents the same one-time token from being charged/vaulted twice
  // (replay protection), mirroring how a real processor would reject reuse
  // of a spent token. Vaulted cardRefs are intentionally NOT tracked here —
  // they're meant to be charged repeatedly across future orders.
  private usedTokens = new Set<string>();

  private consumeOneTimeToken(token: string): StubTokenPayload {
    const payload = decodeBase64Json(TOKEN_PREFIX, token);

    if (!isValidTokenPayload(payload)) {
      throw new InvalidPaymentTokenError();
    }

    if (Date.now() - payload.ts > TOKEN_MAX_AGE_MS) {
      throw new InvalidPaymentTokenError('Payment token has expired, please re-enter card details');
    }

    if (this.usedTokens.has(token)) {
      throw new InvalidPaymentTokenError('Payment token has already been used');
    }
    this.usedTokens.add(token);

    return payload;
  }

  async chargeCardToken(token: string): Promise<CardChargeResult> {
    const payload = this.consumeOneTimeToken(token);
    return {
      brand: payload.brand,
      last4: payload.last4,
      expiryDate: payload.expiryDate,
      chargeId: `ch_stub_${payload.nonce}`,
    };
  }

  async vaultCardToken(token: string): Promise<VaultedCard> {
    const payload = this.consumeOneTimeToken(token);
    const refPayload: CardRefPayload = {
      brand: payload.brand,
      last4: payload.last4,
      expiryDate: payload.expiryDate,
      nonce: payload.nonce,
    };
    const cardRef = CARD_REF_PREFIX + Buffer.from(JSON.stringify(refPayload)).toString('base64');

    return { cardRef, brand: payload.brand, last4: payload.last4, expiryDate: payload.expiryDate };
  }

  async chargeSavedCard(cardRef: string): Promise<CardChargeResult> {
    const payload = decodeBase64Json(CARD_REF_PREFIX, cardRef);

    if (!isValidCardRefPayload(payload)) {
      throw new InvalidPaymentTokenError('Saved card reference is invalid');
    }

    return {
      brand: payload.brand,
      last4: payload.last4,
      expiryDate: payload.expiryDate,
      chargeId: `ch_stub_${payload.nonce}_${Date.now()}`,
    };
  }
}

export const paymentGateway: PaymentGateway = new StubPaymentGateway();
