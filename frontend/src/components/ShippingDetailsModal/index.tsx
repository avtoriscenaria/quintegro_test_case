import React, { useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogCloseButton,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import AddressFields, { AddressField } from './AddressFields'
import PaymentMethodSelector from './PaymentMethodSelector'
import CardDetailsFields, { CardDetailsFieldsHandle } from './CardDetailsFields'
import { PaymentMethod, isCardPaymentMethod } from './constants'
import { CardDeclinedError, CardToken, CardValidationError } from '@/lib/payments'

export interface ShippingDetails {
  country: string
  city: string
  address: string
  postalCode: string
  paymentMethod: PaymentMethod | ''
  // Populated by tokenizing the card details right before submit. The raw
  // card number/CVC are never part of this (or any other) app state.
  cardToken?: CardToken
}

interface ShippingDetailsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (details: ShippingDetails) => void
}

type FormErrors = Partial<Record<Exclude<keyof ShippingDetails, 'cardToken'>, string>>

const INITIAL_FORM: ShippingDetails = {
  country: '',
  city: '',
  address: '',
  postalCode: '',
  paymentMethod: '',
}

const ShippingDetailsModal: React.FC<ShippingDetailsModalProps> = ({
  open,
  onOpenChange,
  onSubmit,
}) => {
  const [form, setForm] = useState<ShippingDetails>(INITIAL_FORM)
  const [errors, setErrors] = useState<FormErrors>({})
  const [isCheckingCard, setIsCheckingCard] = useState(false)
  const cardFieldsRef = useRef<CardDetailsFieldsHandle>(null)

  const resetAndClose = () => {
    setForm(INITIAL_FORM)
    setErrors({})
    setIsCheckingCard(false)
    onOpenChange(false)
  }

  const handleAddressFieldChange =
    (field: AddressField) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const rawValue = event.target.value
      const value = field === 'postalCode' ? rawValue.replace(/\D/g, '') : rawValue
      setForm((prev) => ({ ...prev, [field]: value }))
      // Clear the field's error as soon as the user starts fixing it
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }

  const handleSelectPaymentMethod = (method: PaymentMethod) => {
    setForm((prev) => ({ ...prev, paymentMethod: method }))
    setErrors((prev) => ({ ...prev, paymentMethod: undefined }))
  }

  const validate = (values: ShippingDetails): FormErrors => {
    const nextErrors: FormErrors = {}
    if (!values.country.trim()) nextErrors.country = 'Country is required'
    if (!values.city.trim()) nextErrors.city = 'City is required'
    if (!values.address.trim()) nextErrors.address = 'Address is required'
    if (!values.postalCode.trim()) nextErrors.postalCode = 'Postal code is required'
    else if (!/^\d+$/.test(values.postalCode.trim()))
      nextErrors.postalCode = 'Postal code must contain digits only'
    if (!values.paymentMethod) nextErrors.paymentMethod = 'Payment method is required'
    return nextErrors
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    let cardToken: CardToken | undefined
    if (isCardPaymentMethod(form.paymentMethod)) {
      setIsCheckingCard(true)
      try {
        // Card validation + the (stubbed) tokenization/check run here.
        // Replace stubPaymentGateway's body with real Stripe.js once wired up.
        cardToken = await cardFieldsRef.current?.tokenize()
      } catch (error) {
        if (error instanceof CardValidationError || error instanceof CardDeclinedError) {
          // Field- or decline-level feedback is already shown by
          // CardDetailsFields; let the user correct and resubmit.
          return
        }
        throw error
      } finally {
        setIsCheckingCard(false)
      }
    }

    onSubmit({ ...form, cardToken })
    resetAndClose()
  }

  return (
    <Dialog open={open} onOpenChange={resetAndClose}>
      <DialogContent>
        <DialogCloseButton onClick={resetAndClose} />
        <DialogHeader>
          <DialogTitle>Shipping details</DialogTitle>
          <DialogDescription>
            Please provide your shipping details to submit the order.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <AddressFields
            values={form}
            errors={errors}
            onChange={handleAddressFieldChange}
          />

          <PaymentMethodSelector
            selected={form.paymentMethod}
            onSelect={handleSelectPaymentMethod}
            error={errors.paymentMethod}
          />

          {isCardPaymentMethod(form.paymentMethod) && (
            <>
              <CardDetailsFields
                ref={cardFieldsRef}
                brand={form.paymentMethod}
                disabled={isCheckingCard}
              />
              {isCheckingCard && (
                <p className="text-sm text-gray-600">Card info checking</p>
              )}
            </>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={resetAndClose}
              disabled={isCheckingCard}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white"
              disabled={isCheckingCard}
            >
              Confirm
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default ShippingDetailsModal
