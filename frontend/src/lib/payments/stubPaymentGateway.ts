import { validateCardDetails } from './cardValidation'
import {
  CardBrand,
  CardDeclinedError,
  CardDetailsInput,
  CardToken,
  CardValidationError,
  PaymentGateway,
} from './types'

const TOKEN_PREFIX = 'tok_stub_'

// Well-known Stripe test PANs, reused here so the decline path can be
// exercised without a real processor. Remove once Stripe is wired up.
const DECLINE_NUMBERS: Record<string, string> = {
  '4000000000000002': 'The card was declined',
  '4000000000009995': 'The card has insufficient funds',
  '4000000000000069': 'The card has expired',
}

function simulateNetworkDelay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 600))
}

/**
 * Stand-in for Stripe.js's `createPaymentMethod`. Everything in this file
 * runs in the browser and never sends the PAN/CVC anywhere — the only thing
 * that leaves this function is an opaque token plus non-sensitive display
 * metadata (brand/last4/expiry), which is exactly what Stripe itself returns
 * to the caller. Swap this implementation for a real Stripe.js call to go
 * live; keep the PaymentGateway interface so callers don't change.
 */
class StubPaymentGateway implements PaymentGateway {
  async createCardToken(brand: CardBrand, card: CardDetailsInput): Promise<CardToken> {
    const fieldErrors = validateCardDetails(card)
    if (Object.keys(fieldErrors).length > 0) {
      throw new CardValidationError(fieldErrors)
    }

    await simulateNetworkDelay()

    const digitsOnly = card.cardNumber.replace(/\s+/g, '')
    const declineReason = DECLINE_NUMBERS[digitsOnly]
    if (declineReason) {
      throw new CardDeclinedError(declineReason)
    }

    const last4 = digitsOnly.slice(-4)
    const payload = {
      brand,
      last4,
      expiryDate: card.expiryDate.trim(),
      ts: Date.now(),
      nonce: Math.random().toString(36).slice(2),
    }
    const token = TOKEN_PREFIX + btoa(JSON.stringify(payload))

    return {
      token,
      brand,
      last4,
      expiryDate: payload.expiryDate,
      cardholderName: card.cardholderName.trim(),
    }
  }
}

export const paymentGateway: PaymentGateway = new StubPaymentGateway()
