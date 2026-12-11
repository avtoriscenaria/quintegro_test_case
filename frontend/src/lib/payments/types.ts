export type CardBrand = 'visa' | 'mastercard'

export interface CardDetailsInput {
  cardholderName: string
  cardNumber: string
  expiryDate: string
  cvc: string
}

/**
 * Non-sensitive result of tokenizing a card. The raw PAN/CVC that produced
 * this token never travels any further than the gateway that created it.
 */
export interface CardToken {
  token: string
  brand: CardBrand
  last4: string
  expiryDate: string
  cardholderName: string
}

// A card bound to the user's account, as returned by the savedCard query.
// Same non-sensitive shape as CardToken, minus the one-time token itself.
export interface SavedCard {
  brand: CardBrand
  last4: string
  expiryDate: string
  cardholderName: string
}

export type CardFieldErrors = Partial<Record<keyof CardDetailsInput, string>>

export class CardValidationError extends Error {
  constructor(public fieldErrors: CardFieldErrors) {
    super('Card details are invalid')
    this.name = 'CardValidationError'
  }
}

export class CardDeclinedError extends Error {
  constructor(message = 'The card was declined') {
    super(message)
    this.name = 'CardDeclinedError'
  }
}

/**
 * Contract the rest of the app depends on. Swap `stubPaymentGateway` for a
 * Stripe-backed implementation (Stripe.js `createPaymentMethod`) without
 * touching any caller — they only ever see a CardToken, never raw card data.
 */
export interface PaymentGateway {
  createCardToken(brand: CardBrand, card: CardDetailsInput): Promise<CardToken>
}
