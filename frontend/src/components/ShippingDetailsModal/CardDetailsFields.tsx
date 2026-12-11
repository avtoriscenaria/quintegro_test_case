import React, { forwardRef, useImperativeHandle, useState } from 'react'
import { Input } from '@/components/ui/input'
import {
  CardDeclinedError,
  CardDetailsInput,
  CardToken,
  CardValidationError,
  detectCardBrand,
  formatCardNumber,
  formatCvc,
  paymentGateway,
  validateCardDetails,
} from '@/lib/payments'

export interface CardDetailsFieldsHandle {
  // Validates and tokenizes the card currently entered. Resolves with a
  // CardToken (safe to send to the backend) or throws CardValidationError /
  // CardDeclinedError. The raw card values never leave this component.
  tokenize: () => Promise<CardToken>
}

interface CardDetailsFieldsProps {
  disabled?: boolean
}

const EMPTY_CARD: CardDetailsInput = {
  cardholderName: '',
  cardNumber: '',
  expiryDate: '',
  cvc: '',
}

const CardDetailsFields = forwardRef<CardDetailsFieldsHandle, CardDetailsFieldsProps>(
  ({ disabled }, ref) => {
    const [card, setCard] = useState<CardDetailsInput>(EMPTY_CARD)
    const [errors, setErrors] = useState<Partial<Record<keyof CardDetailsInput, string>>>({})
    const [declineMessage, setDeclineMessage] = useState<string | null>(null)

    const handleChange =
      (field: keyof CardDetailsInput) => (event: React.ChangeEvent<HTMLInputElement>) => {
        setCard((prev) => ({ ...prev, [field]: event.target.value }))
        setErrors((prev) => ({ ...prev, [field]: undefined }))
        setDeclineMessage(null)
      }

    const handleCardNumberChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      setCard((prev) => ({ ...prev, cardNumber: formatCardNumber(event.target.value) }))
      setErrors((prev) => ({ ...prev, cardNumber: undefined }))
      setDeclineMessage(null)
    }

    const handleCvcChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      setCard((prev) => ({ ...prev, cvc: formatCvc(event.target.value) }))
      setErrors((prev) => ({ ...prev, cvc: undefined }))
      setDeclineMessage(null)
    }

    useImperativeHandle(ref, () => ({
      tokenize: async () => {
        setDeclineMessage(null)
        const fieldErrors = validateCardDetails(card)
        if (Object.keys(fieldErrors).length > 0) {
          setErrors(fieldErrors)
          throw new CardValidationError(fieldErrors)
        }

        try {
          const brand = detectCardBrand(card.cardNumber)
          const token = await paymentGateway.createCardToken(brand, card)
          // Nothing sensitive to hold onto once we have a token.
          setCard(EMPTY_CARD)
          return token
        } catch (error) {
          if (error instanceof CardDeclinedError) {
            setDeclineMessage(error.message)
          }
          throw error
        }
      },
    }))

    return (
      <div className="space-y-4 rounded-lg border border-gray-200 p-4">
        <span className="text-sm font-medium text-gray-900">Card details</span>

        <div className="space-y-1.5">
          <label htmlFor="cardholderName" className="text-sm font-medium text-gray-900">
            Cardholder name
          </label>
          <Input
            id="cardholderName"
            type="text"
            value={card.cardholderName}
            onChange={handleChange('cardholderName')}
            aria-invalid={Boolean(errors.cardholderName)}
            placeholder="e.g. John Doe"
            disabled={disabled}
            autoComplete="cc-name"
          />
          {errors.cardholderName && (
            <p className="text-sm text-red-600">{errors.cardholderName}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="cardNumber" className="text-sm font-medium text-gray-900">
            Card number
          </label>
          <Input
            id="cardNumber"
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            value={card.cardNumber}
            onChange={handleCardNumberChange}
            aria-invalid={Boolean(errors.cardNumber)}
            placeholder="1234 5678 9012 3456"
            maxLength={19}
            disabled={disabled}
          />
          {errors.cardNumber && <p className="text-sm text-red-600">{errors.cardNumber}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="expiryDate" className="text-sm font-medium text-gray-900">
              Expiry (MM/YY)
            </label>
            <Input
              id="expiryDate"
              type="text"
              autoComplete="cc-exp"
              value={card.expiryDate}
              onChange={handleChange('expiryDate')}
              aria-invalid={Boolean(errors.expiryDate)}
              placeholder="MM/YY"
              disabled={disabled}
            />
            {errors.expiryDate && <p className="text-sm text-red-600">{errors.expiryDate}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cvc" className="text-sm font-medium text-gray-900">
              CVC
            </label>
            <Input
              id="cvc"
              type="text"
              inputMode="numeric"
              autoComplete="cc-csc"
              value={card.cvc}
              onChange={handleCvcChange}
              aria-invalid={Boolean(errors.cvc)}
              placeholder="123"
              maxLength={4}
              disabled={disabled}
            />
            {errors.cvc && <p className="text-sm text-red-600">{errors.cvc}</p>}
          </div>
        </div>

        {declineMessage && <p className="text-sm text-red-600">{declineMessage}</p>}
      </div>
    )
  }
)

CardDetailsFields.displayName = 'CardDetailsFields'

export default CardDetailsFields
