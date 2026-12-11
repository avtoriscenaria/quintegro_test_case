import { CardBrand, CardDetailsInput, CardFieldErrors } from './types'

const MAX_CARD_DIGITS = 16

export function formatCardNumber(rawValue: string): string {
  const digitsOnly = rawValue.replace(/\D/g, '').slice(0, MAX_CARD_DIGITS)
  return digitsOnly.replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function formatCvc(rawValue: string): string {
  return rawValue.replace(/\D/g, '').slice(0, 4)
}

// The card payment option no longer distinguishes Visa from Mastercard up
// front, so the brand is inferred from the PAN instead (Visa PANs start
// with 4; everything else the stub gateway accepts is treated as Mastercard).
export function detectCardBrand(cardNumber: string): CardBrand {
  const digitsOnly = cardNumber.replace(/\D/g, '')
  return digitsOnly.startsWith('4') ? 'visa' : 'mastercard'
}

function luhnCheck(digitsOnly: string): boolean {
  let sum = 0
  let shouldDouble = false
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let digit = parseInt(digitsOnly[i], 10)
    if (shouldDouble) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    shouldDouble = !shouldDouble
  }
  return sum % 10 === 0
}

function isExpiryInFuture(expiryDate: string): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiryDate.trim())
  if (!match) return false
  const month = parseInt(match[1], 10)
  const year = 2000 + parseInt(match[2], 10)
  if (month < 1 || month > 12) return false

  const now = new Date()
  const endOfExpiryMonth = new Date(year, month, 0, 23, 59, 59)
  return endOfExpiryMonth >= now
}

export function validateCardDetails(card: CardDetailsInput): CardFieldErrors {
  const errors: CardFieldErrors = {}

  if (!card.cardholderName.trim()) {
    errors.cardholderName = 'Cardholder name is required'
  }

  const digitsOnly = card.cardNumber.replace(/\s+/g, '')
  if (!digitsOnly) {
    errors.cardNumber = 'Card number is required'
  } else if (!/^\d{16}$/.test(digitsOnly) || !luhnCheck(digitsOnly)) {
    errors.cardNumber = 'Card number is invalid'
  }

  if (!card.expiryDate.trim()) {
    errors.expiryDate = 'Expiry date is required'
  } else if (!/^\d{2}\/\d{2}$/.test(card.expiryDate.trim())) {
    errors.expiryDate = 'Use MM/YY format'
  } else if (!isExpiryInFuture(card.expiryDate)) {
    errors.expiryDate = 'Card has expired'
  }

  if (!card.cvc.trim()) {
    errors.cvc = 'CVC is required'
  } else if (!/^\d{3,4}$/.test(card.cvc.trim())) {
    errors.cvc = 'CVC must be 3 or 4 digits'
  }

  return errors
}
